import { useEffect }                     from 'react';
import { createNativeStackNavigator }   from '@react-navigation/native-stack';
import { createBottomTabNavigator }     from '@react-navigation/bottom-tabs';
import { Ionicons }                     from '@expo/vector-icons';
import { MainTabParamList, MainStackParamList } from '../types/navigation';
import { useTheme }                     from '../theme/ThemeContext';
import useAuthStore                     from '../store/authStore';
import { connectSocket, disconnectSocket } from '../services/socketService';
import { setupLocalNotifications } from '../hooks/Uselocalnotification';

import FeedScreen          from '../app/(main)/FeedScreen';
import NotificationsScreen from '../app/(main)/NotificationsScreen';
import MessagesScreen      from '../app/(main)/MessagesScreen';
import ProfileScreen       from '../app/(main)/ProfileScreen';
import StatsScreen         from '../app/(main)/stats/StatsScreen';
import ChatScreen          from '../app/(main)/ChatScreen';
import ImageViewerScreen   from '../app/(main)/ImageViewerScreen';
import NotesScreen         from '../app/(main)/stats/NotesScreen';
import EmploiDuTempsScreen from '../app/(main)/stats/EmploiDuTempsScreen';
import RelevesScreen       from '../app/(main)/stats/RelevesScreen';
import PerformanceScreen   from '../app/(main)/stats/PerformanceScreen';
import AnnoncesScreen      from '../app/(main)/AnnoncesScreen';
import AnnonceDetailScreen from '../app/(main)/AnnonceDetailScreen';
import UserProfileScreen from '../app/(main)/UserProfileScreen';

const Tab   = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<MainStackParamList>();

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof MainTabParamList, [IoniconsName, IoniconsName]> = {
  Feed:     ['home',        'home-outline'       ],
  Messages: ['chatbubbles', 'chatbubbles-outline'],
  Stats:    ['bar-chart',   'bar-chart-outline'  ],
  Profile:  ['person',      'person-outline'     ],
};

function TabNavigator() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor:   colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor:  colors.border,
          paddingBottom: 5,
        },
        tabBarIcon: ({ color, size, focused }) => {
          const [active, inactive] = TAB_ICONS[route.name];
          return <Ionicons name={focused ? active : inactive} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Feed"     component={FeedScreen}     options={{ tabBarLabel: 'Accueil'  }} />
      <Tab.Screen name="Messages" component={MessagesScreen} options={{ tabBarLabel: 'Messages' }} />
      <Tab.Screen name='Stats'    component={StatsScreen}    options={{ tabBarLabel: 'Dashboard'    }} />
      <Tab.Screen name="Profile"  component={ProfileScreen}  options={{ tabBarLabel: 'Profil'   }} />
    </Tab.Navigator>
  );
}

export default function MainNavigator() {
  const user = useAuthStore((s) => s.user);

  /**
   * Connexion socket au niveau MainNavigator :
   * - Monté une seule fois après authentification
   * - Tous les screens enfants héritent d'un socket déjà connecté
   * - Plus besoin d'appeler connectSocket() dans FeedScreen ou ailleurs
   *
   * À retirer de FeedScreen : l'appel à connectSocket() dans son useEffect
   */
  useEffect(() => {
    if (!user) return;
    connectSocket(user.role, user.id);

    return () => {
      disconnectSocket();
    };
  }, [user?.id]); // ré-exécuter seulement si l'utilisateur change (rare)

  useEffect(() => {
    setupLocalNotifications();
  }, []);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs"          component={TabNavigator}        />
      <Stack.Screen name="Chat"          component={ChatScreen}          options={{ animation: 'slide_from_right'       }} />
      <Stack.Screen name="ImageViewer"   component={ImageViewerScreen}   options={{ animation: 'fade', presentation: 'fullScreenModal' }} />
      <Stack.Screen name="Notes"         component={NotesScreen}         options={{ animation: 'slide_from_right'       }} />
      <Stack.Screen name="EmploiDuTemps" component={EmploiDuTempsScreen} options={{ animation: 'slide_from_right'       }} />
      <Stack.Screen name="Releves"       component={RelevesScreen}       options={{ animation: 'slide_from_right'       }} />
      <Stack.Screen name="Performance"   component={PerformanceScreen}   options={{ animation: 'slide_from_right'       }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ animation: 'slide_from_right'       }} />
      <Stack.Screen name="Annonces"      component={AnnoncesScreen}      options={{ animation: 'slide_from_right'       }} />
      <Stack.Screen name="AnnonceDetail" component={AnnonceDetailScreen} options={{ animation: 'slide_from_right'       }} />
      <Stack.Screen name="UserProfile"   component={UserProfileScreen}   options={{ animation: 'slide_from_right'       }} />
    </Stack.Navigator>
  );
}