import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CUSTOM_CLASSROOM_SLOT,
  createClassroomOption,
  formatClassroomLabel,
  getClassroomOptionsWithCustom,
} from '@/constants/classrooms';
import { ClassroomColors } from '@/styles/classroom/colors';
import { classroomFormStyles as styles } from '@/styles/classroom/form.styles';
import { classroomApi } from './classroom-api';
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
  const [grade, setGrade] = useState(initialValues?.grade ?? '1');
  const [room, setRoom] = useState(initialValues?.room ?? '1');
  const [showClassroomPicker, setShowClassroomPicker] = useState(false);
  const [customGradeInput, setCustomGradeInput] = useState('');
  const [customRoomInput, setCustomRoomInput] = useState('');
  const [customClassroomError, setCustomClassroomError] = useState<string | null>(null);

  const selectedClassroomLabel =
    grade.trim() && room.trim() ? formatClassroomLabel(grade, room) : '';

  const classroomOptions = useMemo(
    () =>
      getClassroomOptionsWithCustom(
        initialValues?.grade && initialValues?.room
          ? [{ grade: initialValues.grade, room: initialValues.room }]
          : []
      ),
    [initialValues?.grade, initialValues?.room]
  );

  const handleSelectClassroom = (nextGrade: string, nextRoom: string) => {
    setGrade(nextGrade);
    setRoom(nextRoom);
  };

  const handleClearClassroom = () => {
    setGrade('');
    setRoom('');
  };

  const handleConfirmClassroomPicker = () => {
    const trimmedGrade = customGradeInput.trim();
    const trimmedRoom = customRoomInput.trim();
    if (!trimmedGrade && !trimmedRoom) {
      setCustomClassroomError(null);
      setShowClassroomPicker(false);
      return;
    }

    if (!trimmedGrade || !trimmedRoom) {
      setCustomClassroomError('กรุณากรอกทั้งชั้นและห้อง');
      return;
    }

    const gradeNum = Number.parseInt(trimmedGrade, 10);
    const roomNum = Number.parseInt(trimmedRoom, 10);
    if (
      Number.isNaN(gradeNum) ||
      Number.isNaN(roomNum) ||
      gradeNum <= 0 ||
      roomNum <= 0
    ) {
      setCustomClassroomError('กรุณากรอกชั้นและห้องเป็นตัวเลขมากกว่า 0');
      return;
    }

    const customOption = createClassroomOption(gradeNum, roomNum);
    setCustomClassroomError(null);
    setGrade(customOption.grade);
    setRoom(customOption.room);
    setCustomGradeInput('');
    setCustomRoomInput('');
    setShowClassroomPicker(false);
  };
  const [studentInput, setStudentInput] = useState('');
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [students, setStudents] = useState<Student[]>(initialValues?.students ?? []);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const query = studentInput.trim();
    if (!query) {
      setSearchResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    let isCancelled = false;
    setIsSearching(true);
    setSearchError(null);

    const timer = setTimeout(() => {
      classroomApi
        .searchStudents(query)
        .then((response) => {
          if (isCancelled) return;
          setSearchResults(response.data);
        })
        .catch((err) => {
          if (isCancelled) return;
          setSearchResults([]);
          setSearchError(
            err instanceof Error ? err.message : 'ไม่สามารถค้นหารายชื่อนักเรียนได้'
          );
        })
        .finally(() => {
          if (!isCancelled) {
            setIsSearching(false);
          }
        });
    }, 250);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [studentInput]);

  const isStudentAlreadyAdded = (student: Student) =>
    students.some(
      (item) =>
        item.studentCode === student.studentCode || item.id === student.id
    );

  const handleSelectSuggestedStudent = (student: Student) => {
    if (isStudentAlreadyAdded(student)) {
      Alert.alert('มีรายชื่อนี้แล้ว', `${student.fullName} อยู่ในห้องเรียนนี้แล้ว`);
      return;
    }
    setStudents((prev) => [...prev, student]);
    setStudentInput('');
    setSearchResults([]);
  };

  const handleAddStudent = () => {
    const trimmed = studentInput.trim();
    if (!trimmed) {
      Alert.alert('กรุณากรอกข้อมูลนักเรียน', 'ระบุชื่อ - นามสกุล หรือรหัสนักเรียนตามด้วยชื่อ');
      return;
    }

    // ถ้าตรงกับผลการค้นหาจากฐานข้อมูลเพียงรายการเดียว ให้ใช้ข้อมูลจากฐานข้อมูลก่อน
    const exactMatch =
      searchResults.find(
        (s) =>
          s.fullName.toLowerCase() === trimmed.toLowerCase() ||
          s.studentCode === trimmed
      ) ?? (searchResults.length === 1 ? searchResults[0] : undefined);

    if (exactMatch) {
      handleSelectSuggestedStudent(exactMatch);
      return;
    }

    // Fallback กรณีเพิ่มชื่อใหม่เองที่ยังไม่มีในฐานข้อมูล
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
    setSearchResults([]);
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

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>ห้องเรียน</Text>
            <Pressable
              onPress={() => setShowClassroomPicker(true)}
              style={({ pressed }) => [styles.inputFrame, pressed && styles.pressed]}>
              <View style={styles.selectInner}>
                {selectedClassroomLabel ? (
                  <View style={styles.selectedChip}>
                    <Text style={styles.selectedChipText}>ม.{selectedClassroomLabel}</Text>
                    <Pressable
                      onPress={(event) => {
                        event.stopPropagation();
                        handleClearClassroom();
                      }}
                      hitSlop={6}
                      accessibilityLabel={`ลบห้อง ม.${selectedClassroomLabel}`}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.selectedChipRemove,
                        pressed && styles.pressed,
                      ]}>
                      <SymbolView
                        name={{
                          ios: 'xmark',
                          android: 'close',
                          web: 'close',
                        }}
                        size={12}
                        tintColor={ClassroomColors.textPrimary}
                      />
                    </Pressable>
                  </View>
                ) : (
                  <Text style={styles.placeholderText}>เลือกห้องเรียน</Text>
                )}
                <SymbolView
                  name={{
                    ios: 'chevron.down',
                    android: 'keyboard_arrow_down',
                    web: 'keyboard_arrow_down',
                  }}
                  size={16}
                  tintColor={ClassroomColors.textPrimary}
                />
              </View>
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>ชื่อนักเรียน</Text>
            <View style={styles.addStudentRow}>
              <View style={styles.addStudentInputFrame}>
                <TextInput
                  style={styles.textInput}
                  value={studentInput}
                  onChangeText={setStudentInput}
                  placeholder="พิมพ์ชื่อ หรือรหัสนักเรียน เช่น โพก้า"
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

            {studentInput.trim().length > 0 ? (
              <View style={styles.suggestionBox}>
                {isSearching ? (
                  <View style={styles.suggestionStatus}>
                    <ActivityIndicator size="small" color={ClassroomColors.surface} />
                    <Text style={styles.suggestionStatusText}>กำลังค้นหาจากฐานข้อมูล...</Text>
                  </View>
                ) : searchError ? (
                  <View style={styles.suggestionStatus}>
                    <Text style={styles.suggestionStatusText}>{searchError}</Text>
                  </View>
                ) : searchResults.length === 0 ? (
                  <View style={styles.suggestionStatus}>
                    <Text style={styles.suggestionStatusText}>
                      ไม่พบชื่อในฐานข้อมูล กด “เพิ่ม” เพื่อเพิ่มรายชื่อใหม่ได้
                    </Text>
                  </View>
                ) : (
                  searchResults.map((student, index) => {
                    const alreadyAdded = isStudentAlreadyAdded(student);
                    const isLast = index === searchResults.length - 1;
                    return (
                      <Pressable
                        key={student.id}
                        onPress={() => handleSelectSuggestedStudent(student)}
                        disabled={alreadyAdded}
                        style={({ pressed }) => [
                          styles.suggestionRow,
                          isLast && styles.suggestionRowLast,
                          alreadyAdded && styles.suggestionRowDisabled,
                          pressed && !alreadyAdded && styles.pressed,
                        ]}>
                        <View style={styles.suggestionTextWrap}>
                          <Text style={styles.suggestionName}>{student.fullName}</Text>
                          <Text style={styles.suggestionCode}>
                            รหัส {student.studentCode}
                          </Text>
                        </View>
                        <Text
                          style={
                            alreadyAdded
                              ? styles.suggestionAddedBadge
                              : styles.suggestionAddAction
                          }>
                          {alreadyAdded ? 'เพิ่มแล้ว' : '+ เลือก'}
                        </Text>
                      </Pressable>
                    );
                  })
                )}
              </View>
            ) : null}

            <Text style={styles.helperText}>
              พิมพ์คำค้นเพื่อเลือกรายชื่อจากฐานข้อมูล หรือกด “เพิ่ม” เพื่อเพิ่มรายชื่อใหม่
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

      {/* Classroom Single-Select Picker Modal */}
      <Modal
        visible={showClassroomPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowClassroomPicker(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowClassroomPicker(false)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Text style={styles.modalTitle}>เลือกห้องเรียน</Text>
            <ScrollView
              style={styles.modalOptionsScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled">
              {classroomOptions.map((option) => {
                const isSelected = selectedClassroomLabel === option.label;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => handleSelectClassroom(option.grade, option.room)}
                    style={({ pressed }) => [
                      styles.modalOptionRow,
                      isSelected && styles.modalOptionActive,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.modalOptionText}>{option.displayName}</Text>
                    <View
                      style={[
                        styles.modalCheckbox,
                        isSelected && styles.modalCheckboxChecked,
                      ]}>
                      {isSelected ? (
                        <SymbolView
                          name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                          size={14}
                          tintColor={ClassroomColors.white}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalCustomSection}>
              <Text style={styles.modalCustomLabel}>{CUSTOM_CLASSROOM_SLOT.label}</Text>
              <View style={styles.modalCustomSplitRow}>
                <TextInput
                  style={styles.modalCustomInput}
                  value={customGradeInput}
                  onChangeText={(text) => {
                    setCustomGradeInput(text.replace(/\D/g, ''));
                    if (customClassroomError) setCustomClassroomError(null);
                  }}
                  placeholder="ชั้น"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  inputMode="numeric"
                  maxLength={2}
                  returnKeyType="next"
                />
                <Text style={styles.modalCustomSlash}>/</Text>
                <TextInput
                  style={styles.modalCustomInput}
                  value={customRoomInput}
                  onChangeText={(text) => {
                    setCustomRoomInput(text.replace(/\D/g, ''));
                    if (customClassroomError) setCustomClassroomError(null);
                  }}
                  placeholder="ห้อง"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  inputMode="numeric"
                  maxLength={2}
                  returnKeyType="done"
                  onSubmitEditing={handleConfirmClassroomPicker}
                />
              </View>
              {customClassroomError ? (
                <Text style={styles.modalCustomError}>{customClassroomError}</Text>
              ) : null}
            </View>

            <Pressable
              onPress={handleConfirmClassroomPicker}
              style={({ pressed }) => [styles.modalDoneButton, pressed && styles.pressed]}>
              <Text style={styles.modalDoneButtonText}>ตกลง</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
