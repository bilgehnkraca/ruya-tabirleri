import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Alert,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import {
  DreamJournalEntry,
  DreamMood,
  MOOD_META,
  addJournalEntry,
  deleteJournalEntry,
  getJournalEntries,
} from '../utils/dreamJournal';

const BLACK = '#000000';
const GOLD = '#fbbf24';
const EMERALD = '#10b981';

const QUICK_TAGS = ['Yılan', 'Su', 'Altın', 'Bebek', 'Ev', 'Uçmak', 'Para', 'Ölüm'];

export default function DreamJournalScreen() {
  const router = useRouter();
  const { symbol } = useLocalSearchParams<{ symbol?: string }>();

  const [entries, setEntries] = useState<DreamJournalEntry[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<DreamMood>('huzurlu');
  const [symbolsInput, setSymbolsInput] = useState('');

  const loadEntries = useCallback(async () => {
    const data = await getJournalEntries();
    setEntries(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [loadEntries])
  );

  useEffect(() => {
    if (symbol && String(symbol).trim()) {
      const sym = String(symbol).trim();
      setTitle(`Rüyamda ${sym}`);
      setSymbolsInput(sym);
      setModalVisible(true);
    }
  }, [symbol]);

  const thisMonthCount = useMemo(() => {
    const now = new Date();
    return entries.filter((item) => {
      const d = new Date(item.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
  }, [entries]);

  const resetForm = () => {
    setTitle('');
    setContent('');
    setMood('huzurlu');
    setSymbolsInput('');
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen rüya başlığını ve detayını yazın.');
      return;
    }

    const symbols = Array.from(
      new Set(
        symbolsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );

    const updated = await addJournalEntry({
      title: title.trim(),
      content: content.trim(),
      mood,
      symbols,
    });
    setEntries(updated);
    resetForm();
    setModalVisible(false);
  };

  const handleDelete = (item: DreamJournalEntry) => {
    Alert.alert(
      'Rüyayı Sil',
      `"${item.title}" kaydını günlüğünden silmek istediğine emin misin?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            const updated = await deleteJournalEntry(item.id);
            setEntries(updated);
          },
        },
      ]
    );
  };

  const handleQuickTag = (tag: string) => {
    const current = symbolsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (current.includes(tag)) return;
    setSymbolsInput(current.length > 0 ? `${current.join(', ')}, ${tag}` : tag);
  };

  const openAiForEntry = (item: DreamJournalEntry) => {
    const prefill = `Rüya günlüğümden bir rüya yorumlatmak istiyorum. Başlık: "${item.title}". Detay: ${item.content}`;
    router.push(`/ai-assistant?prefill=${encodeURIComponent(prefill.slice(0, 1200))}`);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const renderEntry = ({ item }: { item: DreamJournalEntry }) => {
    const moodMeta = MOOD_META[item.mood] ?? MOOD_META.gizemli;
    return (
      <View style={styles.entryCard}>
        <View style={styles.entryHeader}>
          <View style={[styles.moodBadge, { backgroundColor: moodMeta.bg, borderColor: moodMeta.color }]}>
            <FontAwesome5 name={moodMeta.icon} size={11} color={moodMeta.color} style={{ marginRight: 5 }} />
            <Text style={[styles.moodBadgeText, { color: moodMeta.color }]}>{moodMeta.label}</Text>
          </View>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
        </View>

        <Text style={styles.entryTitle}>{item.title}</Text>
        <Text style={styles.entryBody}>{item.content}</Text>

        {item.symbols.length > 0 && (
          <View style={styles.tagsRow}>
            {item.symbols.map((sym, idx) => (
              <View key={`${sym}-${idx}`} style={styles.tagChip}>
                <Text style={styles.tagChipText}>#{sym}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.entryFooter}>
          <TouchableOpacity style={styles.askAiBtn} onPress={() => openAiForEntry(item)}>
            <FontAwesome5 name="magic" size={12} color={BLACK} style={{ marginRight: 6 }} />
            <Text style={styles.askAiBtnText}>Sırdaş&apos;a Yorumlat</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleDelete(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <FontAwesome5 name="trash-alt" size={14} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerIconBtn}>
          <FontAwesome5 name="arrow-left" size={18} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rüya Günlüğüm</Text>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={styles.addHeaderBtn}
        >
          <FontAwesome5 name="plus" size={15} color={BLACK} />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{entries.length}</Text>
          <Text style={styles.statLabel}>Toplam Rüya</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: EMERALD }]}>{thisMonthCount}</Text>
          <Text style={styles.statLabel}>Bu Ay</Text>
        </View>
      </View>

      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={renderEntry}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <FontAwesome5 name="book-open" size={42} color={GOLD} style={{ marginBottom: 16 }} />
            <Text style={styles.emptyTitle}>İlk Rüyanı Kaydet</Text>
            <Text style={styles.emptyDesc}>
              Gördüğün rüyaları unutmadan duygu durumu ve sembol etiketleriyle buraya kaydet. Tüm kayıtların yalnızca cihazında saklanır.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setModalVisible(true)}>
              <FontAwesome5 name="plus" size={14} color={BLACK} style={{ marginRight: 8 }} />
              <Text style={styles.emptyBtnText}>Yeni Rüya Ekle</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Add Dream Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni Rüya Kaydı</Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
              >
                <FontAwesome5 name="times" size={20} color="#9ca3af" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Başlık</Text>
              <TextInput
                style={styles.input}
                placeholder="Örn: Denizde uçmak"
                placeholderTextColor="#6b7280"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.fieldLabel}>Rüya Detayı</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Rüyanda neler gördün, nasıl hissettin?"
                placeholderTextColor="#6b7280"
                value={content}
                onChangeText={setContent}
                multiline
                textAlignVertical="top"
              />

              <Text style={styles.fieldLabel}>Duygu Durumu</Text>
              <View style={styles.moodsRow}>
                {(Object.keys(MOOD_META) as DreamMood[]).map((mKey) => {
                  const meta = MOOD_META[mKey];
                  const active = mood === mKey;
                  return (
                    <TouchableOpacity
                      key={mKey}
                      style={[
                        styles.moodOption,
                        active && { backgroundColor: meta.bg, borderColor: meta.color },
                      ]}
                      onPress={() => setMood(mKey)}
                    >
                      <FontAwesome5
                        name={meta.icon}
                        size={12}
                        color={active ? meta.color : '#6b7280'}
                        style={{ marginRight: 5 }}
                      />
                      <Text style={[styles.moodOptionText, active && { color: meta.color }]}>
                        {meta.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Sembol Etiketleri (virgülle ayır)</Text>
              <TextInput
                style={styles.input}
                placeholder="Örn: Yılan, Su, Altın"
                placeholderTextColor="#6b7280"
                value={symbolsInput}
                onChangeText={setSymbolsInput}
              />

              <View style={styles.quickTagsRow}>
                {QUICK_TAGS.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    style={styles.quickTag}
                    onPress={() => handleQuickTag(tag)}
                  >
                    <Text style={styles.quickTagText}>+ {tag}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Günlüğe Kaydet</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingVertical: 12,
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
  headerTitle: {
    color: GOLD,
    fontSize: 20,
    fontWeight: '800',
  },
  addHeaderBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#11111a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#232333',
    alignItems: 'center',
  },
  statNumber: {
    color: GOLD,
    fontSize: 26,
    fontWeight: '800',
  },
  statLabel: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  entryCard: {
    backgroundColor: '#101016',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#252533',
    marginBottom: 12,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  moodBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  dateText: {
    color: '#9ca3af',
    fontSize: 12,
  },
  entryTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  entryBody: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  tagChip: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
  },
  tagChipText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '600',
  },
  entryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#20202b',
  },
  askAiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  askAiBtnText: {
    color: BLACK,
    fontSize: 12,
    fontWeight: '700',
  },
  deleteBtn: {
    padding: 8,
  },
  emptyBox: {
    alignItems: 'center',
    paddingTop: 52,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyDesc: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 24,
  },
  emptyBtnText: {
    color: BLACK,
    fontSize: 15,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#111118',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
    borderTopWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: GOLD,
    fontSize: 18,
    fontWeight: '800',
  },
  fieldLabel: {
    color: '#d1d5db',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#1a1a24',
    borderWidth: 1,
    borderColor: '#2d2d3d',
    borderRadius: 12,
    color: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textArea: {
    minHeight: 104,
  },
  moodsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  moodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#1a1a24',
    borderWidth: 1,
    borderColor: '#2d2d3d',
  },
  moodOptionText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '600',
  },
  quickTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
    marginBottom: 18,
  },
  quickTag: {
    backgroundColor: '#1a1a24',
    borderWidth: 1,
    borderColor: '#2d2d3d',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  quickTagText: {
    color: '#d1d5db',
    fontSize: 11,
  },
  saveBtn: {
    backgroundColor: GOLD,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: Platform.OS === 'ios' ? 20 : 10,
  },
  saveBtnText: {
    color: BLACK,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
