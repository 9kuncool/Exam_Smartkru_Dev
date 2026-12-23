import { SymbolView } from 'expo-symbols';
import { Text, View } from 'react-native';

import { ClassroomColors } from '@/styles/classroom/colors';
import { studentPlaceholderStyles as styles } from '@/styles/student/placeholder.styles';

export function StudentPlaceholderView() {
  // TODO(API): เชื่อมต่อหน้ารายการนักเรียนเมื่อมีต้นแบบ Screen_Student
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <SymbolView
          name={{ ios: 'person.2', android: 'groups', web: 'groups' }}
          size={36}
          tintColor={ClassroomColors.white}
        />
        <Text style={styles.title}>หน้านักเรียน</Text>
        <Text style={styles.subtitle}>
          เตรียมพื้นที่ไว้สำหรับข้อมูลนักเรียนและ API ในอนาคต
        </Text>
      </View>
    </View>
  );
}
