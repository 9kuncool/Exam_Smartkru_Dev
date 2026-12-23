import { StyleSheet } from 'react-native';

import { ClassroomColors } from './colors';

export const classroomTopNavStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  button: {
    flex: 1,
    backgroundColor: ClassroomColors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ClassroomColors.border,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  buttonActive: {
    backgroundColor: ClassroomColors.primary,
    borderColor: ClassroomColors.primary,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: ClassroomColors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  buttonTextActive: {
    color: ClassroomColors.white,
  },
});
