import { NavigationContainer } from '@react-navigation/native';
import useAuthStore from '../store/authStore';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import ChangePasswordScreen from '../app/(auth)/ChangePasswordScreen';

export default function AppNavigator() {
  const isAuthenticated  = useAuthStore((s) => s.isAuthenticated);
  const user             = useAuthStore((s) => s.user);

  // Détermine quelle vue afficher selon l'état de session
  const renderNavigator = () => {
    if (!isAuthenticated) {
      return <AuthNavigator />;
    }
    // Connecté mais première connexion → forcer le changement de mot de passe
    if (user?.premiere_connexion) {
      return <ChangePasswordScreen />;
    }
    return <MainNavigator />;
  };

  return (
    <NavigationContainer>
      {renderNavigator()}
    </NavigationContainer>
  );
}