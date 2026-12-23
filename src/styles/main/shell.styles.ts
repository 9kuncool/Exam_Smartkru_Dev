import { Platform, StyleSheet } from 'react-native';

import { MaxContentWidth } from '@/constants/theme';
import { ClassroomColors } from '@/styles/classroom/colors';

export const mainShellStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ClassroomColors.background,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.select({ ios: 12, android: 16, web: 24 }),
    paddingBottom: 16,
  },
  navOverlay: {
    zIndex: 10,
    backgroundColor: ClassroomColors.background,
  },
  contentArea: {
    flex: 1,
    position: 'relative',
  },
  panel: {
    flex: 1,
  },
  panelHidden: {
    display: 'none',
  },
});
