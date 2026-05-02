import { FC, useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons }      from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp }          from '@react-navigation/native-stack';
import { MainStackParamList }  from '../../types/navigation';
import { Message, MediaFile }  from '../../types';
import { getMessages, sendMessage } from '../../services/messageService';
import MessageBubble   from '../../components/MessageBubble';
import MediaPicker     from '../../components/MediaPicker';
import AvatarPlaceholder from '../../components/AvatarPlaceholder';
import { useTheme } from '../../theme/ThemeContext';

type Route  = RouteProp<MainStackParamList, 'Chat'>;
type NavProp = NativeStackNavigationProp<MainStackParamList, 'Chat'>;

const AVATAR_COLORS = ['#1A73E8','#7C3AED','#059669','#DC2626','#D97706','#0891B2'];
const getAvatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];

const MY_ID = 1; // à remplacer par useAuthStore quand le back est branché
const { colors } = useTheme();

const ChatScreen: FC = () => {
  const navigation = useNavigation<NavProp>();
  const route      = useRoute<Route>();
  const { conversationId, participantName, participantId } = route.params;

  const [messages, setMessages]           = useState<Message[]>([]);
  const [text, setText]                   = useState('');
  const [loading, setLoading]             = useState(true);
  const [sending, setSending]             = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<MediaFile | null>(null);
  const [showPicker, setShowPicker]       = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // ── Chargement ──────────────────────────────────────
  const loadMessages = useCallback(async () => {
    try {
      const data = await getMessages(conversationId);
      setMessages(data);
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les messages.');
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => { loadMessages(); }, [loadMessages]);

  // ── Envoi ───────────────────────────────────────────
  const handleSend = async () => {
    if (!text.trim() && !selectedMedia) return;
    setSending(true);

    // Optimiste : on ajoute immédiatement
    const optimistic: Message = {
      id: Date.now(),
      contenu: text.trim(),
      date_envoi: new Date().toISOString(),
      conversation_id: conversationId,
      expediteur_id: MY_ID,
      lu: false,
      media: selectedMedia
        ? { ...selectedMedia, url: selectedMedia.uri }
        : undefined,
    };
    setMessages((prev) => [...prev, optimistic]);
    setText('');
    setSelectedMedia(null);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      await sendMessage(conversationId, optimistic.contenu, selectedMedia ?? undefined);
    } catch {
      // Rollback si échec
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      Alert.alert('Erreur', 'Message non envoyé.');
    } finally {
      setSending(false);
    }
  };

  // ── Ouvrir image plein écran ────────────────────────
  const handleImagePress = (uri: string) => {
    navigation.navigate('ImageViewer', { uri });
  };

  // ── Ouvrir document ────────────────────────────────
  const handleDocPress = (uri: string, name: string) => {
    Alert.alert(name, 'Que voulez-vous faire ?', [
      { text: 'Ouvrir',     onPress: () => Linking.openURL(uri) },
      { text: 'Annuler',    style: 'cancel' },
    ]);
  };


  // ── Prévisualisation média sélectionné ─────────────
  const MediaPreview = selectedMedia ? (
    <View style={[styles.mediaPreviewBar, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
      <Ionicons
        name={selectedMedia.type.includes('image') ? 'image-outline' : 'document-text-outline'}
        size={20}
        color={colors.primary}
      />
      <Text style={[styles.mediaPreviewName, { color: colors.text }]} numberOfLines={1}>
        {selectedMedia.name}
      </Text>
      <TouchableOpacity onPress={() => setSelectedMedia(null)}>
        <Ionicons name="close-circle" size={20} color={colors.textLight} />
      </TouchableOpacity>
    </View>
  ) : null;

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>

        <AvatarPlaceholder
          nom={participantName.split(' ').pop() ?? ''}
          prenom={participantName.split(' ')[0]}
          size={40}
          fontSize={14}
          backgroundColor={getAvatarColor(participantId)}
        />

        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>
            {participantName}
          </Text>
          <Text style={[styles.headerStatus, { color: colors.success }]}>En ligne</Text>
        </View>

        <TouchableOpacity style={styles.headerAction}>
          <Ionicons name="call-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerAction}>
          <Ionicons name="ellipsis-vertical" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(m) => m.id.toString()}
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            isMine={item.expediteur_id === MY_ID}
            onImagePress={handleImagePress}
            onDocPress={handleDocPress}
          />
        )}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: false })
        }
        ItemSeparatorComponent={() => <View style={{ height: 2 }} />}
      />

      {/* Prévisualisation média */}
      {MediaPreview}

      {/* Barre de saisie */}
      <View style={styles.inputBar}>
        {/* Bouton pièce jointe */}
        <TouchableOpacity
          style={styles.attachBtn}
          onPress={() => setShowPicker(true)}
        >
          <Ionicons name="attach" size={24} color={colors.textLight} />
        </TouchableOpacity>

        {/* Champ texte */}
        <TextInput
          style={styles.textInput}
          placeholder="Message..."
          placeholderTextColor={colors.textLight}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={2000}
        />

        {/* Bouton envoyer */}
        <TouchableOpacity
          style={[
            styles.sendBtn,
            (!text.trim() && !selectedMedia) && styles.sendBtnDisabled,
          ]}
          onPress={handleSend}
          disabled={(!text.trim() && !selectedMedia) || sending}
        >
          {sending
            ? <ActivityIndicator size="small" color="#fff" />
            : <Ionicons name="send" size={18} color="#fff" />
          }
        </TouchableOpacity>
      </View>

      {/* Media Picker Modal */}
      <Modal
        visible={showPicker}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPicker(false)}
      >
        <TouchableOpacity
          style={styles.pickerOverlay}
          activeOpacity={1}
          onPress={() => setShowPicker(false)}
        >
          <MediaPicker
            onMediaSelected={(file) => setSelectedMedia(file)}
            allowDocs={true}
            onClose={() => setShowPicker(false)}
          />
        </TouchableOpacity>
      </Modal>

    </KeyboardAvoidingView>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered:  { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn:      { padding: 4 },
  headerInfo:   { flex: 1 },
  headerName:   { fontSize: 16, fontWeight: '700' },
  headerStatus: { fontSize: 12, marginTop: 1 },
  headerAction: { padding: 6 },

  // Messages
  messagesList: {
    paddingVertical: 12,
    paddingHorizontal: 4,
  },

  // Prévisualisation média
  mediaPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  mediaPreviewName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },

  // Barre de saisie
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  attachBtn: {
    padding: 6,
    marginBottom: 2,
  },
  textInput: {
    flex: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 120,
    borderWidth: 1,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
    marginBottom: 2,
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },

  // Picker overlay
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
});