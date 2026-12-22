import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClassroomListView } from '@/features/classroom/classroom-list-view';
import { ClassroomTopNav, type ClassroomNavTab } from '@/features/classroom/top-nav';
import { ExamListView } from '@/features/exam/exam-list-view';
import { StudentPlaceholderView } from '@/features/student/student-placeholder-view';
import { mainShellStyles as styles } from '@/styles/main/shell.styles';

function parseInitialTab(tab?: string): ClassroomNavTab {
  if (tab === 'classroom' || tab === 'student' || tab === 'exam') {
    return tab;
  }
  return 'exam';
}

export default function MainShellScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<ClassroomNavTab>(() => parseInitialTab(tab));

  useEffect(() => {
    if (tab === 'exam' || tab === 'classroom' || tab === 'student') {
      setActiveTab(tab);
    }
  }, [tab]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* แถบปุ่ม 3 ปุ่มแยกออกจากหน้าจอเนื้อหา วางทับด้านบนตลอดเวลาเพื่อไม่ให้กระพริบ */}
        <View style={styles.navOverlay}>
          <ClassroomTopNav activeTab={activeTab} onSelectTab={setActiveTab} />
        </View>

        <View style={styles.contentArea}>
          <View style={[styles.panel, activeTab !== 'exam' && styles.panelHidden]}>
            <ExamListView />
          </View>

          <View style={[styles.panel, activeTab !== 'classroom' && styles.panelHidden]}>
            <ClassroomListView />
          </View>

          <View style={[styles.panel, activeTab !== 'student' && styles.panelHidden]}>
            <StudentPlaceholderView />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
