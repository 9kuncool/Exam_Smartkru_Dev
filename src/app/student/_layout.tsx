import { Stack } from 'expo-router';

import { StudentColors } from '@/styles/student/colors';

export default function StudentLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: StudentColors.background },
        animation: 'slide_from_right',
      }}
    />
  );
}
