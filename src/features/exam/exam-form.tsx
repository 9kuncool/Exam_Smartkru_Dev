import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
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
  getClassroomOptionsWithCustom,
  parseCustomClassroom,
} from '@/constants/classrooms';
import { useClassrooms } from '@/features/classroom/classroom-store';
import { ExamDatePickerModal } from '@/features/exam/exam-date-picker';
import { ExamTimePickerModal } from '@/features/exam/exam-time-picker';
import { ExamColors } from '@/styles/exam/colors';
import { examFormStyles as styles } from '@/styles/exam/form.styles';
import {
  CHOICE_FORMAT_OPTIONS,
  getChoicesForFormat,
  getTotalScore,
  type ChoiceFormat,
  type ExamInput,
  type ExamQuestion,
} from './types';

interface ExamFormProps {
  mode: 'create' | 'edit' | 'duplicate';
  initialValues?: ExamInput;
  isSubmitting?: boolean;
  onSubmit: (values: ExamInput) => void;
}

function resizeQuestions(
  prev: ExamQuestion[],
  nextCount: number,
  format: ChoiceFormat
): ExamQuestion[] {
  const safeCount = Math.max(1, Math.min(100, nextCount));
  const choices = getChoicesForFormat(format);
  return Array.from({ length: safeCount }, (_, idx) => {
    const existing = prev[idx];
    const correctChoice =
      existing && choices.includes(existing.correctChoice)
        ? existing.correctChoice
        : choices[0];
    return {
      number: idx + 1,
      correctChoice,
      score: existing ? existing.score : 1,
    };
  });
}

