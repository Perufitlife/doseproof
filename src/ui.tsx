import React from 'react';
import {
  Text,
  View,
  Pressable,
  StyleSheet,
  ScrollView,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from './theme';

export function ScreenScroll({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[{ padding: spacing.md, paddingBottom: insets.bottom + 100 }, style]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Btn({
  title,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg =
    kind === 'primary' ? colors.accent : kind === 'danger' ? colors.bad : colors.surfaceAlt;
  const fg = kind === 'primary' ? '#0a1410' : kind === 'danger' ? '#1a0e0e' : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.btn,
        kind === 'ghost' && { backgroundColor: 'transparent' },
        kind !== 'ghost' && { backgroundColor: bg },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      <Text style={[styles.btnText, { color: kind === 'ghost' ? colors.accent : fg }]}>{title}</Text>
    </Pressable>
  );
}

export function H1({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.h1, style]}>{children}</Text>;
}
export function Muted({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Pill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.pill, { backgroundColor: active ? colors.accent : colors.surfaceAlt }]}
    >
      <Text style={{ color: active ? '#0a1410' : colors.textDim, fontWeight: '700', fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  btn: {
    borderRadius: radius.pill,
    paddingVertical: 15,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 16, fontWeight: '800' },
  h1: { color: colors.text, fontSize: 26, fontWeight: '800', marginBottom: 4 },
  muted: { color: colors.textDim, fontSize: 14, lineHeight: 20 },
  pill: { borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 14 },
});
