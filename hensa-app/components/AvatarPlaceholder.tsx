import { FC, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import colors from '../constants/colors';
import useAuthStore from '../store/authStore';
import { MainStackParamList } from '../types/navigation';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '') ?? 'http://192.168.100.11:5000';

type Nav = NativeStackNavigationProp<MainStackParamList>;

interface Props {
  nom:              string;
  prenom:           string;
  userId?:          number;        // ← pour la redirection
  photoProfil?:     string | null;
  size?:            number;
  fontSize?:        number;
  backgroundColor?: string;
  navigable?:       boolean;       // ← false pour désactiver la navigation (ex: page profil elle-même)
}

const AvatarPlaceholder: FC<Props> = ({
  nom,
  prenom,
  userId,
  photoProfil,
  size            = 42,
  fontSize        = 15,
  backgroundColor = colors.primary,
  navigable       = true,
}) => {
  const [imageError, setImageError] = useState(false);
  const navigation  = useNavigation<Nav>();
  const currentUser = useAuthStore((s) => s.user);

  const initials  = `${prenom?.[0] ?? ''}${nom?.[0] ?? ''}`.toUpperCase();
  const imageUri  = photoProfil && !imageError
    ? `${API_BASE_URL}${photoProfil}`
    : null;

  const containerStyle = {
    width:        size,
    height:       size,
    borderRadius: size / 2,
    backgroundColor,
  };

  const handlePress = () => {
    if (!navigable || !userId) return;

    if (currentUser?.id === userId) {
      // Même utilisateur → onglet Profil
      navigation.navigate('Tabs', { screen: 'Profile' } as any);
    } else {
      // Autre utilisateur → page publique
      navigation.navigate('UserProfile', { userId });
    }
  };

  const content = imageUri ? (
    <Image
      source={{ uri: imageUri }}
      style={[styles.image, containerStyle]}
      onError={() => setImageError(true)}
    />
  ) : (
    <View style={[styles.container, containerStyle]}>
      <Text style={[styles.text, { fontSize }]}>{initials}</Text>
    </View>
  );

  if (!navigable || !userId) return content;

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.8}>
      {content}
    </TouchableOpacity>
  );
};

export default AvatarPlaceholder;

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  image:     { resizeMode: 'cover' },
  text:      { color: '#fff', fontWeight: '700' },
});