import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, FlatList, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useClassrooms } from '@/features/classroom/classroom-store';
import type { Student } from '@/features/classroom/types';
import { ClassroomColors } from '@/styles/classroom/colors';
import { classroomDetailStyles as styles } from '@/styles/classroom/detail.styles';

export default function ClassroomDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getClassroomById, deleteClassroom } = useClassrooms();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้ดึงข้อมูลห้องเรียนล่าสุดจาก classroomApi.fetchClassroomById(id)
  const classroom = id ? getClassroomById(id) : undefined;

  if (!classroom) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>ไม่พบข้อมูลห้องเรียน</Text>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
            <Text style={styles.actionButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleEdit = () => {
    router.push({ pathname: '/classroom/edit/[id]', params: { id: classroom.id } });
  };

  const handleDelete = () => {
    Alert.alert(
      'ลบห้องเรียน',
      `ต้องการลบห้อง ม.${classroom.grade}/${classroom.room} ใช่หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบ',
          style: 'destructive',
          onPress: () => {
            deleteClassroom(classroom.id);
            router.replace({ pathname: '/', params: { tab: 'classroom' } });
          },
        },
      ]
    );
  };

  const handleOpenStudentDetail = (student: Student) => {
    // TODO(API): หากต้องดูข้อมูลเพิ่มเติมของนักเรียน ให้เรียก classroomApi.fetchStudentById(student.id)
    setSelectedStudent(student);
  };

  const renderStudentRow = ({ item }: { item: Student }) => (
    <Pressable
      onPress={() => handleOpenStudentDetail(item)}
      style={({ pressed }) => [styles.tableRow, pressed && styles.tableRowPressed]}>
      <View style={styles.colCode}>
        <Text style={styles.cellCodeText} numberOfLines={1}>
          {item.studentCode}
        </Text>
      </View>

      <View style={styles.colName}>
        <Text style={styles.cellNameText} numberOfLines={1}>
          {item.fullName}
        </Text>
      </View>

      <View style={styles.colAction}>
        <Pressable
          onPress={() => handleOpenStudentDetail(item)}
          accessibilityLabel={`ดูรายละเอียด ${item.fullName}`}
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
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={18}
            tintColor={ClassroomColors.textPrimary}
          />
          <Text style={styles.backButtonText}>รายการห้องเรียน</Text>
        </Pressable>

        <View style={styles.headerRow}>
          <Text style={styles.title}>ข้อมูลห้องเรียน</Text>
          <View style={styles.headerActions}>
            <Pressable
              onPress={handleEdit}
              style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
              <Text style={styles.actionButtonText}>แก้ไข</Text>
            </Pressable>
            <Pressable
              onPress={handleDelete}
              style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
              <Text style={styles.actionButtonText}>ลบ</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            <Text style={styles.infoLabel}>ครูที่ปรึกษา  </Text>
            {classroom.advisorName}
          </Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>
              <Text style={styles.infoLabel}>ชั้น  </Text>
              มัธยมศึกษาปีที่ {classroom.grade}
            </Text>
            <Text style={styles.infoText}>
              <Text style={styles.infoLabel}>ห้องที่  </Text>
              {classroom.room}
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>นักเรียน</Text>
          <Text style={styles.sectionCount}>{classroom.students.length} คน</Text>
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
            data={classroom.students}
            keyExtractor={(item) => item.id}
            renderItem={renderStudentRow}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>ยังไม่มีรายชื่อนักเรียน</Text>
              </View>
            }
          />
        </View>
      </View>

      <Modal
        visible={selectedStudent !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedStudent(null)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setSelectedStudent(null)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Text style={styles.modalTitle}>ข้อมูลนักเรียน</Text>

            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>รหัสนักเรียน</Text>
              <Text style={styles.modalValue}>{selectedStudent?.studentCode}</Text>
            </View>

            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>ชื่อ - นามสกุล</Text>
              <Text style={styles.modalValue}>{selectedStudent?.fullName}</Text>
            </View>

            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>ชั้นเรียน / ห้อง</Text>
              <Text style={styles.modalValue}>
                มัธยมศึกษาปีที่ {classroom.grade} ห้องที่ {classroom.room}
              </Text>
            </View>

            <Pressable
              onPress={() => setSelectedStudent(null)}
              style={({ pressed }) => [styles.modalCloseButton, pressed && styles.pressed]}>
              <Text style={styles.modalCloseText}>ปิด</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
