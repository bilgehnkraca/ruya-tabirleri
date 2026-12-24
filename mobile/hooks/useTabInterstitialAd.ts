import { useEffect, useRef, useCallback } from 'react';
import { Platform } from 'react-native';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';
import { useFocusEffect } from 'expo-router';
import { getTrackingGranted, useProStatus } from '../utils/proStatus';

const adUnitId = __DEV__
  ? TestIds.INTERSTITIAL
  : (Platform.select({
      ios: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ID,
      android: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ID_ANDROID,
    }) || '');

export function useTabInterstitialAd() {
  const { isPro, isLoading } = useProStatus();
  const interstitialRef = useRef<InterstitialAd | null>(null);
  const loadedRef = useRef(false);
  const isProRef = useRef(isPro);

  useEffect(() => {
    isProRef.current = isPro;
  }, [isPro]);

  useEffect(() => {
    if (isLoading || isPro || !adUnitId) {
      loadedRef.current = false;
      interstitialRef.current = null;
      return;
    }

    let cancelled = false;
    let unsubscribeLoaded: (() => void) | undefined;
    let unsubscribeClosed: (() => void) | undefined;
    let unsubscribeError: (() => void) | undefined;

    (async () => {
      const trackingGranted = await getTrackingGranted();
      if (cancelled || isProRef.current) return;

      const ad = InterstitialAd.createForAdRequest(adUnitId, {
        requestNonPersonalizedAdsOnly: !trackingGranted,
      });
      interstitialRef.current = ad;

      unsubscribeLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
        loadedRef.current = true;
      });

      unsubscribeClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
        loadedRef.current = false;
        if (!isProRef.current) {
          ad.load();
        }
      });

      unsubscribeError = ad.addAdEventListener(AdEventType.ERROR, (error) => {
        console.log('AdMob Interstitial Error:', error);
        loadedRef.current = false;
      });

      if (!ad.loaded) {
        ad.load();
      } else {
        loadedRef.current = true;
      }
    })();

    return () => {
      cancelled = true;
      unsubscribeLoaded?.();
      unsubscribeClosed?.();
      unsubscribeError?.();
    };
  }, [isLoading, isPro]);

  useFocusEffect(
    useCallback(() => {
      if (isProRef.current) return;
      const ad = interstitialRef.current;
      if (ad && (ad.loaded || loadedRef.current)) {
        ad.show().catch(e => console.log('Ad show error:', e));
      }
    }, [])
  );
}
