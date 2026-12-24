import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useExams } from '@/features/exam/exam-store';
import { formatClassroomLabels } from '@/features/exam/types';
import { ExamColors } from '@/styles/exam/colors';
import { examMenuStyles as styles } from '@/styles/exam/menu.styles';

export default function ExamMenuScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getExamById } = useExams();

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้ดึงข้อมูลข้อสอบจาก examApi.fetchExamById(id)
  const exam = id ? getExamById(id) : undefined;

  if (!exam) {
    return (
      <SafeAreaView style={styles.notFoundSafeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>ไม่พบข้อมูลข้อสอบ</Text>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
            <Text style={styles.actionButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const menuItems = [
    {
      key: 'scan',
      label: 'ตรวจข้อสอบ',
      icon: { ios: 'viewfinder', android: 'document_scanner', web: 'document_scanner' } as const,
      onPress: () => router.push({ pathname: '/exam/scan', params: { examId: exam.id } }),
    },
    {
      key: 'detail',
      label: 'ดูข้อมูลข้อสอบ',
      icon: { ios: 'doc.text', android: 'description', web: 'description' } as const,
      onPress: () => router.push({ pathname: '/exam/[id]', params: { id: exam.id } }),
    },
    {
      key: 'scores',
      label: 'ดูคะแนนนักเรียน',
      icon: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' } as const,
      onPress: () => router.push({ pathname: '/exam/scores/[id]', params: { id: exam.id } }),
    },
  ];

  const classroomText = formatClassroomLabels(exam.classroomLabels, false);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.bodyBackground}>
        <View style={styles.header}>
          <View style={styles.headerInner}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
                size={20}
                tintColor={ExamColors.white}
              />
              <Text style={styles.backButtonText}>ย้อนกลับ</Text>
            </Pressable>

            <View style={styles.titleWrap}>
              <Text style={styles.title} numberOfLines={1}>
                {exam.subjectName}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                รหัสวิชา {exam.subjectCode} ห้อง {classroomText}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.contentWrap}
          showsVerticalScrollIndicator={false}>
          <View style={styles.menuCard}>
            {menuItems.map((item) => (
              <Pressable
                key={item.key}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}>
                <View style={styles.menuItemLeft}>
                  <View style={styles.menuIconWrap}>
                    <SymbolView
                      name={item.icon}
                      size={24}
                      tintColor={ExamColors.primary}
                    />
                  </View>
                  <Text style={styles.menuItemLabel}>{item.label}</Text>
                </View>

                <SymbolView
                  name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                  size={20}
                  tintColor={ExamColors.primary}
                />
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
