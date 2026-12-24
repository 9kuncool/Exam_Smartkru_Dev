import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { examScanStyles as styles } from '@/styles/exam/scan.styles';

/** กรอบสีเขียวรอบตารางที่ตัวอ่านพบ corners มีค่า 0 ถึง 1 เทียบกับขนาดภาพจากกล้อง */
export function SheetOutline({ corners }: { corners?: [number, number][] }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const points = corners?.map(([x, y]) => [x * size.width, y * size.height]) ?? [];

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}>
      {points.map(([x, y], i) => {
        const [nextX, nextY] = points[(i + 1) % points.length];
        const length = Math.hypot(nextX - x, nextY - y);
        return (
          <View
            key={i}
            style={[
              styles.outlineSide,
              {
                width: length,
                left: (x + nextX - length) / 2,
                top: (y + nextY - styles.outlineSide.height) / 2,
                transform: [{ rotate: `${Math.atan2(nextY - y, nextX - x)}rad` }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}
