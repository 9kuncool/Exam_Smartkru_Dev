import { router } from 'expo-router';
import { Alert, Pressable, Text, View } from 'react-native';

import { classroomTopNavStyles as styles } from '@/styles/classroom/top-nav.styles';

export type ClassroomNavTab = 'exam' | 'classroom' | 'student';

interface NavItem {
  key: ClassroomNavTab;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'exam', label: 'ข้อสอบ' },
  { key: 'classroom', label: 'ห้องเรียน' },
  { key: 'student', label: 'นักเรียน' },
];

interface ClassroomTopNavProps {
  activeTab: ClassroomNavTab;
  onSelectTab?: (tab: ClassroomNavTab) => void;
}

export function ClassroomTopNav({ activeTab, onSelectTab }: ClassroomTopNavProps) {
  const handlePress = (item: NavItem) => {
    if (onSelectTab) {
      onSelectTab(item.key);
      return;
    }

    if (item.key === activeTab) return;

    if (item.key === 'exam' || item.key === 'classroom' || item.key === 'student') {
      router.replace({ pathname: '/', params: { tab: item.key } });
      return;
    }

    // TODO(API): เชื่อมต่อเส้นทาง /student เมื่อสร้างหน้านักเรียนเสร็จ
    Alert.alert(item.label, `หน้า${item.label}ยังไม่ได้เชื่อมต่อ`);
  };

  return (
    <View style={styles.container}>
      {NAV_ITEMS.map((item) => {
        const isActive = item.key === activeTab;
        return (
          <Pressable
            key={item.key}
            onPress={() => handlePress(item)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [
              styles.button,
              isActive && styles.buttonActive,
              pressed && styles.buttonPressed,
            ]}>
            <Text style={[styles.buttonText, isActive && styles.buttonTextActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
