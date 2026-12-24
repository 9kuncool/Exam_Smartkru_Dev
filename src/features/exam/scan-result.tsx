import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { examScanStyles as styles } from '@/styles/exam/scan.styles';
import type { SheetReading } from './scan-api';
import { getScore } from './scan-order';
import { getChoicesForFormat, getTotalScore, type Exam } from './types';

interface ScanResultProps {
  exam: Exam;
  reading: SheetReading;
  /** ชื่อหรือลำดับของนักเรียนเจ้าของกระดาษ */
  title: string;
  onScanAgain: () => void;
  onSave: (reading: SheetReading) => void;
}

/** ผลการอ่าน ครูแตะตัวเลือกเพื่อแก้คำตอบที่อ่านผิดได้ */
export function ScanResult({ exam, reading, title, onScanAgain, onSave }: ScanResultProps) {
  const [answers, setAnswers] = useState(reading.answers);
  const choices = getChoicesForFormat(exam.choiceFormat);
  const keys = new Map(exam.questions.map((question) => [question.number, question]));

  const toCheck = answers.filter((answer) => answer === '').length;

  const setAnswer = (index: number, choice: string) =>
    setAnswers((current) =>
      current.map((answer, i) => (i === index ? (answer === choice ? '' : choice) : answer))
    );

  const describeProblem = (number: number) => {
    if (reading.multiple[number]) return `พบหลายคำตอบ: ${reading.multiple[number].join(' ')}`;
    if (reading.cancelled[number]) return `ไม่ชัดเจน: ${reading.cancelled[number].join(' ')}`;
    return 'ไม่พบคำตอบ';
  };

  return (
    <SafeAreaView style={styles.resultScreen} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.resultHeader}>
        <Text style={styles.resultHint}>{title}</Text>
        <Text style={styles.resultScore}>
          คะแนน {getScore(exam, answers)}/{getTotalScore(exam.questions)}
        </Text>
        <Text style={styles.resultHint}>
          {toCheck > 0 ? `มี ${toCheck} ข้อที่ต้องตรวจสอบ` : 'อ่านได้ครบทุกข้อ'} • แตะตัวเลือกเพื่อแก้ไข
        </Text>
        {reading.sheetQuestions < exam.questionCount && (
          <Text style={styles.resultWarning}>
            กระดาษนี้มี {reading.sheetQuestions} ข้อ แต่ข้อสอบมี {exam.questionCount} ข้อ
          </Text>
        )}
      </View>

      <FlatList
        data={answers}
        keyExtractor={(_, index) => String(index)}
        contentContainerStyle={styles.resultList}
        renderItem={({ item: answer, index }) => {
          const number = index + 1;
          const correctChoice = keys.get(number)?.correctChoice;
          return (
            <View style={[styles.resultRow, answer === '' && styles.resultRowCheck]}>
              <Text style={styles.resultNumber}>{number}</Text>
              <View style={styles.resultAnswer}>
                <View style={styles.resultChoices}>
                  {choices.map((choice) => (
                    <Pressable
                      key={choice}
                      onPress={() => setAnswer(index, choice)}
                      accessibilityRole="button"
                      accessibilityLabel={`ข้อ ${number} ${choice}`}
                      accessibilityState={{ selected: answer === choice }}
                      style={[styles.resultChoice, answer === choice && styles.resultChoiceActive]}>
                      <Text
                        style={[
                          styles.resultChoiceText,
                          answer === choice && styles.resultChoiceTextActive,
                        ]}>
                        {choice}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {answer === '' && <Text style={styles.resultProblem}>{describeProblem(number)}</Text>}
              </View>
              {answer !== '' && correctChoice !== undefined && (
                <Text style={answer === correctChoice ? styles.resultRight : styles.resultWrong}>
                  {answer === correctChoice ? 'ถูก' : `ผิด (${correctChoice})`}
                </Text>
              )}
            </View>
          );
        }}
      />

      <View style={styles.resultButtons}>
        <Pressable
          onPress={onScanAgain}
          style={({ pressed }) => [styles.scanAgainButton, pressed && styles.pressed]}>
          <Text style={styles.scanAgainText}>ถ่ายใหม่</Text>
        </Pressable>
        <Pressable
          onPress={() => onSave({ ...reading, answers })}
          style={({ pressed }) => [styles.finishButton, pressed && styles.pressed]}>
          <Text style={styles.doneButtonText}>บันทึก</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
