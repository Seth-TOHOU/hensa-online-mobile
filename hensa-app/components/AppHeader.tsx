import { FC } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeContext';

interface Props {
  title:       string;
  showBack?:   boolean;
  rightElement?: React.ReactNode;
  unreadCount?: number;
}

type NavProp = NativeStackNavigationProp<MainStackParamList>;

const AppHeader: FC<Props> = ({
  title, showBack = false,
  rightElement, unreadCount = 0,
}) => {
  const { colors } = useTheme();
  const navigation = useNavigation<NavProp>();

  return (
    <View style={[styles.container, {
      backgroundColor: colors.background,
      borderBottomColor: colors.border,
    }]}>
      {/* Gauche */}
      <View style={styles.left}>
        {showBack ? (
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: colors.secondary }]}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
        ) : (
          <Text style={[styles.title, { color: colors.primary }]}>{title}</Text>
        )}
      </View>

      {/* Centre (si showBack) */}
      {showBack && (
        <Text style={[styles.centerTitle, { color: colors.text }]} numberOfLines={1}>
          {title}
        </Text>
      )}

      {/* Droite */}
      <View style={styles.right}>
        {rightElement}
        <TouchableOpacity
          style={styles.notifBtn}
          onPress={() => navigation.navigate('Notifications' as any)}
        >
          <Ionicons name="notifications-outline" size={24} color={colors.text} />
          {unreadCount > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.danger }]}>
              <Text style={styles.badgeText}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default AppHeader;

const styles = StyleSheet.create({
  container: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'space-between',
    paddingTop:      Platform.OS === 'ios' ? 52 : 40,
    paddingBottom:   12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  left:        { flex: 1, alignItems: 'flex-start' },
  centerTitle: { flex: 2, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  right:       { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  title:       { fontSize: 24, fontWeight: '800', letterSpacing: 1 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  notifBtn:  { position: 'relative', padding: 4 },
  badge: {
    position: 'absolute', top: 2, right: 2,
    minWidth: 16, height: 16, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 10, color: '#fff', fontWeight: '700' },
});