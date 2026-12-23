import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { getCategoryMeta, getDreamBySlug } from '../../utils/dreamData';
import { getFavoriteDreamSlugs, toggleFavoriteDreamSlug } from '../../utils/dreamJournal';
import AdBanner from '../../components/AdBanner';

const BLACK = '#000000';
const GOLD = '#fbbf24';
const EMERALD = '#10b981';
const PURPLE = '#a78bfa';

type DetailTab = 'general' | 'religious' | 'psychological';

export default function DreamDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const dream = slug ? getDreamBySlug(String(slug)) : undefined;

  const [activeTab, setActiveTab] = useState<DetailTab>('general');
  const [isFavorite, setIsFavorite] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (!dream) return;
    getFavoriteDreamSlugs().then((list) => {
      setIsFavorite(list.includes(dream.slug));
    });
  }, [dream?.slug]);

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const stopSpeech = () => {
    Speech.stop();
    setIsSpeaking(false);
  };

  const handleTabChange = (tab: DetailTab) => {
    stopSpeech();
    setActiveTab(tab);
  };

  const handleToggleFavorite = async () => {
    if (!dream) return;
    const updated = await toggleFavoriteDreamSlug(dream.slug);
    setIsFavorite(updated.includes(dream.slug));
  };

  const handleToggleSpeech = () => {
    if (!dream) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }

    const speechText =
      activeTab === 'general'
        ? `Rüyada ${dream.name} görmek. ${dream.general}`
        : activeTab === 'religious'
          ? `Rüyada ${dream.name} görmek, İslami ve Diyanet tabiri. ${dream.religious}`
          : `Rüyada ${dream.name} görmek, psikolojik analiz. ${dream.psychological}`;

    setIsSpeaking(true);
    Speech.speak(speechText, {
      language: 'tr-TR',
      rate: 0.95,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  if (!dream) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFoundContainer}>
          <FontAwesome5 name="moon" size={44} color={GOLD} style={{ marginBottom: 16 }} />
          <Text style={styles.notFoundTitle}>Sembol Bulunamadı</Text>
          <Text style={styles.notFoundDesc}>
            Aradığınız rüya sembolü çevrimdışı sözlükte bulunamadı.
          </Text>
          <TouchableOpacity style={styles.backHomeBtn} onPress={() => router.back()}>
            <Text style={styles.backHomeBtnText}>Geri Dön</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const categoryMeta = getCategoryMeta(dream.category);
  const relatedDreams = dream.related
    .map((relSlug) => getDreamBySlug(relSlug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            stopSpeech();
            router.back();
          }}
          style={styles.headerIconBtn}
        >
          <FontAwesome5 name="arrow-left" size={18} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={handleToggleSpeech}
            style={[styles.ttsBtn, isSpeaking && styles.ttsBtnActive]}
          >
            <FontAwesome5
              name={isSpeaking ? 'stop' : 'volume-up'}
              size={13}
              color={isSpeaking ? BLACK : GOLD}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.ttsBtnText, isSpeaking && styles.ttsBtnTextActive]}>
              {isSpeaking ? 'Durdur' : 'Dinle'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleToggleFavorite} style={styles.headerIconBtn}>
            <FontAwesome5
              name="heart"
              solid={isFavorite}
              size={17}
              color={isFavorite ? '#f43f5e' : '#d1d5db'}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title Card */}
        <View style={styles.heroCard}>
          <View style={styles.categoryBadge}>
            <FontAwesome5 name={categoryMeta.icon} size={11} color={GOLD} style={{ marginRight: 6 }} />
            <Text style={styles.categoryBadgeText}>{categoryMeta.label}</Text>
          </View>
          <Text style={styles.title}>Rüyada {dream.name} Görmek</Text>
          <Text style={styles.summary}>{dream.shortDescription}</Text>
        </View>

        {/* 3 Intent Tabs */}
        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'general' && styles.tabBtnGeneral]}
            onPress={() => handleTabChange('general')}
          >
            <FontAwesome5
              name="compass"
              size={12}
              color={activeTab === 'general' ? BLACK : '#9ca3af'}
              style={{ marginRight: 5 }}
            />
            <Text style={[styles.tabText, activeTab === 'general' && styles.tabTextActive]}>
              Genel Yorum
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'religious' && styles.tabBtnReligious]}
            onPress={() => handleTabChange('religious')}
          >
            <FontAwesome5
              name="mosque"
              size={12}
              color={activeTab === 'religious' ? BLACK : '#9ca3af'}
              style={{ marginRight: 5 }}
            />
            <Text style={[styles.tabText, activeTab === 'religious' && styles.tabTextActive]}>
              İslami & Diyanet
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'psychological' && styles.tabBtnPsych]}
            onPress={() => handleTabChange('psychological')}
          >
            <FontAwesome5
              name="brain"
              size={12}
              color={activeTab === 'psychological' ? BLACK : '#9ca3af'}
              style={{ marginRight: 5 }}
            />
            <Text style={[styles.tabText, activeTab === 'psychological' && styles.tabTextActive]}>
              Psikolojik
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Body */}
        {activeTab === 'general' && (
          <View style={styles.contentCard}>
            <Text style={[styles.sectionTitle, { color: EMERALD }]}>
              Rüyada {dream.name} Görmek - Genel Yorum
            </Text>
            <Text style={styles.bodyText}>{dream.general}</Text>

            {dream.variations.length > 0 && (
              <View style={styles.variationsBlock}>
                <Text style={styles.variationsHeading}>Sık Görülen Senaryolar</Text>
                {dream.variations.map((v, idx) => (
                  <View key={idx} style={styles.variationCard}>
                    <Text style={styles.variationTitle}>{v.t}</Text>
                    <Text style={styles.variationBody}>{v.c}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'religious' && (
          <View style={[styles.contentCard, styles.religiousCard]}>
            <Text style={[styles.sectionTitle, { color: GOLD }]}>
              Rüyada {dream.name} Görmek - İslami ve Diyanet Tabiri
            </Text>
            <Text style={styles.bodyText}>{dream.religious}</Text>
          </View>
        )}

        {activeTab === 'psychological' && (
          <View style={[styles.contentCard, styles.psychCard]}>
            <Text style={[styles.sectionTitle, { color: PURPLE }]}>
              Rüyada {dream.name} Görmek - Psikolojik Analiz
            </Text>
            <Text style={styles.bodyText}>{dream.psychological}</Text>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.journalActionBtn}
            onPress={() => {
              stopSpeech();
              router.push(`/dream-journal?symbol=${encodeURIComponent(dream.name)}`);
            }}
          >
            <FontAwesome5 name="book" size={14} color={GOLD} style={{ marginRight: 8 }} />
            <Text style={styles.journalActionText}>Günlüğüme Kaydet</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.aiActionBtn}
            onPress={() => {
              stopSpeech();
              const prefill = `Rüyada ${dream.name.toLocaleLowerCase('tr-TR')} gördüm, yorumlar mısın?`;
              router.push(`/ai-assistant?prefill=${encodeURIComponent(prefill)}`);
            }}
          >
            <FontAwesome5 name="magic" size={14} color={BLACK} style={{ marginRight: 8 }} />
            <Text style={styles.aiActionText}>Sırdaş AI&apos;a Sor</Text>
          </TouchableOpacity>
        </View>

        {/* Related Symbols */}
        {relatedDreams.length > 0 && (
          <View style={styles.relatedSection}>
            <Text style={styles.relatedTitle}>İlgili Semboller</Text>
            <View style={styles.relatedChips}>
              {relatedDreams.map((rel) => (
                <TouchableOpacity
                  key={rel.slug}
                  style={styles.relatedChip}
                  onPress={() => {
                    stopSpeech();
                    router.push(`/dream/${rel.slug}`);
                  }}
                >
                  <Text style={styles.relatedChipText}>{rel.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={{ marginTop: 20 }}>
          <AdBanner />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BLACK,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#14141c',
    borderWidth: 1,
    borderColor: '#262633',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ttsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.4)',
  },
  ttsBtnActive: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },
  ttsBtnText: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '700',
  },
  ttsBtnTextActive: {
    color: BLACK,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 36,
  },
  heroCard: {
    backgroundColor: '#11111b',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    marginBottom: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  categoryBadgeText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    color: '#ffffff',
    fontSize: 25,
    fontWeight: '800',
    marginBottom: 8,
    lineHeight: 32,
  },
  summary: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 21,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 14,
    backgroundColor: '#14141c',
    borderWidth: 1,
    borderColor: '#262633',
  },
  tabBtnGeneral: {
    backgroundColor: EMERALD,
    borderColor: EMERALD,
  },
  tabBtnReligious: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },
  tabBtnPsych: {
    backgroundColor: PURPLE,
    borderColor: PURPLE,
  },
  tabText: {
    color: '#9ca3af',
    fontSize: 11,
    fontWeight: '700',
  },
  tabTextActive: {
    color: BLACK,
  },
  contentCard: {
    backgroundColor: '#0e0e14',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.28)',
    marginBottom: 16,
  },
  religiousCard: {
    borderColor: 'rgba(251, 191, 36, 0.35)',
    backgroundColor: 'rgba(251, 191, 36, 0.04)',
  },
  psychCard: {
    borderColor: 'rgba(167, 139, 250, 0.35)',
    backgroundColor: 'rgba(167, 139, 250, 0.05)',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 12,
    lineHeight: 24,
  },
  bodyText: {
    color: '#e5e7eb',
    fontSize: 15,
    lineHeight: 24,
  },
  variationsBlock: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#262633',
  },
  variationsHeading: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  variationCard: {
    backgroundColor: '#151520',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#262638',
  },
  variationTitle: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
  },
  variationBody: {
    color: '#d1d5db',
    fontSize: 13,
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  journalActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    backgroundColor: 'rgba(251, 191, 36, 0.08)',
  },
  journalActionText: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '700',
  },
  aiActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 14,
    backgroundColor: GOLD,
  },
  aiActionText: {
    color: BLACK,
    fontSize: 13,
    fontWeight: '700',
  },
  relatedSection: {
    marginTop: 4,
  },
  relatedTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  relatedChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  relatedChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#161622',
    borderWidth: 1,
    borderColor: '#2d2d42',
  },
  relatedChipText: {
    color: '#e5e7eb',
    fontSize: 13,
    fontWeight: '500',
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  notFoundTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  notFoundDesc: {
    color: '#9ca3af',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  backHomeBtn: {
    backgroundColor: GOLD,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  backHomeBtnText: {
    color: BLACK,
    fontSize: 14,
    fontWeight: 'bold',
  },
});
