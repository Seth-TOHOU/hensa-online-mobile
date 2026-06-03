import {
  createContext,
  useContext,
  useState,
  useCallback,
  FC,
  ReactNode,
  useEffect,
  useMemo,
} from 'react';

import { useColorScheme } from 'react-native';

import {
  lightColors,
  darkColors,
  AppColors,
} from './colors';

interface ThemeContextType {
  isDark: boolean;
  colors: AppColors;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  colors: lightColors,
  toggleTheme: () => {},
});

export const ThemeProvider: FC<{ children: ReactNode }> = ({
  children,
}) => {

  const systemTheme = useColorScheme();

  const [isDark, setIsDark] = useState(
    systemTheme === 'dark'
  );

  /**
   * Synchronisation avec le thème système
   */
  useEffect(() => {
    setIsDark(systemTheme === 'dark');
  }, [systemTheme]);

  /**
   * Changement manuel du thème
   */
  const toggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  /**
   * Optimisation du contexte
   */
  const value = useMemo(() => ({
    isDark,
    colors: isDark
      ? darkColors
      : lightColors,
    toggleTheme,
  }), [isDark, toggleTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

export {
  lightColors as default,
} from '../theme/colors';