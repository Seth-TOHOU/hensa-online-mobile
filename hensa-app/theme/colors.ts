    export const lightColors = {
  primary:    '#1A73E8',
  secondary:  '#F5F5F5',
  background: '#FFFFFF',
  card:       '#FFFFFF',
  feed:       '#F0F2F5',
  text:       '#1C1C1E',
  textLight:  '#8E8E93',
  border:     '#E0E0E0',
  success:    '#34C759',
  danger:     '#FF3B30',
  warning:    '#FF9500',
  inputBg:    '#F5F5F5',
} as const;

export const darkColors: typeof lightColors = {
  primary:    '#4A9EFF',
  secondary:  '#1C1C1E',
  background: '#121212',
  card:       '#1E1E1E',
  feed:       '#0A0A0A',
  text:       '#F2F2F7',
  textLight:  '#8E8E93',
  border:     '#2C2C2E',
  success:    '#34C759',
  danger:     '#FF453A',
  warning:    '#FF9F0A',
  inputBg:    '#2C2C2E',
} as const;

export type AppColors = typeof darkColors;
