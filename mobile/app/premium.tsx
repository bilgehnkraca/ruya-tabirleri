import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { isCustomerInfoPro, useProStatus } from '../utils/proStatus';

const { width } = Dimensions.get('window');

const GOLD = '#fbbf24';
const BLACK = '#000000';
const ROYAL_PURPLE = '#7c3aed';
const EMERALD = '#10b981';

const TERMS_URL = 'https://www.ruyasozlugunuz.com/kullanim-kosullari';
const PRIVACY_URL = 'https://www.ruyasozlugunuz.com/gizlilik-politikasi';
const isIOS = Platform.OS === 'ios';

export default function PremiumScreen() {
  const router = useRouter();
  const { isPro } = useProStatus();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [monthlyPkg, setMonthlyPkg] = useState<PurchasesPackage | null>(null);
  const [annualPkg, setAnnualPkg] = useState<PurchasesPackage | null>(null);
  const [isLoadingOfferings, setIsLoadingOfferings] = useState(true);
  const [offeringsError, setOfferingsError] = useState<string | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const features = [
    {
      icon: 'ban',
      title: 'Sıfır Reklam',
      desc: 'Hiçbir sayfada reklam görmeyin, ibadet ve okuma odaklanmanız bölünmesin.',
    },
    {
      icon: 'robot',
      title: 'Hızlı AI Erişimi (Günlük 10 Soru)',
      desc: 'Rüya tabiri ve manevi sohbet için reklam izlemeden anında yanıt alın.',
    },
    {
      icon: 'clock',
      title: isIOS ? 'Apple Watch Zikirmatik Desteği' : 'Gelişmiş Zikirmatik & İbadet Takibi',
      desc: isIOS
        ? 'Bileğinizden zikir çekin ve ibadet düzeninizi kolayca takip edin.'
        : 'Günlük zikir hedeflerinizi ve ibadet düzeninizi kesintisiz takip edin.',
    },
    {
      icon: 'mosque',
      title: 'Akıllı Cami Modu Hatırlatıcısı',
      desc: 'Namaz vakitlerinde telefonunuzu sessize almanızı hatırlatan asistan ayarını açın.',
    },
  ];

  const loadOfferings = async () => {
    setIsLoadingOfferings(true);
    setOfferingsError(null);
    try {
      const offerings = await Purchases.getOfferings();
      const currentOffering = offerings.current;
      if (!currentOffering) {
        setOfferingsError('Abonelik paketleri şu an yüklenemedi. Lütfen tekrar deneyin.');
        return;
      }
      setMonthlyPkg(currentOffering.monthly ?? null);
      setAnnualPkg(currentOffering.annual ?? null);
      if (!currentOffering.annual && currentOffering.monthly) {
        setSelectedPlan('monthly');
      }
    } catch {
      setOfferingsError(`${isIOS ? 'App Store' : 'Google Play'} bağlantısı kurulamadı. Lütfen internet bağlantınızı kontrol edin.`);
    } finally {
      setIsLoadingOfferings(false);
    }
  };

  useEffect(() => {
    loadOfferings();
  }, []);

  const handlePurchase = async () => {
    if (isPurchasing || isRestoring) return;
    if (isPro) {
      router.back();
      return;
    }

    const pkg = selectedPlan === 'yearly' ? annualPkg : monthlyPkg;
    if (!pkg) {
      Alert.alert(
        'Paket Bulunamadı',
        'Satın alma paketleri yüklenemedi. Lütfen tekrar deneyin.'
      );
      return;
    }

    setIsPurchasing(true);
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      if (isCustomerInfoPro(customerInfo)) {
        Alert.alert(
          'Hoş Geldiniz!',
          'PRO üyeliğiniz aktif edildi. Artık tüm PRO özellikleri kullanabilirsiniz.'
        );
        router.back();
      } else {
        Alert.alert(
          'İşlem Alındı',
          'Satın alımınız alındı. Birkaç saniye içinde aktif olmazsa "Satın Almaları Geri Yükle" seçeneğini kullanabilirsiniz.'
        );
      }
    } catch (e: any) {
      if (!e?.userCancelled) {
        Alert.alert(
          'Ödeme Hatası',
          'Ödeme işlemi tamamlanamadı: ' + (e?.message || 'Lütfen tekrar deneyin.')
        );
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    if (isRestoring || isPurchasing) return;
    setIsRestoring(true);
    try {
      const customerInfo = await Purchases.restorePurchases();
      if (isCustomerInfoPro(customerInfo)) {
        Alert.alert(
          'Geri Yükleme Başarılı',
          'Aktif PRO aboneliğiniz başarıyla geri yüklendi.'
        );
        router.back();
      } else {
        Alert.alert(
          'Abonelik Bulunamadı',
          `Bu ${isIOS ? 'Apple' : 'Google Play'} hesabına bağlı aktif bir PRO aboneliği bulunamadı.`
        );
      }
    } catch (e: any) {
      Alert.alert(
        'Geri Yükleme Hatası',
        'Satın almalar geri yüklenemedi: ' + (e?.message || 'Lütfen tekrar deneyin.')
      );
    } finally {
      setIsRestoring(false);
    }
  };

  const openLegalLink = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      Alert.alert('Bağlantı Açılamadı', 'Lütfen internet bağlantınızı kontrol edip tekrar deneyin.');
    }
  };

  const monthlyEquivalent = (() => {
    if (!annualPkg) return null;
    if (annualPkg.product.pricePerMonthString) {
      return `Aylık yaklaşık ${annualPkg.product.pricePerMonthString}`;
    }
    if (typeof annualPkg.product.price === 'number' && annualPkg.product.currencyCode) {
      const perMonth = (annualPkg.product.price / 12).toFixed(2);
      return `Aylık yaklaşık ${perMonth} ${annualPkg.product.currencyCode}`;
    }
    return null;
  })();

  const selectedPackageAvailable = selectedPlan === 'yearly' ? Boolean(annualPkg) : Boolean(monthlyPkg);

  return (
    <View style={styles.container}>
      {/* Background Glow */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
            <FontAwesome5 name="times" size={24} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        <View style={styles.titleContainer}>
          <FontAwesome5 name="crown" size={48} color={GOLD} style={{ marginBottom: 16 }} />
          <Text style={styles.title}>PRO&apos;YA GEÇ</Text>
          <Text style={styles.subtitle}>Sınırları Kaldırın, Tam Odaklanın</Text>
          {isPro && (
            <View style={styles.activeBadge}>
              <FontAwesome5 name="check-circle" size={14} color={EMERALD} />
              <Text style={styles.activeBadgeText}>PRO Üyeliğiniz Aktif</Text>
            </View>
          )}
        </View>

        {/* Features List */}
        <View style={styles.featuresContainer}>
          {features.map((item, index) => (
            <View key={index} style={styles.featureItem}>
              <View style={styles.iconContainer}>
                <FontAwesome5 name={item.icon} size={20} color={GOLD} />
              </View>
              <View style={styles.featureTextContainer}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Pricing Cards */}
        {isLoadingOfferings ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={GOLD} />
            <Text style={styles.loadingText}>{isIOS ? 'App Store' : 'Google Play'} paketleri yükleniyor...</Text>
          </View>
        ) : offeringsError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{offeringsError}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadOfferings}>
              <Text style={styles.retryButtonText}>Tekrar Dene</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.pricingContainer}>
            {/* Monthly */}
            <TouchableOpacity
              style={[
                styles.priceCard,
                selectedPlan === 'monthly' && styles.priceCardSelected,
                !monthlyPkg && styles.priceCardDisabled,
              ]}
              onPress={() => monthlyPkg && setSelectedPlan('monthly')}
              activeOpacity={0.8}
              disabled={!monthlyPkg}
            >
              <Text style={styles.planName}>AYLIK</Text>
              <Text style={styles.planPrice}>
                {monthlyPkg ? monthlyPkg.product.priceString : 'Mevcut Değil'}
              </Text>
              {monthlyPkg && <Text style={styles.planDuration}>/ay</Text>}
              {selectedPlan === 'monthly' && monthlyPkg && (
                <View style={styles.checkCircle}>
                  <FontAwesome5 name="check" size={10} color={BLACK} />
                </View>
              )}
            </TouchableOpacity>

            {/* Yearly */}
            <TouchableOpacity
              style={[
                styles.priceCard,
                styles.priceCardYearly,
                selectedPlan === 'yearly' && styles.priceCardSelectedYearly,
                !annualPkg && styles.priceCardDisabled,
              ]}
              onPress={() => annualPkg && setSelectedPlan('yearly')}
              activeOpacity={0.9}
              disabled={!annualPkg}
            >
              <LinearGradient
                colors={['rgba(251, 191, 36, 0.1)', 'rgba(251, 191, 36, 0.0)']}
                style={styles.yearlyGradient}
              />
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>AVANTAJLI</Text>
              </View>
              <Text style={styles.planNameYearly}>YILLIK (Önerilen)</Text>
              <Text style={styles.planPriceYearly}>
                {annualPkg ? annualPkg.product.priceString : 'Mevcut Değil'}
              </Text>
              {annualPkg && <Text style={styles.planDurationYearly}>/yıl</Text>}
              {monthlyEquivalent && (
                <Text style={styles.monthlyEquivalent}>{monthlyEquivalent}</Text>
              )}
              {selectedPlan === 'yearly' && annualPkg && (
                <View style={styles.checkCircleYearly}>
                  <FontAwesome5 name="check" size={10} color={BLACK} />
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Purchase Button */}
        <TouchableOpacity
          style={[
            styles.purchaseButton,
            (!isPro && (!selectedPackageAvailable || isLoadingOfferings || isPurchasing || isRestoring)) &&
              styles.purchaseButtonDisabled,
          ]}
          onPress={handlePurchase}
          disabled={!isPro && (!selectedPackageAvailable || isLoadingOfferings || isPurchasing || isRestoring)}
        >
          {isPurchasing ? (
            <ActivityIndicator size="small" color={BLACK} />
          ) : (
            <Text style={styles.purchaseButtonText}>
              {isPro
                ? 'Uygulamaya Dön'
                : selectedPlan === 'yearly'
                  ? 'Yıllık Planla Başla'
                  : 'Aylık Planla Başla'}
            </Text>
          )}
        </TouchableOpacity>

        {/* Restore Purchases */}
        <TouchableOpacity
          style={styles.restoreButton}
          onPress={handleRestore}
          disabled={isRestoring || isPurchasing}
        >
          {isRestoring ? (
            <ActivityIndicator size="small" color={GOLD} />
          ) : (
            <Text style={styles.restoreButtonText}>Satın Almaları Geri Yükle</Text>
          )}
        </TouchableOpacity>

        {/* Mandatory Auto-Renewable Subscription Disclosures */}
        <Text style={styles.termsText}>
          {isIOS
            ? 'Ödeme, satın alma onayında Apple ID hesabınızdan tahsil edilir. Abonelik, mevcut dönemin bitiminden en az 24 saat önce iptal edilmediği sürece otomatik olarak yenilenir. Yenileme ücreti, dönemin bitiminden 24 saat önce hesabınızdan tahsil edilir. Aboneliğinizi App Store Hesap Ayarları bölümünden yönetebilir veya iptal edebilirsiniz.'
            : 'Ödeme, satın alma onayında Google Play hesabınızdan tahsil edilir. Abonelik, mevcut dönemin bitiminden en az 24 saat önce iptal edilmediği sürece otomatik olarak yenilenir. Aboneliğinizi Google Play → Ödemeler ve abonelikler bölümünden yönetebilir veya iptal edebilirsiniz.'}
        </Text>

        {/* Legal Links */}
        <View style={styles.legalLinksRow}>
          <TouchableOpacity onPress={() => openLegalLink(TERMS_URL)}>
            <Text style={styles.legalLinkText}>Kullanım Koşulları (EULA)</Text>
          </TouchableOpacity>
          <Text style={styles.legalDivider}>•</Text>
          <TouchableOpacity onPress={() => openLegalLink(PRIVACY_URL)}>
            <Text style={styles.legalLinkText}>Gizlilik Politikası</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BLACK,
  },
  glowTop: {
    position: 'absolute',
    top: -100,
    left: -100,
    width: width,
    height: width,
    backgroundColor: ROYAL_PURPLE,
    opacity: 0.15,
    borderRadius: width,
  },
  glowBottom: {
    position: 'absolute',
    bottom: -150,
    right: -100,
    width: width,
    height: width,
    backgroundColor: GOLD,
    opacity: 0.1,
    borderRadius: width,
  },
  scrollContent: {
    padding: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'flex-end',
    marginBottom: 20,
  },
  closeButton: {
    padding: 8,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: GOLD,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: '#e5e7eb',
    marginTop: 8,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  activeBadgeText: {
    color: EMERALD,
    fontSize: 13,
    fontWeight: '700',
  },
  featuresContainer: {
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  featureTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  featureTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 13,
    color: '#9ca3af',
    lineHeight: 19,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    marginBottom: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    gap: 10,
  },
  loadingText: {
    color: '#9ca3af',
    fontSize: 13,
  },
  errorBox: {
    alignItems: 'center',
    padding: 20,
    marginBottom: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    backgroundColor: 'rgba(251, 191, 36, 0.06)',
    gap: 12,
  },
  errorText: {
    color: '#e5e7eb',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  retryButton: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: GOLD,
  },
  retryButtonText: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '600',
  },
  pricingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  priceCard: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#333',
    position: 'relative',
  },
  priceCardDisabled: {
    opacity: 0.45,
  },
  priceCardSelected: {
    borderColor: '#fff',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  priceCardYearly: {
    borderColor: 'rgba(251, 191, 36, 0.5)',
    backgroundColor: 'rgba(251, 191, 36, 0.05)',
  },
  priceCardSelectedYearly: {
    borderColor: GOLD,
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
  },
  yearlyGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
  },
  discountBadge: {
    position: 'absolute',
    top: -12,
    backgroundColor: GOLD,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  discountText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: BLACK,
  },
  planName: {
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '600',
    marginBottom: 8,
  },
  planNameYearly: {
    fontSize: 12,
    color: GOLD,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 8,
    textAlign: 'center',
  },
  planPrice: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  planDuration: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 2,
  },
  planPriceYearly: {
    fontSize: 24,
    fontWeight: 'bold',
    color: GOLD,
    textAlign: 'center',
  },
  planDurationYearly: {
    fontSize: 13,
    color: GOLD,
    marginTop: 2,
  },
  monthlyEquivalent: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 8,
    textAlign: 'center',
  },
  checkCircle: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleYearly: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  purchaseButton: {
    backgroundColor: GOLD,
    borderRadius: 30,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: GOLD,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  purchaseButtonDisabled: {
    opacity: 0.5,
  },
  purchaseButtonText: {
    color: BLACK,
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  restoreButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginBottom: 16,
  },
  restoreButtonText: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  termsText: {
    fontSize: 11,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 14,
  },
  legalLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  legalLinkText: {
    fontSize: 12,
    color: '#d1d5db',
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
  legalDivider: {
    color: '#6b7280',
    fontSize: 12,
  },
});
