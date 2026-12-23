import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDailyContent } from '../../utils/dailyContent';
import { getAllMobileDreams, getPopularDreams } from '../../utils/dreamData';
import { getJournalEntries } from '../../utils/dreamJournal';
import AdBanner from '../../components/AdBanner';
import { useTabInterstitialAd } from '../../hooks/useTabInterstitialAd';

const EMERALD = '#10b981';
const GOLD = '#fbbf24';
const BLACK = '#000000';
const PURPLE = '#8b5cf6';
const { width } = Dimensions.get('window');

const prayerOrder = [
  { key: 'Fajr', name: 'İMSAK' },
  { key: 'Sunrise', name: 'GÜNEŞ' },
  { key: 'Dhuhr', name: 'ÖĞLE' },
  { key: 'Asr', name: 'İKİNDİ' },
  { key: 'Maghrib', name: 'AKŞAM' },
  { key: 'Isha', name: 'YATSI' },
];

export default function DashboardScreen() {
  const router = useRouter();
  useTabInterstitialAd();

  const daily = getDailyContent();
  const popularDreams = useMemo(() => getPopularDreams(), []);
  const totalSymbols = useMemo(() => getAllMobileDreams().length, []);

  const [timeLeft, setTimeLeft] = useState<string>('--:--:--');
  const [nextPrayerName, setNextPrayerName] = useState<string>('Hesaplanıyor...');
  const [locationName, setLocationName] = useState<string>('Konum Aranıyor...');
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [journalCount, setJournalCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      getJournalEntries().then((entries) => {
        if (mounted) setJournalCount(entries.length);
      });
      return () => {
        mounted = false;
      };
    }, [])
  );

  useEffect(() => {
    const checkOnboarding = async () => {
      const hasSeen = await AsyncStorage.getItem('@has_seen_onboarding');
      if (!hasSeen) {
        router.replace('/welcome');
      }
    };
    checkOnboarding();

    const processTimings = (
      timingsToday: Record<string, string>,
      timingsTomorrow: Record<string, string>
    ) => {
      const now = new Date();
      let nextPName = '';
      let nextPTime = new Date();
      let found = false;

      for (const prayer of prayerOrder) {
        const timeStr = timingsToday[prayer.key];
        const [h, m] = timeStr.split(':').map(Number);
        const pDate = new Date();
        pDate.setHours(h, m, 0, 0);

        if (pDate.getTime() > now.getTime()) {
          nextPName = prayer.name;
          nextPTime = pDate;
          found = true;
          break;
        }
      }

      if (!found) {
        const fajrStr = timingsTomorrow['Fajr'];
        const [h, m] = fajrStr.split(':').map(Number);
        nextPTime = new Date();
        nextPTime.setDate(nextPTime.getDate() + 1);
        nextPTime.setHours(h, m, 0, 0);
        nextPName = 'İMSAK';
      }

      setNextPrayerName(nextPName);
      setTargetDate(nextPTime);
    };

    const initPrayerTimes = async () => {
      const today = new Date().toDateString();
      const CACHE_KEY = '@prayer_times_cache';
      try {
        const cached = await AsyncStorage.getItem(CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.date === today) {
            setLocationName(parsed.city || 'İstanbul');
            processTimings(parsed.timingsToday, parsed.timingsTomorrow);
            return;
          }
        }
      } catch (e) {
        console.warn('Cache okuma hatası:', e);
      }

      let lat = 41.0082;
      let lon = 28.9784;
      let city = 'İstanbul';

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        try {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          lat = loc.coords.latitude;
          lon = loc.coords.longitude;
          const geocode = await Location.reverseGeocodeAsync({
            latitude: lat,
            longitude: lon,
          });
          if (geocode.length > 0) {
            city =
              geocode[0].city ||
              geocode[0].region ||
              geocode[0].subregion ||
              'Bulunduğunuz Konum';
          }
        } catch {
          console.log('Konum alınamadı, İstanbul kullanılacak.');
        }
      }
      setLocationName(city);

      try {
        const todayStr = `${new Date().getDate()}-${new Date().getMonth() + 1}-${new Date().getFullYear()}`;
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = `${tomorrow.getDate()}-${tomorrow.getMonth() + 1}-${tomorrow.getFullYear()}`;

        const [resToday, resTomorrow] = await Promise.all([
          fetch(`https://api.aladhan.com/v1/timings/${todayStr}?latitude=${lat}&longitude=${lon}&method=13`),
          fetch(`https://api.aladhan.com/v1/timings/${tomorrowStr}?latitude=${lat}&longitude=${lon}&method=13`),
        ]);

        const dataToday = await resToday.json();
        const dataTomorrow = await resTomorrow.json();
        const timingsToday = dataToday.data.timings;
        const timingsTomorrow = dataTomorrow.data.timings;

        await AsyncStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ date: today, city, timingsToday, timingsTomorrow, lat, lon })
        );

        processTimings(timingsToday, timingsTomorrow);
      } catch (error) {
        console.error('Vakitler çekilemedi:', error);
      }
    };

    initPrayerTimes();
  }, []);

  useEffect(() => {
    if (!targetDate) return;
    const timer = setInterval(() => {
      const now = new Date();
      const diff = targetDate.getTime() - now.getTime();
      if (diff <= 0) {
        setTimeLeft('00:00:00');
      } else {
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(
          `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
        );
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar */}
      <View style={styles.header}>
        <View style={styles.locationContainer}>
          <FontAwesome5 name="map-marker-alt" size={14} color={GOLD} />
          <Text style={styles.locationText}>{locationName}</Text>
        </View>
        <TouchableOpacity
          style={styles.proButton}
          onPress={() => router.push('/premium')}
        >
          <FontAwesome5 name="crown" size={12} color={BLACK} style={{ marginRight: 4 }} />
          <Text style={styles.proButtonText}>PRO</Text>
        </TouchableOpacity>
      </View>

      {/* Hero: Sırdaş Rüya Rehberi */}
      <LinearGradient
        colors={['#251347', '#131026', '#0c0c12']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.dreamHero}
      >
        <View style={styles.heroHeaderRow}>
          <View>
            <Text style={styles.heroBadge}>SIRDAŞ RÜYA REHBERİ</Text>
            <Text style={styles.heroTitle}>Rüyanı Anlamlandır</Text>
          </View>
          <View style={styles.heroMoonBox}>
            <FontAwesome5 name="moon" size={22} color={GOLD} />
          </View>
        </View>

        <TouchableOpacity
          style={styles.searchBarFake}
          activeOpacity={0.85}
          onPress={() => router.push('/dictionary')}
        >
          <FontAwesome5 name="search" size={14} color={GOLD} style={{ marginRight: 10 }} />
          <Text style={styles.searchBarFakeText}>
            Rüyada ne gördün? {totalSymbols}+ sembolde ara...
          </Text>
        </TouchableOpacity>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.popularRow}
        >
          {popularDreams.map((dream) => (
            <TouchableOpacity
              key={dream.slug}
              style={styles.popularChip}
              onPress={() => router.push(`/dream/${dream.slug}`)}
              activeOpacity={0.8}
            >
              <Text style={styles.popularChipText}>{dream.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.heroActionsRow}>
          <TouchableOpacity
            style={styles.heroJournalBtn}
            onPress={() => router.push('/dream-journal')}
            activeOpacity={0.85}
          >
            <FontAwesome5 name="book" size={14} color={GOLD} style={{ marginRight: 8 }} />
            <Text style={styles.heroJournalBtnText}>
              Rüya Günlüğüm{journalCount > 0 ? ` (${journalCount})` : ''}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.heroAiBtn}
            onPress={() => router.push('/ai-assistant')}
            activeOpacity={0.85}
          >
            <FontAwesome5 name="magic" size={14} color={BLACK} style={{ marginRight: 8 }} />
            <Text style={styles.heroAiBtnText}>Sırdaş AI&apos;a Sor</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Compact Prayer Time Card */}
      <View style={styles.prayerCard}>
        <View style={styles.prayerLeft}>
          <Text style={styles.prayerLabel}>Sıradaki Vakit: {nextPrayerName}</Text>
          <Text style={styles.prayerTime}>{timeLeft}</Text>
          <Text style={styles.prayerCity}>{locationName} için kalan süre</Text>
        </View>
        <TouchableOpacity
          style={styles.prayerModeButton}
          onPress={() => router.push('/prayer-mode')}
          activeOpacity={0.75}
        >
          <FontAwesome5 name="mosque" size={13} color={BLACK} style={{ marginRight: 6 }} />
          <Text style={styles.prayerModeText}>Cami Modu</Text>
        </TouchableOpacity>
      </View>

      {/* Daily Ayah & Hadith */}
      <View style={styles.ayahContainer}>
        <Text style={styles.ayahTitle}>Günün Ayeti</Text>
        <Text style={styles.ayahText}>&ldquo;{daily.ayah.text}&rdquo;</Text>
        <Text style={styles.ayahRef}>- {daily.ayah.ref}</Text>
      </View>

      <View
        style={[
          styles.ayahContainer,
          { borderColor: 'rgba(251, 191, 36, 0.4)', backgroundColor: 'rgba(251, 191, 36, 0.05)' },
        ]}
      >
        <Text style={[styles.ayahTitle, { color: EMERALD }]}>Günün Hadisi</Text>
        <Text style={styles.ayahText}>&ldquo;{daily.hadith.text}&rdquo;</Text>
        <Text style={[styles.ayahRef, { color: '#9ca3af' }]}>- {daily.hadith.ref}</Text>
      </View>

      <Text style={styles.sectionTitle}>Araçlar</Text>

      <View style={styles.grid}>
        <TouchableOpacity style={styles.card} onPress={() => router.push('/dictionary')} activeOpacity={0.7}>
          <FontAwesome5 name="book-open" size={26} color={GOLD} />
          <Text style={styles.cardText}>Rüya Sözlüğü</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/dream-journal')} activeOpacity={0.7}>
          <FontAwesome5 name="book" size={26} color={PURPLE} />
          <Text style={styles.cardText}>Rüya Günlüğü</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/zikirmatik')} activeOpacity={0.7}>
          <FontAwesome5 name="fingerprint" size={26} color={GOLD} />
          <Text style={styles.cardText}>Zikirmatik</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/imsakiye')} activeOpacity={0.7}>
          <FontAwesome5 name="clock" size={26} color={EMERALD} />
          <Text style={styles.cardText}>İmsakiye</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/qibla')} activeOpacity={0.7}>
          <FontAwesome5 name="compass" size={26} color={GOLD} />
          <Text style={styles.cardText}>Kıble Pusulası</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/esma')} activeOpacity={0.7}>
          <FontAwesome5 name="heart" size={26} color={EMERALD} />
          <Text style={styles.cardText}>Esma&apos;ül Hüsna</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/quran')} activeOpacity={0.7}>
          <FontAwesome5 name="quran" size={26} color={GOLD} />
          <Text style={styles.cardText}>Kur&apos;an-ı Kerim</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/habits')} activeOpacity={0.7}>
          <FontAwesome5 name="fire" size={26} color={EMERALD} />
          <Text style={styles.cardText}>Görevler</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/kaza')} activeOpacity={0.7}>
          <FontAwesome5 name="clipboard-list" size={26} color={GOLD} />
          <Text style={styles.cardText}>Kaza Takibi</Text>
        </TouchableOpacity>
      </View>

      <View style={{ marginTop: 12 }}>
        <AdBanner />
      </View>
    </ScrollView>
  );
}

const CARD_GAP = 10;
const CARD_WIDTH = (width - 32 - CARD_GAP * 2) / 3;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BLACK,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 2,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    color: '#fff',
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  proButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  proButtonText: {
    color: BLACK,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  dreamHero: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.45)',
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroBadge: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
  },
  heroMoonBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarFake: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 12,
  },
  searchBarFakeText: {
    color: '#d1d5db',
    fontSize: 14,
  },
  popularRow: {
    gap: 8,
    paddingBottom: 14,
  },
  popularChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  popularChipText: {
    color: '#f3f4f6',
    fontSize: 12,
    fontWeight: '600',
  },
  heroActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  heroJournalBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
  },
  heroJournalBtnText: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '700',
  },
  heroAiBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 14,
    backgroundColor: GOLD,
  },
  heroAiBtnText: {
    color: BLACK,
    fontSize: 13,
    fontWeight: '700',
  },
  prayerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  prayerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  prayerLabel: {
    color: EMERALD,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  prayerTime: {
    color: GOLD,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 1,
  },
  prayerCity: {
    color: '#9ca3af',
    fontSize: 11,
    marginTop: 2,
  },
  prayerModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  prayerModeText: {
    color: BLACK,
    fontSize: 12,
    fontWeight: 'bold',
  },
  ayahContainer: {
    backgroundColor: 'rgba(16, 185, 129, 0.06)',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  ayahTitle: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  ayahText: {
    color: '#f3f4f6',
    fontSize: 14,
    lineHeight: 21,
    fontStyle: 'italic',
  },
  ayahRef: {
    color: '#9ca3af',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 6,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CARD_GAP,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#111118',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#232333',
  },
  cardText: {
    color: '#e5e7eb',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
    textAlign: 'center',
  },
});
