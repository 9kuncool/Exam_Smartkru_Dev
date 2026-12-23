import { Stack } from 'expo-router';

import { ClassroomColors } from '@/styles/classroom/colors';

export default function ClassroomLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: ClassroomColors.background },
        animation: 'slide_from_right',
      }}
    />
  );
}
