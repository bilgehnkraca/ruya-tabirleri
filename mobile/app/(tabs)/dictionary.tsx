import React, { useMemo, useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  DREAM_CATEGORIES,
  MobileDreamSymbol,
  getAllMobileDreams,
  getCategoryMeta,
  searchMobileDreams,
} from '../../utils/dreamData';
import { getFavoriteDreamSlugs, toggleFavoriteDreamSlug } from '../../utils/dreamJournal';

const BLACK = '#000000';
const DARK_GRAY = '#111111';
const GOLD = '#fbbf24';
const EMERALD = '#10b981';
const PURPLE = '#8b5cf6';

export default function DictionaryScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('tumu');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [favoriteSlugs, setFavoriteSlugs] = useState<string[]>([]);

  const totalCount = useMemo(() => getAllMobileDreams().length, []);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      getFavoriteDreamSlugs().then((list) => {
        if (mounted) setFavoriteSlugs(list);
      });
      return () => {
        mounted = false;
      };
    }, [])
  );

  const favoriteSet = useMemo(() => new Set(favoriteSlugs), [favoriteSlugs]);

  const filteredDreams = useMemo(
    () =>
      searchMobileDreams(
        query,
        selectedCategory,
        showFavoritesOnly ? favoriteSet : undefined
      ),
    [query, selectedCategory, showFavoritesOnly, favoriteSet]
  );

  const handleToggleFavorite = async (slug: string) => {
    const updated = await toggleFavoriteDreamSlug(slug);
    setFavoriteSlugs(updated);
  };

  const openAiWithQuery = () => {
    const trimmed = query.trim();
    const prefill = trimmed
      ? `Rüyada ${trimmed} gördüm, İslami ve psikolojik olarak yorumlar mısın?`
      : 'Rüyamı anlatmak ve yorumlatmak istiyorum.';
    router.push(`/ai-assistant?prefill=${encodeURIComponent(prefill)}`);
  };

  const renderItem = ({ item }: { item: MobileDreamSymbol }) => {
    const meta = getCategoryMeta(item.category);
    const isFav = favoriteSet.has(item.slug);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.78}
        onPress={() => router.push(`/dream/${item.slug}`)}
      >
        <View style={styles.cardTopRow}>
          <View style={styles.categoryBadge}>
            <FontAwesome5 name={meta.icon} size={10} color={GOLD} style={{ marginRight: 5 }} />
            <Text style={styles.categoryBadgeText}>{meta.label}</Text>
          </View>
          <TouchableOpacity
            onPress={() => handleToggleFavorite(item.slug)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <FontAwesome5
              name="heart"
              solid={isFav}
              size={16}
              color={isFav ? '#f43f5e' : '#4b5563'}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.cardBodyRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.cardTitle}>Rüyada {item.name} Görmek</Text>
            <Text style={styles.cardDesc} numberOfLines={2}>
              {item.shortDescription}
            </Text>
          </View>
          <FontAwesome5 name="chevron-right" size={14} color="#6b7280" />
        </View>
      </TouchableOpacity>
    );
  };

  const renderAiCard = () => (
    <TouchableOpacity style={styles.aiPromptCard} activeOpacity={0.85} onPress={openAiWithQuery}>
      <LinearGradient
        colors={['rgba(139, 92, 246, 0.25)', 'rgba(251, 191, 36, 0.12)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.aiPromptGradient}
      >
        <View style={styles.aiPromptIcon}>
          <FontAwesome5 name="magic" size={18} color={GOLD} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.aiPromptTitle}>Özel Rüyamı Sırdaş AI&apos;a Sor</Text>
          <Text style={styles.aiPromptDesc}>
            {query.trim()
              ? `"${query.trim()}" içeren rüyanı detaylıca yorumlat`
              : 'Birden fazla sembol içeren rüyanı tek seferde analiz ettir'}
          </Text>
        </View>
        <FontAwesome5 name="arrow-right" size={14} color={GOLD} />
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topRow}>
          <View>
            <Text style={styles.heading}>Rüya Sözlüğü</Text>
            <View style={styles.offlineBadge}>
              <View style={styles.offlineDot} />
              <Text style={styles.offlineText}>{totalCount} Sembol • Çevrimdışı</Text>
            </View>
          </View>

          <View style={styles.topActions}>
            <TouchableOpacity
              style={[styles.iconActionBtn, showFavoritesOnly && styles.iconActionBtnActive]}
              onPress={() => setShowFavoritesOnly((prev) => !prev)}
            >
              <FontAwesome5
                name="heart"
                solid={showFavoritesOnly}
                size={15}
                color={showFavoritesOnly ? '#f43f5e' : '#d1d5db'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.journalBtn}
              onPress={() => router.push('/dream-journal')}
            >
              <FontAwesome5 name="book" size={13} color={BLACK} style={{ marginRight: 6 }} />
              <Text style={styles.journalBtnText}>Günlüğüm</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchContainer}>
          <FontAwesome5 name="search" size={15} color="#9ca3af" style={{ marginRight: 10 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rüyada ne gördün? (ör: yılan, su, altın...)"
            placeholderTextColor="#6b7280"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <FontAwesome5 name="times-circle" size={16} color="#6b7280" />
            </TouchableOpacity>
          )}
        </View>

        {/* Categories */}
        <View style={styles.categoriesWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesScroll}
          >
            {DREAM_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catChip, active && styles.catChipActive]}
                  onPress={() => setSelectedCategory(cat.id)}
                  activeOpacity={0.8}
                >
                  <FontAwesome5
                    name={cat.icon}
                    size={11}
                    color={active ? BLACK : '#9ca3af'}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Result Count */}
        <View style={styles.metaRow}>
          <Text style={styles.resultCountText}>
            {showFavoritesOnly ? 'Favori Semboller' : getCategoryMeta(selectedCategory).label}:{' '}
            <Text style={{ color: GOLD, fontWeight: '700' }}>{filteredDreams.length}</Text> sonuç
          </Text>
          {(query.length > 0 || selectedCategory !== 'tumu' || showFavoritesOnly) && (
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setSelectedCategory('tumu');
                setShowFavoritesOnly(false);
              }}
            >
              <Text style={styles.clearFilterText}>Filtreyi Temizle</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Symbol List */}
        <FlatList
          data={filteredDreams}
          keyExtractor={(item) => item.slug}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={14}
          maxToRenderPerBatch={14}
          windowSize={8}
          ListFooterComponent={filteredDreams.length > 0 ? renderAiCard : null}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <FontAwesome5
                name={showFavoritesOnly ? 'heart-broken' : 'search'}
                size={34}
                color="#4b5563"
                style={{ marginBottom: 12 }}
              />
              <Text style={styles.emptyTitle}>
                {showFavoritesOnly
                  ? 'Henüz favori sembolün yok'
                  : 'Bu aramaya uygun sembol bulunamadı'}
              </Text>
              <Text style={styles.emptyDesc}>
                {showFavoritesOnly
                  ? 'Beğendiğin rüya tabirlerinin kalp simgesine dokunarak hızlı erişim için kaydedebilirsin.'
                  : 'Farklı bir kelime deneyebilir veya rüyanı doğrudan Sırdaş AI asistanına sorabilirsin.'}
              </Text>
              {!showFavoritesOnly && renderAiCard()}
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BLACK,
  },
  container: {
    flex: 1,
    backgroundColor: BLACK,
    paddingHorizontal: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 14,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: GOLD,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: EMERALD,
    marginRight: 6,
  },
  offlineText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '500',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: DARK_GRAY,
    borderWidth: 1,
    borderColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionBtnActive: {
    borderColor: 'rgba(244, 63, 94, 0.5)',
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
  },
  journalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  journalBtnText: {
    color: BLACK,
    fontSize: 13,
    fontWeight: 'bold',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#12121a',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15,
  },
  categoriesWrap: {
    height: 40,
    marginBottom: 10,
  },
  categoriesScroll: {
    alignItems: 'center',
    gap: 8,
    paddingRight: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  catChipActive: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },
  catChipText: {
    color: '#d1d5db',
    fontSize: 12,
    fontWeight: '600',
  },
  catChipTextActive: {
    color: BLACK,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  resultCountText: {
    color: '#9ca3af',
    fontSize: 12,
  },
  clearFilterText: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 110,
  },
  card: {
    backgroundColor: '#101016',
    borderWidth: 1,
    borderColor: '#232330',
    borderRadius: 16,
    padding: 15,
    marginBottom: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  categoryBadgeText: {
    color: GOLD,
    fontSize: 10,
    fontWeight: '700',
  },
  cardBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    color: '#f9fafb',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardDesc: {
    color: '#9ca3af',
    fontSize: 13,
    lineHeight: 19,
  },
  aiPromptCard: {
    marginTop: 8,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.45)',
    width: '100%',
  },
  aiPromptGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  aiPromptIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiPromptTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  aiPromptDesc: {
    color: '#d1d5db',
    fontSize: 12,
    lineHeight: 17,
  },
  emptyBox: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 12,
  },
  emptyTitle: {
    color: '#f3f4f6',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyDesc: {
    color: '#9ca3af',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 20,
  },
});
