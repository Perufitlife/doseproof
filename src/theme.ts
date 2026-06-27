// DoseProof — design tokens. Calm, trustworthy, clear. Deep slate base, teal accent.
export const colors = {
  bg: '#0f1419',
  surface: '#171d26',
  surfaceAlt: '#1f2733',
  border: '#2a333f',
  text: '#e9edf2',
  textDim: '#9aa6b4',
  textFaint: '#697482',
  accent: '#3ecf9a', // teal-green = "verified / good"
  accentDim: '#2a9e76',
  good: '#3ecf9a',
  warn: '#f0b75e',
  bad: '#f08a8a',
  white: '#ffffff',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 8, md: 14, lg: 22, pill: 999 };

// Dose status visual meta.
export type DoseStatus = 'pending' | 'taken' | 'missed' | 'skipped';
export const STATUS_META: Record<DoseStatus, { label: string; emoji: string; color: string }> = {
  pending: { label: 'Due', emoji: '⏰', color: colors.textDim },
  taken: { label: 'Taken', emoji: '✅', color: colors.good },
  missed: { label: 'Missed', emoji: '⚠️', color: colors.bad },
  skipped: { label: 'Skipped', emoji: '⏭️', color: colors.textFaint },
};

// Med tile accent colors (user picks one when adding a med).
export const MED_COLORS = ['#3ecf9a', '#8b93ff', '#f0b75e', '#f08a8a', '#5fb0d0', '#c98bff', '#d0a05f'];
