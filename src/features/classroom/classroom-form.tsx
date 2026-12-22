import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClassroomColors } from '@/styles/classroom/colors';
import { classroomFormStyles as styles } from '@/styles/classroom/form.styles';
import type { ClassroomInput, Student } from './types';

interface ClassroomFormProps {
  mode: 'create' | 'edit';
  initialValues?: ClassroomInput;
  isSubmitting?: boolean;
  onSubmit: (values: ClassroomInput) => void;
}

function generateStudentCode(existing: Student[]): string {
  const numericCodes = existing
    .map((s) => Number.parseInt(s.studentCode, 10))
    .filter((n) => !Number.isNaN(n));
  const next = numericCodes.length > 0 ? Math.max(...numericCodes) + 1 : 20202448;
  return String(next);
}

export function ClassroomForm({
  mode,
  initialValues,
  isSubmitting = false,
  onSubmit,
}: ClassroomFormProps) {
  const [advisorName, setAdvisorName] = useState(initialValues?.advisorName ?? '');
  const [grade, setGrade] = useState(initialValues?.grade ?? '4');
  const [room, setRoom] = useState(initialValues?.room ?? '2');
  const [studentInput, setStudentInput] = useState('');
  const [students, setStudents] = useState<Student[]>(initialValues?.students ?? []);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleAddStudent = () => {
    const trimmed = studentInput.trim();
    if (!trimmed) {
      Alert.alert('กรุณากรอกข้อมูลนักเรียน', 'ระบุชื่อ - นามสกุล หรือรหัสนักเรียนตามด้วยชื่อ');
      return;
    }

    // TODO(API): ในอนาคตสามารถค้นหานักเรียนจาก API (/students?search=...) แล้วเลือกมาเพิ่มได้
    // Allow input like "20202448 โพก้า ซัง" or just "โพก้า ซัง"
    const match = trimmed.match(/^(\d{4,})\s+(.+)$/);
    const studentCode = match ? match[1] : generateStudentCode(students);
    const fullName = match ? match[2].trim() : trimmed;

    const newStudent: Student = {
      id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentCode,
      fullName,
    };

    setStudents((prev) => [...prev, newStudent]);
    setStudentInput('');
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    // TODO(API): หากเป็นโหมดแก้ไข สามารถเรียก API ลบรายชื่อนักเรียนออกจากห้องได้
    setStudents((prev) => prev.filter((student) => !selectedIds.includes(student.id)));
    setSelectedIds([]);
  };

  const handleSubmit = () => {
    if (!advisorName.trim()) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกชื่อคุณครูที่ปรึกษา');
      return;
    }
    if (!grade.trim() || !room.trim()) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกชั้นเรียนและห้องเรียน');
      return;
    }

    onSubmit({
      advisorName: advisorName.trim(),
      grade: grade.trim(),
      room: room.trim(),
      students,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                size={20}
                tintColor={ClassroomColors.textPrimary}
              />
              <Text style={styles.backButtonText}>ย้อนกลับ</Text>
            </Pressable>

            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={({ pressed }) => [styles.submitButton, pressed && styles.pressed]}>
              <Text style={styles.submitButtonText}>
                {mode === 'create' ? 'สร้างห้องเรียน' : 'บันทึก'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>คุณครูที่ปรึกษา</Text>
            <View style={styles.inputFrame}>
              <TextInput
                style={styles.textInput}
                value={advisorName}
                onChangeText={setAdvisorName}
                placeholder="ชื่อ - นามสกุล"
                placeholderTextColor={ClassroomColors.textSecondary}
                returnKeyType="next"
              />
            </View>
          </View>

          <View style={styles.twoColumnRow}>
            <View style={styles.halfColumn}>
              <Text style={styles.label}>ชั้นเรียน</Text>
              <View style={styles.inputFrame}>
                <TextInput
                  style={[styles.textInput, styles.centeredInput]}
                  value={grade}
                  onChangeText={setGrade}
                  placeholder="4"
                  placeholderTextColor={ClassroomColors.textSecondary}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
            </View>

            <View style={styles.halfColumn}>
              <Text style={styles.label}>ห้องเรียน</Text>
              <View style={styles.inputFrame}>
                <TextInput
                  style={[styles.textInput, styles.centeredInput]}
                  value={room}
                  onChangeText={setRoom}
                  placeholder="2"
                  placeholderTextColor={ClassroomColors.textSecondary}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>นักเรียน</Text>
            <View style={styles.addStudentRow}>
              <View style={styles.addStudentInputFrame}>
                <TextInput
                  style={styles.textInput}
                  value={studentInput}
                  onChangeText={setStudentInput}
                  placeholder="เช่น 20202448 โพก้า ซัง หรือชื่อ"
                  placeholderTextColor={ClassroomColors.textSecondary}
                  returnKeyType="done"
                  onSubmitEditing={handleAddStudent}
                />
              </View>

              <Pressable
                onPress={handleAddStudent}
                style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
                <Text style={styles.addButtonText}>เพิ่ม</Text>
              </Pressable>
            </View>
            <Text style={styles.helperText}>
              หากไม่ระบุรหัสนักเรียน ระบบจะสร้างรหัสให้อัตโนมัติ
            </Text>
          </View>

          <View style={styles.studentSection}>
            <View style={styles.studentTableHeader}>
              <Text style={styles.studentHeaderCode}>รหัสนักเรียน</Text>
              <Text style={styles.studentHeaderName}>ชื่อ - นามสกุล</Text>
            </View>

            <View style={styles.studentCard}>
              <View>
                {students.length === 0 ? (
                  <View style={styles.emptyListBox}>
                    <Text style={styles.emptyListText}>ยังไม่มีรายชื่อนักเรียน</Text>
                  </View>
                ) : (
                  students.map((student) => {
                    const isChecked = selectedIds.includes(student.id);
                    return (
                      <Pressable
                        key={student.id}
                        onPress={() => toggleSelect(student.id)}
                        style={({ pressed }) => [
                          styles.studentRow,
                          pressed && styles.pressed,
                        ]}>
                        <View
                          style={[
                            styles.checkbox,
                            isChecked && styles.checkboxChecked,
                          ]}>
                          {isChecked ? (
                            <SymbolView
                              name={{
                                ios: 'checkmark',
                                android: 'check',
                                web: 'check',
                              }}
                              size={15}
                              tintColor={ClassroomColors.textPrimary}
                            />
                          ) : null}
                        </View>

                        <View style={styles.studentRowContent}>
                          <View style={styles.studentCodeCell}>
                            <Text style={styles.studentCodeText} numberOfLines={1}>
                              {student.studentCode}
                            </Text>
                          </View>
                          <View style={styles.studentNameCell}>
                            <Text style={styles.studentNameText} numberOfLines={1}>
                              {student.fullName}
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.selectedCountText}>
                  {selectedIds.length > 0
                    ? `เลือกแล้ว ${selectedIds.length} คน`
                    : `ทั้งหมด ${students.length} คน`}
                </Text>

                <Pressable
                  onPress={handleDeleteSelected}
                  disabled={selectedIds.length === 0}
                  style={({ pressed }) => [
                    styles.deleteSelectedButton,
                    selectedIds.length === 0 && styles.deleteSelectedButtonDisabled,
                    pressed && selectedIds.length > 0 && styles.pressed,
                  ]}>
                  <Text style={styles.deleteSelectedButtonText}>ลบ</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
