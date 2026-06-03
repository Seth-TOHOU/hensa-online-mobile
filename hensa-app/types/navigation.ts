import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Feed:          undefined;
  Messages:      undefined;
  Stats:         undefined;
  Profile:       undefined;
};

// Stack principal qui englobe les tabs + écrans de détail
export type MainStackParamList = {
  Tabs:          undefined;
  Chat: {
    conversationId:  number;
    participantName: string;
    participantId:   number;
    participantPhoto?: string | null;
  };
  ImageViewer:   { uri: string };
  // Stats sub-screens
  StatsHome:     undefined;
  Notes:         undefined;
  EmploiDuTemps: undefined;
  Releves:       undefined;
  Performance:   undefined;
  Notifications: undefined;
  Annonces:       undefined;
  AnnonceDetail:  { id: number };
  UserProfile:   { userId: number };
};

export type LoginScreenNavigationProp    = NativeStackNavigationProp<AuthStackParamList, 'Login'>;
export type FeedScreenNavigationProp     = BottomTabNavigationProp<MainTabParamList, 'Feed'>;
export type MessagesScreenNavigationProp = NativeStackNavigationProp<MainStackParamList>;
export type ChatScreenNavigationProp     = NativeStackNavigationProp<MainStackParamList, 'Chat'>;