import { StatusBar } from 'expo-status-bar';

import { ThemeProvider, useTheme }
from '../theme/ThemeContext';

import { NavigationIndependentTree }
from '@react-navigation/native';

import AppNavigator
from '../navigation/AppNavigator';

function LayoutContent() {

  const { isDark, colors } = useTheme();

  return (
    <NavigationIndependentTree>

      <StatusBar
        style={isDark ? 'light' : 'dark'}
        backgroundColor={colors.background}
        translucent={false}
      />

      <AppNavigator />

    </NavigationIndependentTree>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LayoutContent />
    </ThemeProvider>
  );
}