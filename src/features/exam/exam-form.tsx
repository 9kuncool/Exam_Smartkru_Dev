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
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  DEFAULT_SUBJECT_OPTIONS,
  getSubjectOptionsWithCustom,
} from '@/constants/subjects';
import {
  CUSTOM_CLASSROOM_SLOT,
  createClassroomOption,
  getClassroomOptionsWithCustom,
  parseCustomClassroom,
} from '@/constants/classrooms';
import { MaxContentWidth } from '@/constants/theme';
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

  const [customGradeInput, setCustomGradeInput] = useState('');
  const [customRoomInput, setCustomRoomInput] = useState('');
  const [customClassroomError, setCustomClassroomError] = useState<string | null>(null);

  const classroomOptions = useMemo(() => {
    const parsedInitial = (initialValues?.classroomLabels ?? [])
      .map((label) => parseCustomClassroom(label))
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .map((item) => ({ grade: item.grade, room: item.room }));
    const fromStore = classrooms.map((c) => ({ grade: c.grade, room: c.room }));
    return getClassroomOptionsWithCustom([
      ...parsedInitial,
      ...fromStore,
    ]).map((opt) => opt.label);
  }, [classrooms, initialValues?.classroomLabels]);

  const [teacherName, setTeacherName] = useState(initialValues?.teacherName ?? '');
  const [subjectCode, setSubjectCode] = useState(
    initialValues?.subjectCode ?? DEFAULT_SUBJECT_OPTIONS[0].code
  );
  const [subjectName, setSubjectName] = useState(
    initialValues?.subjectName ?? DEFAULT_SUBJECT_OPTIONS[0].name
  );
  const [showSubjectPicker, setShowSubjectPicker] = useState(false);
  const [subjectSearchQuery, setSubjectSearchQuery] = useState('');

  const subjectOptions = useMemo(
    () =>
      getSubjectOptionsWithCustom(
        initialValues?.subjectCode && initialValues?.subjectName
          ? [{ code: initialValues.subjectCode, name: initialValues.subjectName }]
          : []
      ),
    [initialValues?.subjectCode, initialValues?.subjectName]
  );

  const filteredSubjectOptions = useMemo(() => {
    const query = subjectSearchQuery.trim().toLowerCase();
    if (!query) return subjectOptions;
    return subjectOptions.filter(
      (opt) =>
        opt.code.toLowerCase().includes(query) ||
        opt.name.toLowerCase().includes(query) ||
        opt.displayName.toLowerCase().includes(query)
    );
  }, [subjectOptions, subjectSearchQuery]);

  const handleCloseSubjectPicker = () => {
    setSubjectSearchQuery('');
    setShowSubjectPicker(false);
  };

  const handleSelectSubject = (code: string, name: string) => {
    setSubjectCode(code);
    setSubjectName(name);
    handleCloseSubjectPicker();
  };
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

  const { width: windowWidth } = useWindowDimensions();
  const choices = useMemo(() => getChoicesForFormat(choiceFormat), [choiceFormat]);
  const totalScore = useMemo(() => getTotalScore(questions), [questions]);

  const answerLayout = useMemo(() => {
    const cardWidth = Math.min(windowWidth, MaxContentWidth) - 32;
    const horizontalPadding = cardWidth < 360 ? 10 : 12;
    const innerWidth = Math.max(cardWidth - horizontalPadding * 2 - 2, 240);

    const rowGap = cardWidth < 360 ? 4 : 6;
    const questionNumWidth = cardWidth < 360 ? 22 : 24;
    const scoreWidth = Math.min(60, Math.max(46, Math.round(innerWidth * 0.16)));
    const totalWidth = Math.min(72, Math.max(58, Math.round(innerWidth * 0.2)));
    const totalMarginLeft = cardWidth < 360 ? 6 : 8;

    const choiceCount = Math.max(choices.length, 1);
    const choiceGap = cardWidth < 360 ? 4 : 6;
    const availableForChoices =
      innerWidth -
      questionNumWidth -
      rowGap -
      scoreWidth -
      rowGap -
      totalWidth -
      totalMarginLeft;
    const maxBubble = Math.floor(
      (availableForChoices - choiceGap * (choiceCount - 1)) / choiceCount
    );
    const bubbleSize = Math.min(34, Math.max(22, maxBubble));
    const bubbleFontSize = bubbleSize <= 24 ? 11 : bubbleSize <= 28 ? 12 : 13;

    return {
      horizontalPadding,
      rowGap,
      questionNumWidth,
      scoreWidth,
      totalWidth,
      totalMarginLeft,
      choiceGap,
      bubbleSize,
      bubbleFontSize,
    };
  }, [choices.length, windowWidth]);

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
    setClassroomLabels((prev) =>
      prev.includes(customOption.label) ? prev : [...prev, customOption.label]
    );
    setCustomGradeInput('');
    setCustomRoomInput('');
    setShowClassroomPicker(false);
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
              <Pressable
                onPress={() => !isDuplicate && setShowSubjectPicker(true)}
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
                    {subjectCode || 'เลือกรหัส'}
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

            <View style={styles.colFlex15}>
              <Text style={styles.label}>ชื่อวิชา</Text>
              <Pressable
                onPress={() => !isDuplicate && setShowSubjectPicker(true)}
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
                    {subjectName || 'เลือกวิชา'}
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
                        <Pressable
                          onPress={(event) => {
                            event.stopPropagation();
                            handleToggleClassroom(label);
                          }}
                          hitSlop={6}
                          accessibilityLabel={`ลบห้อง ม.${label}`}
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
                            tintColor={ExamColors.textPrimary}
                          />
                        </Pressable>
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

          <Text style={styles.label}>กำหนดคำตอบ และคะแนนแต่ละข้อ</Text>
          <View
            style={[
              styles.answerCard,
              { paddingHorizontal: answerLayout.horizontalPadding },
            ]}>
            <View style={styles.answerHeaderRow}>
              <View style={styles.answerHeaderSpacer} />
              <Text
                style={[
                  styles.answerHeaderScore,
                  { width: answerLayout.scoreWidth },
                ]}>
                คะแนน
              </Text>
              <Text
                style={[
                  styles.answerHeaderTotal,
                  {
                    width: answerLayout.totalWidth,
                    marginLeft: answerLayout.totalMarginLeft,
                  },
                ]}>
                คะแนนรวม
              </Text>
            </View>

            <View style={styles.answerBodyRow}>
              <View style={styles.questionList}>
                {questions.map((question) => (
                  <View
                    key={question.number}
                    style={[styles.questionRow, { gap: answerLayout.rowGap }]}>
                    <Text
                      style={[
                        styles.questionNumber,
                        { width: answerLayout.questionNumWidth },
                      ]}>
                      {question.number}.
                    </Text>

                    <View
                      style={[styles.choicesWrap, { gap: answerLayout.choiceGap }]}>
                      {choices.map((choice) => {
                        const isSelected = question.correctChoice === choice;
                        return (
                          <Pressable
                            key={choice}
                            onPress={() => handleSelectChoice(question.number, choice)}
                            disabled={isDuplicate}
                            style={({ pressed }) => [
                              styles.choiceBubble,
                              {
                                width: answerLayout.bubbleSize,
                                height: answerLayout.bubbleSize,
                                borderRadius: answerLayout.bubbleSize / 2,
                              },
                              isSelected && styles.choiceBubbleActive,
                              pressed && !isDuplicate && styles.pressed,
                            ]}>
                            <Text
                              style={[
                                styles.choiceText,
                                { fontSize: answerLayout.bubbleFontSize },
                                isSelected && styles.choiceTextActive,
                              ]}>
                              {choice}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <TextInput
                      style={[
                        styles.scoreInput,
                        { width: answerLayout.scoreWidth },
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

              <View
                style={[
                  styles.totalBoxWrap,
                  {
                    width: answerLayout.totalWidth,
                    marginLeft: answerLayout.totalMarginLeft,
                  },
                ]}>
                <View style={styles.totalBox}>
                  <Text style={styles.totalBoxText}>{totalScore}</Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Subject Picker Modal */}
      <Modal
        visible={showSubjectPicker}
        transparent
        animationType="fade"
        onRequestClose={handleCloseSubjectPicker}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={handleCloseSubjectPicker}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Text style={styles.modalTitle}>เลือกวิชา</Text>
            <TextInput
              style={styles.modalSearchInput}
              value={subjectSearchQuery}
              onChangeText={setSubjectSearchQuery}
              placeholder="ค้นหารหัสวิชา หรือชื่อวิชา"
              placeholderTextColor="#9CA3AF"
              returnKeyType="search"
              autoCorrect={false}
            />
            <ScrollView
              style={styles.modalOptionsScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled">
              {filteredSubjectOptions.length === 0 ? (
                <Text style={styles.modalEmptyText}>ไม่พบรายวิชาที่ค้นหา</Text>
              ) : (
                filteredSubjectOptions.map((option) => {
                  const isSelected =
                    subjectCode.trim() === option.code &&
                    subjectName.trim() === option.name;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => handleSelectSubject(option.code, option.name)}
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
                            tintColor={ExamColors.white}
                          />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <Pressable
              onPress={handleCloseSubjectPicker}
              style={({ pressed }) => [styles.modalDoneButton, pressed && styles.pressed]}>
              <Text style={styles.modalDoneButtonText}>ปิด</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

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
