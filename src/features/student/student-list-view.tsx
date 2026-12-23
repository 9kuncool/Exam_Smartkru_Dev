import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { useStudents } from '@/features/student/student-store';
import { getStudentFullName, type StudentRecord } from '@/features/student/types';
import { StudentColors } from '@/styles/student/colors';
import { studentListStyles as styles } from '@/styles/student/list.styles';

export function StudentListView() {
  const { students, isLoading, refreshStudents } = useStudents();
  const [searchQuery, setSearchQuery] = useState('');

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้เรียก refreshStudents(searchQuery) แบบ debounce
  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return students;

    return students.filter((item) => {
      const fullName = getStudentFullName(item).toLowerCase();
      return (
        item.studentCode.toLowerCase().includes(query) ||
        fullName.includes(query)
      );
    });
  }, [searchQuery, students]);

  const handleOpenDetail = (id: string) => {
    router.push({ pathname: '/student/[id]', params: { id } });
  };

  const renderItem = ({ item }: { item: StudentRecord }) => (
    <Pressable
      onPress={() => handleOpenDetail(item.id)}
      style={({ pressed }) => [styles.tableRow, pressed && styles.tableRowPressed]}>
      <View style={styles.colCode}>
        <Text style={styles.cellCodeText} numberOfLines={1}>
          {item.studentCode}
        </Text>
      </View>

      <View style={styles.colName}>
        <Text style={styles.cellNameText} numberOfLines={1}>
          {getStudentFullName(item)}
        </Text>
      </View>

      <View style={styles.colAction}>
        <Pressable
          onPress={() => handleOpenDetail(item.id)}
          accessibilityLabel={`ดูรายละเอียด ${getStudentFullName(item)}`}
          style={({ pressed }) => [styles.viewIconButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'eye', android: 'visibility', web: 'visibility' }}
            size={22}
            tintColor={StudentColors.textPrimary}
          />
        </Pressable>
      </View>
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
            placeholder="ชื่อ รหัสนักเรียน"
            placeholderTextColor={StudentColors.textSecondary}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          <View style={styles.searchDivider} />
          <View style={styles.searchIconWrap}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              size={20}
              tintColor={StudentColors.textPrimary}
            />
          </View>
        </View>

        <Pressable
          onPress={() => router.push('/student/create')}
          style={({ pressed }) => [styles.createButton, pressed && styles.pressed]}>
          <Text style={styles.createButtonText}>สร้างนักเรียน</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>รายการนักเรียน</Text>
        <Text style={styles.sectionCount}>{filteredStudents.length} คน</Text>
      </View>

      <View style={styles.tableWrapper}>
        <View pointerEvents="none" style={styles.verticalGridOverlay}>
          <View style={styles.gridColCode} />
          <View style={styles.gridColName} />
          <View style={styles.gridColAction} />
        </View>

        <View style={styles.tableHeader}>
          <View style={styles.colCode}>
            <Text style={styles.headerText}>รหัสนักเรียน</Text>
          </View>
          <View style={styles.colName}>
            <Text style={styles.headerText}>ชื่อ - นามสกุล</Text>
          </View>
          <View style={styles.colAction}>
            <Text style={styles.headerText}>ดูรายละเอียด</Text>
          </View>
        </View>

        <FlatList
          data={filteredStudents}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          style={styles.tableBody}
          contentContainerStyle={styles.tableBodyContent}
          showsVerticalScrollIndicator={false}
          refreshing={isLoading}
          onRefresh={() => void refreshStudents(searchQuery)}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search_off', web: 'search_off' }}
                size={28}
                tintColor={StudentColors.textSecondary}
              />
              <Text style={styles.emptyStateText}>ไม่พบรายชื่อนักเรียนที่ค้นหา</Text>
            </View>
          }
        />
      </View>
    </View>
  );
}
