import { FC } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '../constants/colors';

interface Props {
  nom: string;
  prenom: string;
  size?: number;
  fontSize?: number;
  backgroundColor?: string;
}

const AvatarPlaceholder: FC<Props> = ({
  nom,
  prenom,
  size = 42,
  fontSize = 15,
  backgroundColor = colors.primary,
}) => {
  const initials = `${prenom[0]}${nom[0]}`.toUpperCase();

  return (
    <View style={[
      styles.container,
      { width: size, height: size, borderRadius: size / 2, backgroundColor },
    ]}>
      <Text style={[styles.text, { fontSize }]}>{initials}</Text>
    </View>
  );
};

export default AvatarPlaceholder;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#fff',
    fontWeight: '700',
  },
});