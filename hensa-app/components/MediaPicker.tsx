import { FC } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { MediaFile } from '../types';
import colors from '../constants/colors';

interface Props {
  onMediaSelected: (file: MediaFile) => void;
  allowDocs?: boolean;  // false pour le feed, true pour la messagerie
  onClose: () => void;
}

const MediaPicker: FC<Props> = ({ onMediaSelected, allowDocs = false, onClose }) => {

  // ── Caméra ────────────────────────────────────────────
  const handleCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Autorisez l\'accès à la caméra dans les paramètres.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      onMediaSelected({
        uri:  asset.uri,
        name: `photo_${Date.now()}.jpg`,
        type: 'image/jpeg',
        size: asset.fileSize,
      });
      onClose();
    }
  };

  // ── Galerie ───────────────────────────────────────────
  const handleGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Autorisez l\'accès à la galerie dans les paramètres.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const name  = asset.uri.split('/').pop() ?? `image_${Date.now()}.jpg`;
      onMediaSelected({
        uri:  asset.uri,
        name,
        type: asset.mimeType ?? 'image/jpeg',
        size: asset.fileSize,
      });
      onClose();
    }
  };

  // ── Document ──────────────────────────────────────────
  const handleDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'application/msword',
             'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      onMediaSelected({
        uri:  asset.uri,
        name: asset.name,
        type: asset.mimeType ?? 'application/octet-stream',
        size: asset.size,
      });
      onClose();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.handle} />
      <Text style={styles.title}>Ajouter un fichier</Text>

      <View style={styles.options}>
        {/* Caméra */}
        <TouchableOpacity style={styles.option} onPress={handleCamera}>
          <View style={[styles.optionIcon, { backgroundColor: '#7C3AED15' }]}>
            <Ionicons name="camera-outline" size={28} color="#7C3AED" />
          </View>
          <Text style={styles.optionLabel}>Caméra</Text>
        </TouchableOpacity>

        {/* Galerie */}
        <TouchableOpacity style={styles.option} onPress={handleGallery}>
          <View style={[styles.optionIcon, { backgroundColor: `${colors.primary}15` }]}>
            <Ionicons name="images-outline" size={28} color={colors.primary} />
          </View>
          <Text style={styles.optionLabel}>Galerie</Text>
        </TouchableOpacity>

        {/* Document — seulement si allowDocs */}
        {allowDocs && (
          <TouchableOpacity style={styles.option} onPress={handleDocument}>
            <View style={[styles.optionIcon, { backgroundColor: '#DC262615' }]}>
              <Ionicons name="document-text-outline" size={28} color="#DC2626" />
            </View>
            <Text style={styles.optionLabel}>Document</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Annuler */}
      <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
        <Text style={styles.cancelText}>Annuler</Text>
      </TouchableOpacity>
    </View>
  );
};

export default MediaPicker;

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 24,
    textAlign: 'center',
  },
  options: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 32,
    marginBottom: 24,
  },
  option: {
    alignItems: 'center',
    gap: 10,
  },
  optionIcon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.secondary,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textLight,
  },
});