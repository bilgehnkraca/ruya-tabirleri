import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { CustomerInfo } from 'react-native-purchases';
import { getTrackingPermissionsAsync } from 'expo-tracking-transparency';

export function isCustomerInfoPro(info?: CustomerInfo | null): boolean {
  if (!info?.entitlements?.active) return false;
  return (
    Boolean(info.entitlements.active['pro']) ||
    Object.keys(info.entitlements.active).length > 0
  );
}

export async function checkIsPro(): Promise<boolean> {
  try {
    const info = await Purchases.getCustomerInfo();
    return isCustomerInfoPro(info);
  } catch {
    return false;
  }
}

export async function getTrackingGranted(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    const { status } = await getTrackingPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export function useProStatus(): { isPro: boolean; isLoading: boolean } {
  const [isPro, setIsPro] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const handleUpdate = (info: CustomerInfo) => {
      if (mounted) {
        setIsPro(isCustomerInfoPro(info));
        setIsLoading(false);
      }
    };

    const loadStatus = async () => {
      try {
        const info = await Purchases.getCustomerInfo();
        if (mounted) {
          setIsPro(isCustomerInfoPro(info));
        }
      } catch {
        if (mounted) {
          setIsPro(false);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadStatus();

    try {
      Purchases.addCustomerInfoUpdateListener(handleUpdate);
    } catch {
      // RevenueCat native module may be unavailable in dev/web environments
    }

    return () => {
      mounted = false;
      try {
        Purchases.removeCustomerInfoUpdateListener(handleUpdate);
      } catch {
        // Ignore cleanup errors if listener wasn't registered
      }
    };
  }, []);

  return { isPro, isLoading };
}
