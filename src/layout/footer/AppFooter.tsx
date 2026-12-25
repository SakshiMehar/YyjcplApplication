import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, sizes, spacing } from '../../theme';
import { useThemeMode } from '../../theme/ThemeMode';

type Props = { children: React.ReactNode };

/** Sticky bottom area – action buttons (Apply, Save, Post Job, ...). */
export default function AppFooter({ children }: Props) {
  const { palette } = useThemeMode();
  return <View style={[styles.container, { backgroundColor: palette.background, borderTopColor: palette.border }]}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    minHeight: sizes.footerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
