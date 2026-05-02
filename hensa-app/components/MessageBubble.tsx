import { FC, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Message } from '../types';
import { formatFileSize, getFileIcon } from '../utils/fileUtils';
import LinkedText from './LinkedText';
import colors from '../constants/colors';

interface Props {
  message: Message;
  isMine: boolean;
  onImagePress: (uri: string) => void;
  onDocPress: (uri: string, name: string) => void;
}

const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

const MessageBubble: FC<Props> = ({
  message,
  isMine,
  onImagePress,
  onDocPress,
}) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const hasMedia   = !!message.media;
  const isImage    = hasMedia && message.media!.type.includes('image');
  const isDoc      = hasMedia && !isImage;
  const hasText    = !!message.contenu.trim();

  const handleLongPress = () => {
    Alert.alert('Message', undefined, [
      {
        text: 'Copier',
        onPress: async () => {
          await Clipboard.setStringAsync(message.contenu);
        },
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  const fileConfig = isDoc && message.media
    ? getFileIcon(message.media.type)
    : null;

  return (
    <View style={[styles.row, isMine ? styles.rowMine : styles.rowOther]}>
      <TouchableOpacity
        style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleOther]}
        onLongPress={handleLongPress}
        activeOpacity={0.85}
      >
        {/* Image */}
        {isImage && message.media && (
          <TouchableOpacity
            onPress={() => onImagePress(message.media!.url)}
            activeOpacity={0.9}
          >
            <Image
              source={{ uri: message.media.url }}
              style={styles.messageImage}
              resizeMode="cover"
            />
          </TouchableOpacity>
        )}

        {/* Document */}
        {isDoc && message.media && fileConfig && (
          <TouchableOpacity
            style={[
              styles.docCard,
              isMine ? styles.docCardMine : styles.docCardOther,
            ]}
            onPress={() => onDocPress(message.media!.url, message.media!.name)}
            activeOpacity={0.8}
          >
            <View style={[
              styles.docIcon,
              { backgroundColor: `${fileConfig.color}20` },
            ]}>
              <Ionicons
                name={fileConfig.icon as any}
                size={26}
                color={fileConfig.color}
              />
            </View>
            <View style={styles.docInfo}>
              <Text
                style={[
                  styles.docName,
                  isMine && styles.docNameMine,
                ]}
                numberOfLines={2}
              >
                {message.media.name}
              </Text>
              {message.media.size && (
                <Text style={[
                  styles.docSize,
                  isMine && styles.docSizeMine,
                ]}>
                  {formatFileSize(message.media.size)}
                </Text>
              )}
            </View>
            <Ionicons
              name="download-outline"
              size={20}
              color={isMine ? 'rgba(255,255,255,0.7)' : colors.textLight}
            />
          </TouchableOpacity>
        )}

        {/* Texte avec liens détectés */}
        {hasText && (
          <LinkedText
            text={message.contenu}
            isMine={isMine}
            textStyle={[
              styles.messageText,
              isMine ? styles.messageTextMine : styles.messageTextOther,
              (isImage || isDoc) && styles.messageTextWithMedia,
            ]}
          />
        )}

        {/* Heure + statut lu */}
        <View style={[styles.meta, isMine && styles.metaMine]}>
          <Text style={[
            styles.metaTime,
            isMine ? styles.metaTimeMine : styles.metaTimeOther,
          ]}>
            {formatTime(message.date_envoi)}
          </Text>
          {isMine && (
            <Ionicons
              name={message.lu ? 'checkmark-done' : 'checkmark'}
              size={14}
              color={message.lu ? '#60efff' : 'rgba(255,255,255,0.6)'}
              style={{ marginLeft: 4 }}
            />
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
};

export default MessageBubble;

const styles = StyleSheet.create({
  row: {
    marginVertical: 3,
    paddingHorizontal: 12,
  },
  rowMine: {
    alignItems: 'flex-end',
  },
  rowOther: {
    alignItems: 'flex-start',
  },

  bubble: {
    maxWidth: '78%',
    borderRadius: 18,
    overflow: 'hidden',
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: colors.background,
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },

  // Image
  messageImage: {
    width: 220,
    height: 180,
    borderRadius: 14,
  },

  // Document
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
    minWidth: 200,
  },
  docCardMine: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  docCardOther: {
    backgroundColor: colors.secondary,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  docIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  docInfo: {
    flex: 1,
  },
  docName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 18,
  },
  docNameMine: {
    color: '#fff',
  },
  docSize: {
    fontSize: 11,
    color: colors.textLight,
    marginTop: 2,
  },
  docSizeMine: {
    color: 'rgba(255,255,255,0.6)',
  },

  // Texte
  messageText: {
    fontSize: 15,
    lineHeight: 21,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  messageTextMine: {
    color: '#fff',
  },
  messageTextOther: {
    color: colors.text,
  },
  messageTextWithMedia: {
    paddingTop: 6,
  },

  // Meta
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 14,
    paddingBottom: 7,
    marginTop: -4,
  },
  metaMine: {
    justifyContent: 'flex-end',
  },
  metaTime: {
    fontSize: 11,
  },
  metaTimeMine: {
    color: 'rgba(255,255,255,0.6)',
  },
  metaTimeOther: {
    color: colors.textLight,
  },
});