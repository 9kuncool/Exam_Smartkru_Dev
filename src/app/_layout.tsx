import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ClassroomProvider } from '@/features/classroom/classroom-store';
import { ExamProvider } from '@/features/exam/exam-store';
import { StudentProvider } from '@/features/student/student-store';
import { ClassroomColors } from '@/styles/classroom/colors';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ClassroomProvider>
        <ExamProvider>
          <StudentProvider>
            <AnimatedSplashOverlay />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: ClassroomColors.background },
                animation: 'fade',
              }}
            />
          </StudentProvider>
        </ExamProvider>
      </ClassroomProvider>
    </ThemeProvider>
  );
}
