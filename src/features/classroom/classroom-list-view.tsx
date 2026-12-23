import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { useClassrooms } from '@/features/classroom/classroom-store';
import type { Classroom } from '@/features/classroom/types';
import { ClassroomColors } from '@/styles/classroom/colors';
import { classroomListStyles as styles } from '@/styles/classroom/list.styles';

export function ClassroomListView() {
  const { classrooms, isLoading, refreshClassrooms } = useClassrooms();
  const [searchQuery, setSearchQuery] = useState('');

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้เรียก refreshClassrooms(searchQuery) แบบ debounce
  const filteredClassrooms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return classrooms;

    return classrooms.filter((item) => {
      const gradeRoom = `${item.grade}/${item.room}`;
      return (
        gradeRoom.includes(query) ||
        item.grade.includes(query) ||
        item.room.includes(query) ||
        item.advisorName.toLowerCase().includes(query)
      );
    });
  }, [classrooms, searchQuery]);

  const handleOpenDetail = (id: string) => {
    router.push({ pathname: '/classroom/[id]', params: { id } });
  };

  const renderItem = ({ item }: { item: Classroom }) => (
    <Pressable
      onPress={() => handleOpenDetail(item.id)}
      style={({ pressed }) => [styles.tableRow, pressed && styles.tableRowPressed]}>
      <View style={styles.colGrade}>
        <Text style={styles.cellGradeText}>
          {item.grade}/{item.room}
        </Text>
      </View>

      <View style={styles.colAdvisor}>
        <Text style={styles.cellAdvisorText} numberOfLines={1}>
          {item.advisorName}
        </Text>
      </View>

      <View style={styles.colAction}>
        <Pressable
          onPress={() => handleOpenDetail(item.id)}
          accessibilityLabel={`ดูรายละเอียดห้อง ${item.grade}/${item.room}`}
          style={({ pressed }) => [styles.viewIconButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'eye', android: 'visibility', web: 'visibility' }}
            size={22}
            tintColor={ClassroomColors.textPrimary}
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
            placeholder="ชั้น ห้อง ครูที่ปรึกษา"
            placeholderTextColor={ClassroomColors.textSecondary}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          <View style={styles.searchIconButton}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              size={20}
              tintColor={ClassroomColors.textPrimary}
            />
          </View>
        </View>

        <Pressable
          onPress={() => router.push('/classroom/create')}
          style={({ pressed }) => [styles.createButton, pressed && styles.pressed]}>
          <Text style={styles.createButtonText}>สร้างห้องเรียน</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>รายการห้องเรียน</Text>
        <Text style={styles.sectionCount}>{filteredClassrooms.length} ห้อง</Text>
      </View>

      <View style={styles.tableWrapper}>
        <View pointerEvents="none" style={styles.verticalGridOverlay}>
          <View style={styles.gridColGrade} />
          <View style={styles.gridColAdvisor} />
          <View style={styles.gridColAction} />
        </View>

        <View style={styles.tableHeader}>
          <View style={styles.colGrade}>
            <Text style={styles.headerText}>ชั้น ห้อง</Text>
          </View>
          <View style={styles.colAdvisor}>
            <Text style={styles.headerText}>ครูที่ปรึกษา</Text>
          </View>
          <View style={styles.colAction}>
            <Text style={styles.headerText}>ดูรายละเอียด</Text>
          </View>
        </View>

        <FlatList
          data={filteredClassrooms}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          style={styles.tableBody}
          contentContainerStyle={styles.tableBodyContent}
          showsVerticalScrollIndicator={false}
          refreshing={isLoading}
          onRefresh={() => void refreshClassrooms(searchQuery)}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search_off', web: 'search_off' }}
                size={28}
                tintColor={ClassroomColors.textSecondary}
              />
              <Text style={styles.emptyStateText}>ไม่พบห้องเรียนที่ค้นหา</Text>
            </View>
          }
        />
      </View>
    </View>
  );
}
