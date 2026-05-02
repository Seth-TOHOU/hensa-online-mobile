import { FC } from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../types/navigation';

type Route = RouteProp<MainStackParamList, 'ImageViewer'>;

const { width, height } = Dimensions.get('window');

const ImageViewerScreen: FC = () => {
  const navigation = useNavigation();
  const route      = useRoute<Route>();
  const { uri }    = route.params;

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* Bouton fermer */}
      <TouchableOpacity
        style={styles.closeBtn}
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="close" size={26} color="#fff" />
      </TouchableOpacity>

      {/* Image */}
      <Image
        source={{ uri }}
        style={styles.image}
        resizeMode="contain"
      />
    </View>
  );
};

export default ImageViewerScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    padding: 8,
  },
  image: {
    width,
    height,
  },
});