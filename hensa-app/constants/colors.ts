const colors = {
  primary:   '#1A73E8',
  secondary: '#F5F5F5',
  background:'#FFFFFF',
  text:      '#1C1C1E',
  textLight: '#8E8E93',
  border:    '#E0E0E0',
  success:   '#34C759',
  danger:    '#FF3B30',
  warning:   '#FF9500',
  card:      '#FFFFFF',
} as const;

export type AppColors = typeof colors;
export default colors;