import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';

import { MOCK_EXAM_YEAR_OPTIONS } from '@/data_mock/exams.mock';
import { useExams } from '@/features/exam/exam-store';
import { formatClassroomLabels, type Exam } from '@/features/exam/types';
import { ExamColors } from '@/styles/exam/colors';
import { examListStyles as styles } from '@/styles/exam/list.styles';

const YEAR_OPTIONS = MOCK_EXAM_YEAR_OPTIONS;

export function ExamListView() {
  const { exams, isLoading, refreshExams } = useExams();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('2569');
  const [showYearPicker, setShowYearPicker] = useState(false);

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้เรียก refreshExams(searchQuery, selectedYear) แบบ debounce
  const filteredExams = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return exams.filter((item) => {
      const matchesYear = selectedYear === 'ทั้งหมด' || item.year === selectedYear;
      if (!matchesYear) return false;
      if (!query) return true;
      return (
        item.subjectCode.toLowerCase().includes(query) ||
        item.subjectName.toLowerCase().includes(query) ||
        item.classroomLabels.some((label) => label.toLowerCase().includes(query)) ||
        item.teacherName.toLowerCase().includes(query)
      );
    });
  }, [exams, searchQuery, selectedYear]);

  const handleOpenDetail = (id: string) => {
    router.push({ pathname: '/exam/menu/[id]', params: { id } });
  };

  const renderExamCard = ({ item }: { item: Exam }) => (
    <Pressable
      onPress={() => handleOpenDetail(item.id)}
      style={({ pressed }) => [styles.examCard, pressed && styles.examCardPressed]}>
      <View style={styles.examCardTextWrap}>
        <Text style={styles.examCardTitle} numberOfLines={1}>
          {item.subjectCode} {item.subjectName}{' '}
          {formatClassroomLabels(item.classroomLabels)}
        </Text>
        <Text style={styles.examCardMeta} numberOfLines={1}>
          ครูผู้สอน {item.teacherName} • {item.questionCount} ข้อ
        </Text>
      </View>

      <Pressable
        onPress={() => handleOpenDetail(item.id)}
        accessibilityLabel={`ดูรายละเอียด ${item.subjectName}`}
        style={({ pressed }) => [styles.viewIconButton, pressed && styles.pressed]}>
        <SymbolView
          name={{ ios: 'eye', android: 'visibility', web: 'visibility' }}
          size={22}
          tintColor={ExamColors.textPrimary}
        />
      </Pressable>
    </Pressable>
  );

  return (
    <View style={styles.viewRoot}>
      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="รหัสวิชา ชื่อวิชา ชั้น"
            placeholderTextColor={ExamColors.textSecondary}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          <View style={styles.searchDivider} />
          <View style={styles.searchIconWrap}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              size={20}
              tintColor={ExamColors.textPrimary}
            />
          </View>
        </View>

        <Pressable
          onPress={() => router.push('/exam/create')}
          style={({ pressed }) => [styles.createButton, pressed && styles.pressed]}>
          <Text style={styles.createButtonText}>สร้างข้อสอบ</Text>
        </Pressable>
      </View>

      <View style={styles.yearRow}>
        <Pressable
          onPress={() => setShowYearPicker(true)}
          style={({ pressed }) => [styles.yearFrame, pressed && styles.pressed]}>
          <View style={styles.yearInner}>
            <Text style={styles.yearText}>
              {selectedYear === 'ทั้งหมด' ? 'ทุกปี' : `ปี ${selectedYear}`}
            </Text>
            <SymbolView
              name={{
                ios: 'chevron.down',
                android: 'keyboard_arrow_down',
                web: 'keyboard_arrow_down',
              }}
              size={16}
              tintColor={ExamColors.textPrimary}
            />
          </View>
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>รายการข้อสอบ</Text>
        <Text style={styles.sectionCount}>{filteredExams.length} ชุด</Text>
      </View>

      <FlatList
        data={filteredExams}
        keyExtractor={(item) => item.id}
        renderItem={renderExamCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshing={isLoading}
        onRefresh={() => void refreshExams(searchQuery, selectedYear)}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <SymbolView
              name={{ ios: 'doc.text', android: 'description', web: 'description' }}
              size={30}
              tintColor={ExamColors.textSecondary}
            />
            <Text style={styles.emptyStateText}>ไม่พบรายการข้อสอบที่ค้นหา</Text>
          </View>
        }
      />

      <Modal
        visible={showYearPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowYearPicker(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowYearPicker(false)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Text style={styles.modalTitle}>เลือกปีการศึกษา</Text>
            {YEAR_OPTIONS.map((year) => (
              <Pressable
                key={year}
                onPress={() => {
                  setSelectedYear(year);
                  setShowYearPicker(false);
                }}
                style={({ pressed }) => [
                  styles.modalOption,
                  year === selectedYear && styles.modalOptionActive,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.modalOptionText}>
                  {year === 'ทั้งหมด' ? 'ทุกปี' : `ปี ${year}`}
                </Text>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
