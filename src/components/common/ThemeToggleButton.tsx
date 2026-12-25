import React from 'react';
import { Moon, Sun } from 'lucide-react-native';
import InteractivePressable from './InteractivePressable';
import { colors, scale } from '../../theme';
import { useThemeMode } from '../../theme/ThemeMode';

export default function ThemeToggleButton() {
  const { isDark, toggle, palette } = useThemeMode();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  const Icon = isDark ? Sun : Moon;

  return (
    <InteractivePressable
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        width: scale(40),
        height: scale(40),
        borderRadius: scale(20),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: palette.background,
        borderWidth: 1,
        borderColor: palette.border,
        opacity: pressed ? 0.72 : 1,
      })}>
      <Icon size={scale(19)} color={isDark ? colors.secondary : colors.text} />
    </InteractivePressable>
  );
}