export function ExamForm({
  mode,
  initialValues,
  isSubmitting = false,
  onSubmit,
}: ExamFormProps) {
  const { classrooms } = useClassrooms();
  const isDuplicate = mode === 'duplicate';

  const [customClassroomInput, setCustomClassroomInput] = useState('');
  const [customClassroomError, setCustomClassroomError] = useState<string | null>(null);
  const [extraClassrooms, setExtraClassrooms] = useState<
    Array<{ grade: string; room: string }>
  >([]);

  const classroomOptions = useMemo(() => {
    const parsedInitial = (initialValues?.classroomLabels ?? [])
      .map((label) => parseCustomClassroom(label))
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .map((item) => ({ grade: item.grade, room: item.room }));
    const fromStore = classrooms.map((c) => ({ grade: c.grade, room: c.room }));
    return getClassroomOptionsWithCustom([
      ...parsedInitial,
      ...fromStore,
      ...extraClassrooms,
    ]).map((opt) => opt.label);
  }, [classrooms, extraClassrooms, initialValues?.classroomLabels]);

  const [teacherName, setTeacherName] = useState(initialValues?.teacherName ?? '');
  const [subjectCode, setSubjectCode] = useState(initialValues?.subjectCode ?? '020213');
  const [subjectName, setSubjectName] = useState(initialValues?.subjectName ?? 'ภาษาไทย');
  const [classroomLabels, setClassroomLabels] = useState<string[]>(
    initialValues?.classroomLabels?.length
      ? initialValues.classroomLabels
      : [classroomOptions[0] ?? '1/1']
  );
  const [questionCountText, setQuestionCountText] = useState(
    String(initialValues?.questionCount ?? 5)
  );
  const [examDate, setExamDate] = useState(initialValues?.examDate ?? '');
  const [examTime, setExamTime] = useState(initialValues?.examTime ?? '');
  const [choiceFormat, setChoiceFormat] = useState<ChoiceFormat>(
    initialValues?.choiceFormat ?? 'ก ข ค ง'
  );
  const [questions, setQuestions] = useState<ExamQuestion[]>(() =>
    resizeQuestions(
      initialValues?.questions ?? [],
      initialValues?.questionCount ?? 5,
      initialValues?.choiceFormat ?? 'ก ข ค ง'
    )
  );

  const [showClassroomPicker, setShowClassroomPicker] = useState(false);
  const [showFormatPicker, setShowFormatPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const choices = useMemo(() => getChoicesForFormat(choiceFormat), [choiceFormat]);
  const totalScore = useMemo(() => getTotalScore(questions), [questions]);

  const handleQuestionCountChange = (text: string) => {
    setQuestionCountText(text);
    const parsed = Number.parseInt(text, 10);
    if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 100) {
      setQuestions((prev) => resizeQuestions(prev, parsed, choiceFormat));
    }
  };

  const handleFormatSelect = (nextFormat: ChoiceFormat) => {
    setChoiceFormat(nextFormat);
    setShowFormatPicker(false);
    setQuestions((prev) => resizeQuestions(prev, prev.length, nextFormat));
  };

  const handleSelectChoice = (questionNumber: number, choice: string) => {
    if (isDuplicate) return;
    setQuestions((prev) =>
      prev.map((q) =>
        q.number === questionNumber ? { ...q, correctChoice: choice } : q
      )
    );
  };

  const handleScoreChange = (questionNumber: number, text: string) => {
    if (isDuplicate) return;
    const numeric = Number.parseFloat(text);
    setQuestions((prev) =>
      prev.map((q) =>
        q.number === questionNumber
          ? { ...q, score: Number.isNaN(numeric) ? 0 : numeric }
          : q
      )
    );
  };

  const handleToggleClassroom = (label: string) => {
    setClassroomLabels((prev) =>
      prev.includes(label)
        ? prev.filter((item) => item !== label)
        : [...prev, label]
    );
  };

  const handleAddCustomClassroom = () => {
    const parsed = parseCustomClassroom(customClassroomInput);
    if (!parsed) {
      setCustomClassroomError('กรุณากรอกรูปแบบ n/m เช่น 4/2');
      return;
    }

    setCustomClassroomError(null);
    setExtraClassrooms((prev) =>
      prev.some((r) => r.grade === parsed.grade && r.room === parsed.room)
        ? prev
        : [...prev, { grade: parsed.grade, room: parsed.room }]
    );
    setClassroomLabels((prev) =>
      prev.includes(parsed.label) ? prev : [...prev, parsed.label]
    );
    setCustomClassroomInput('');
  };

  const handleSubmit = () => {
    if (!subjectCode.trim() || !subjectName.trim()) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกรหัสวิชาและชื่อวิชา');
      return;
    }
    if (!teacherName.trim()) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกชื่อคุณครูผู้สอน');
      return;
    }
    if (classroomLabels.length === 0) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณาเลือกห้องเรียนอย่างน้อย 1 ห้อง');
      return;
    }

    const parsedCount = Number.parseInt(questionCountText, 10);
    const finalCount =
      !Number.isNaN(parsedCount) && parsedCount > 0 ? parsedCount : questions.length;

    // TODO(API): เชื่อมต่อ validation / upload เฉลยข้อสอบไปยัง backend ได้ที่จุดนี้
    onSubmit({
      year: initialValues?.year ?? '2569',
      subjectCode: subjectCode.trim(),
      subjectName: subjectName.trim(),
      teacherName: teacherName.trim(),
      classroomLabels,
      questionCount: finalCount,
      examDate: examDate.trim(),
      examTime: examTime.trim(),
      choiceFormat,
      questions,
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
                tintColor={ExamColors.textPrimary}
              />
              <Text style={styles.backButtonText}>ย้อนกลับ</Text>
            </Pressable>

            <View style={styles.headerActions}>
              {mode === 'edit' ? (
                <>
                  <Pressable
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.primaryButtonText}>บันทึก</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => router.back()}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.primaryButtonText}>ยกเลิก</Text>
                  </Pressable>
                </>
              ) : (
                <Pressable
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.primaryButtonText}>
                    {mode === 'duplicate' ? 'คัดลอกข้อสอบ' : 'สร้างข้อสอบ'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {isDuplicate ? (
            <View style={styles.duplicateBanner}>
              <Text style={styles.duplicateBannerText}>
                โหมดคัดลอกข้อสอบ: สามารถแก้ไขได้เฉพาะห้องเรียน
              </Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>คุณครูผู้สอน</Text>
            <View style={styles.inputFrame}>
              <TextInput
                style={[styles.textInput, isDuplicate && styles.textInputDisabled]}
                value={teacherName}
                onChangeText={setTeacherName}
                editable={!isDuplicate}
                placeholder="ชื่อ - นามสกุล"
                placeholderTextColor={ExamColors.textSecondary}
              />
            </View>
          </View>

          <View style={styles.twoColumnRow}>
            <View style={styles.colFlex1}>
              <Text style={styles.label}>รหัสวิชา</Text>
              <View style={styles.inputFrame}>
                <TextInput
                  style={[styles.textInput, isDuplicate && styles.textInputDisabled]}
                  value={subjectCode}
                  onChangeText={setSubjectCode}
                  editable={!isDuplicate}
                  placeholder="020213"
                  placeholderTextColor={ExamColors.textSecondary}
                />
              </View>
            </View>

            <View style={styles.colFlex15}>
              <Text style={styles.label}>ชื่อวิชา</Text>
              <View style={styles.inputFrame}>
                <TextInput
                  style={[styles.textInput, isDuplicate && styles.textInputDisabled]}
                  value={subjectName}
                  onChangeText={setSubjectName}
                  editable={!isDuplicate}
                  placeholder="ภาษาไทย"
                  placeholderTextColor={ExamColors.textSecondary}
                />
              </View>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>ห้องเรียน</Text>
            <Pressable
              onPress={() => setShowClassroomPicker(true)}
              style={({ pressed }) => [styles.inputFrame, pressed && styles.pressed]}>
              <View style={styles.multiSelectInner}>
                <View style={styles.selectedChipsWrap}>
                  {classroomLabels.length > 0 ? (
                    classroomLabels.map((label) => (
                      <View key={label} style={styles.selectedChip}>
                        <Text style={styles.selectedChipText}>ม.{label}</Text>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.placeholderText}>เลือกห้องเรียน</Text>
                  )}
                </View>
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

          <View style={styles.twoColumnRow}>
            <View style={styles.colFlex1}>
              <Text style={styles.label}>จำนวนข้อ</Text>
              <View style={styles.inputFrame}>
                <TextInput
                  style={[
                    styles.textInput,
                    styles.centeredInput,
                    isDuplicate && styles.textInputDisabled,
                  ]}
                  value={questionCountText}
                  onChangeText={handleQuestionCountChange}
                  editable={!isDuplicate}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="20"
                  placeholderTextColor={ExamColors.textSecondary}
                />
              </View>
            </View>

            <View style={styles.colFlex13}>
              <Text style={styles.label}>วันที่สอบ</Text>
              <Pressable
                onPress={() => !isDuplicate && setShowDatePicker(true)}
                disabled={isDuplicate}
                style={({ pressed }) => [
                  styles.inputFrame,
                  pressed && !isDuplicate && styles.pressed,
                ]}>
                <View
                  style={[
                    styles.dropdownInner,
                    isDuplicate && styles.dropdownInnerDisabled,
                  ]}>
                  <Text
                    style={[
                      styles.dropdownText,
                      isDuplicate && styles.dropdownTextDisabled,
                    ]}
                    numberOfLines={1}>
                    {examDate || 'เลือกวันที่'}
                  </Text>
                  <SymbolView
                    name={{
                      ios: 'calendar',
                      android: 'calendar_today',
                      web: 'calendar_today',
                    }}
                    size={16}
                    tintColor={
                      isDuplicate ? ExamColors.disabledText : ExamColors.textPrimary
                    }
                  />
                </View>
              </Pressable>
            </View>
          </View>

          <View style={styles.twoColumnRow}>
            <View style={styles.colFlex1}>
              <Text style={styles.label}>เวลาสอบ</Text>
              <Pressable
                onPress={() => !isDuplicate && setShowTimePicker(true)}
                disabled={isDuplicate}
                style={({ pressed }) => [
                  styles.inputFrame,
                  pressed && !isDuplicate && styles.pressed,
                ]}>
                <View
                  style={[
                    styles.dropdownInner,
                    isDuplicate && styles.dropdownInnerDisabled,
                  ]}>
                  <Text
                    style={[
                      styles.dropdownText,
                      isDuplicate && styles.dropdownTextDisabled,
                    ]}
                    numberOfLines={1}>
                    {examTime || 'เลือกเวลา'}
                  </Text>
                  <SymbolView
                    name={{
                      ios: 'clock',
                      android: 'schedule',
                      web: 'schedule',
                    }}
                    size={16}
                    tintColor={
                      isDuplicate ? ExamColors.disabledText : ExamColors.textPrimary
                    }
                  />
                </View>
              </Pressable>
            </View>

            <View style={styles.colFlex13}>
              <Text style={styles.label}>เลือกรูปแบบคำตอบ</Text>
              <Pressable
                onPress={() => !isDuplicate && setShowFormatPicker(true)}
                disabled={isDuplicate}
                style={({ pressed }) => [
                  styles.inputFrame,
                  pressed && !isDuplicate && styles.pressed,
                ]}>
                <View
                  style={[
                    styles.dropdownInner,
                    isDuplicate && styles.dropdownInnerDisabled,
                  ]}>
                  <Text
                    style={[
                      styles.dropdownText,
                      isDuplicate && styles.dropdownTextDisabled,
                    ]}
                    numberOfLines={1}>
                    {choiceFormat}
                  </Text>
                  <SymbolView
                    name={{
                      ios: 'chevron.down',
                      android: 'keyboard_arrow_down',
                      web: 'keyboard_arrow_down',
                    }}
                    size={16}
                    tintColor={
                      isDuplicate ? ExamColors.disabledText : ExamColors.textPrimary
                    }
                  />
                </View>
              </Pressable>
            </View>
          </View>

          <View style={styles.answerCard}>
            <View style={styles.answerHeaderRow}>
              <View style={styles.answerHeaderSpacer} />
              <Text style={styles.answerHeaderScore}>คะแนน</Text>
              <Text style={styles.answerHeaderTotal}>คะแนนรวม</Text>
            </View>

            <View style={styles.answerBodyRow}>
              <View style={styles.questionList}>
                {questions.map((question) => (
                  <View key={question.number} style={styles.questionRow}>
                    <Text style={styles.questionNumber}>{question.number}.</Text>

                    <View style={styles.choicesWrap}>
                      {choices.map((choice) => {
                        const isSelected = question.correctChoice === choice;
                        return (
                          <Pressable
                            key={choice}
                            onPress={() => handleSelectChoice(question.number, choice)}
                            disabled={isDuplicate}
                            style={({ pressed }) => [
                              styles.choiceBubble,
                              isSelected && styles.choiceBubbleActive,
                              pressed && !isDuplicate && styles.pressed,
                            ]}>
                            <Text style={styles.choiceText}>{choice}</Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <TextInput
                      style={[
                        styles.scoreInput,
                        isDuplicate && styles.textInputDisabled,
                      ]}
                      value={String(question.score)}
                      onChangeText={(text) => handleScoreChange(question.number, text)}
                      editable={!isDuplicate}
                      keyboardType="decimal-pad"
                    />
                  </View>
                ))}
              </View>

              <View style={styles.totalBoxWrap}>
                <View style={styles.totalBox}>
                  <Text style={styles.totalBoxText}>{totalScore}</Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Classroom Multi-Select Picker Modal */}
      <Modal
        visible={showClassroomPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowClassroomPicker(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowClassroomPicker(false)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Text style={styles.modalTitle}>เลือกห้องเรียน (เลือกได้มากกว่า 1)</Text>
            <ScrollView
              style={styles.modalOptionsScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled">
              {classroomOptions.map((option) => {
                const isChecked = classroomLabels.includes(option);
                return (
                  <Pressable
                    key={option}
                    onPress={() => handleToggleClassroom(option)}
                    style={({ pressed }) => [
                      styles.modalOptionRow,
                      isChecked && styles.modalOptionActive,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.modalOptionText}>ม.{option}</Text>
                    <View
                      style={[
                        styles.modalCheckbox,
                        isChecked && styles.modalCheckboxChecked,
                      ]}>
                      {isChecked ? (
                        <SymbolView
                          name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                          size={14}
                          tintColor={ExamColors.white}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalCustomSection}>
              <Text style={styles.modalCustomLabel}>{CUSTOM_CLASSROOM_SLOT.label}</Text>
              <View style={styles.modalCustomRow}>
                <TextInput
                  style={styles.modalCustomInput}
                  value={customClassroomInput}
                  onChangeText={(text) => {
                    setCustomClassroomInput(text);
                    if (customClassroomError) setCustomClassroomError(null);
                  }}
                  placeholder={CUSTOM_CLASSROOM_SLOT.placeholder}
                  placeholderTextColor={ExamColors.textSecondary}
                  returnKeyType="done"
                  onSubmitEditing={handleAddCustomClassroom}
                />
                <Pressable
                  onPress={handleAddCustomClassroom}
                  style={({ pressed }) => [
                    styles.modalCustomAddButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.modalCustomAddButtonText}>เพิ่ม</Text>
                </Pressable>
              </View>
              {customClassroomError ? (
                <Text style={styles.modalCustomError}>{customClassroomError}</Text>
              ) : null}
            </View>

            <Pressable
              onPress={() => setShowClassroomPicker(false)}
              style={({ pressed }) => [styles.modalDoneButton, pressed && styles.pressed]}>
              <Text style={styles.modalDoneButtonText}>
                ตกลง ({classroomLabels.length})
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Choice Format Picker Modal */}
      <Modal
        visible={showFormatPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFormatPicker(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowFormatPicker(false)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Text style={styles.modalTitle}>เลือกรูปแบบคำตอบ</Text>
            {CHOICE_FORMAT_OPTIONS.map((option) => (
              <Pressable
                key={option}
                onPress={() => handleFormatSelect(option)}
                style={({ pressed }) => [
                  styles.modalOption,
                  option === choiceFormat && styles.modalOptionActive,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.modalOptionText}>{option}</Text>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Exam Date Calendar Picker Modal */}
      <ExamDatePickerModal
        visible={showDatePicker}
        value={examDate}
        onSelect={setExamDate}
        onClose={() => setShowDatePicker(false)}
      />

      {/* Exam Time Range Picker Modal */}
      <ExamTimePickerModal
        visible={showTimePicker}
        value={examTime}
        onSelect={setExamTime}
        onClose={() => setShowTimePicker(false)}
      />
    </SafeAreaView>
  );
}
