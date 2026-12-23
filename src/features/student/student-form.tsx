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

import { StudentColors } from '@/styles/student/colors';
import { studentFormStyles as styles } from '@/styles/student/form.styles';
import type { StudentInput } from './types';

interface StudentFormProps {
  mode: 'create' | 'edit';
  initialValues?: StudentInput;
  isSubmitting?: boolean;
  onSubmit: (values: StudentInput) => void;
}

export function StudentForm({
  mode,
  initialValues,
  isSubmitting = false,
  onSubmit,
}: StudentFormProps) {
  const [firstName, setFirstName] = useState(initialValues?.firstName ?? '');
  const [lastName, setLastName] = useState(initialValues?.lastName ?? '');
  const [studentCode, setStudentCode] = useState(initialValues?.studentCode ?? '');

  const handleSubmit = () => {
    if (!firstName.trim()) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกชื่อนักเรียน');
      return;
    }
    if (!lastName.trim()) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกนามสกุลนักเรียน');
      return;
    }
    if (!studentCode.trim()) {
      Alert.alert('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกรหัสนักเรียน');
      return;
    }

    // TODO(API): เชื่อมต่อ validation รหัสนักเรียนซ้ำกับ backend ได้ที่จุดนี้
    onSubmit({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      studentCode: studentCode.trim(),
      grade: initialValues?.grade,
      room: initialValues?.room,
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
                tintColor={StudentColors.textPrimary}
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
                  <Text style={styles.primaryButtonText}>สร้างนักเรียน</Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.twoColumnRow}>
            <View style={styles.halfColumn}>
              <Text style={styles.label}>ชื่อ</Text>
              <View style={styles.inputFrame}>
                <TextInput
                  style={styles.textInput}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="โพก้า"
                  placeholderTextColor={StudentColors.textSecondary}
                  returnKeyType="next"
                />
              </View>
            </View>

            <View style={styles.halfColumn}>
              <Text style={styles.label}>นามสกุล</Text>
              <View style={styles.inputFrame}>
                <TextInput
                  style={styles.textInput}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="ซัง"
                  placeholderTextColor={StudentColors.textSecondary}
                  returnKeyType="next"
                />
              </View>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>รหัสนักเรียน</Text>
            <View style={styles.codeInputWrap}>
              <View style={styles.inputFrame}>
                <TextInput
                  style={styles.textInput}
                  value={studentCode}
                  onChangeText={setStudentCode}
                  placeholder="20202448"
                  placeholderTextColor={StudentColors.textSecondary}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
