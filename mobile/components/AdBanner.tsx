import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { getTrackingGranted, useProStatus } from '../utils/proStatus';

const adUnitId = __DEV__
  ? TestIds.ADAPTIVE_BANNER
  : (Platform.select({
      ios: process.env.EXPO_PUBLIC_ADMOB_BANNER_ID,
      android: process.env.EXPO_PUBLIC_ADMOB_BANNER_ID_ANDROID,
    }) || '');

export default function AdBanner() {
  const { isPro, isLoading } = useProStatus();
  const [trackingGranted, setTrackingGranted] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    getTrackingGranted().then(granted => {
      if (mounted) setTrackingGranted(granted);
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (isLoading || isPro || !adUnitId || trackingGranted === null) {
    return null;
  }

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: !trackingGranted,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 10,
    backgroundColor: 'transparent',
  }
});
