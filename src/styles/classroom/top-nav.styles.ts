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
    backgroundColor: ClassroomColors.surface,
    borderRadius: 12,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  buttonActive: {
    backgroundColor: ClassroomColors.surfaceActive,
  },
  buttonPressed: {
    opacity: 0.82,
  },
  buttonText: {
    color: ClassroomColors.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
