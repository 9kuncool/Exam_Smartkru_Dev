import { StyleSheet } from 'react-native';

import { ClassroomColors } from '@/styles/classroom/colors';

export const studentPlaceholderStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  card: {
    width: '100%',
    backgroundColor: ClassroomColors.surface,
    borderRadius: 18,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: ClassroomColors.white,
  },
  subtitle: {
    fontSize: 14,
    color: ClassroomColors.white,
    opacity: 0.9,
    textAlign: 'center',
  },
});
