import { FC, useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator,
  TextInput, Modal, KeyboardAvoidingView,
  Platform, Image, ScrollView, StatusBar, Share
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../types/navigation';
import { Publication, MediaFile } from '../../types';
import {
  getFeed, toggleLike, createPost, deletePost,
  getCommentaires, postCommentaire, mapPublication,
} from '../../services/feedService';
import {
  connectSocket, getSocket,
  SocketLikePayload, SocketCommentPayload, SocketDeletePayload,
} from '../../services/socketService';
import useAuthStore from '../../store/authStore';
import AvatarPlaceholder from '../../components/AvatarPlaceholder';
import ImageLightbox from '../../components/ImageLightbox';
import { useTheme } from '../../theme/ThemeContext';

type NavProp = BottomTabNavigationProp<MainTabParamList, 'Feed'>;

// ── Utilitaires ───────────────────────────────────────────────────────────────

const formatDate = (iso: string): string => {
  const date = new Date(iso.endsWith('Z') ? iso : `${iso}Z`);
  const diff  = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 10)    return "À l'instant";
  if (diff < 60)    return `Il y a ${diff}s`;
  if (diff < 3600)  return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} h`;
  return `Il y a ${Math.floor(diff / 86400)} j`;
};

const ROLE_COLORS: Record<string, string> = {
  ADMIN: '#7C3AED', ENSEIGNANT: '#059669', ETUDIANT: '#1A73E8',
};
const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Admin', ENSEIGNANT: 'Enseignant', ETUDIANT: 'Étudiant',
};
const AVATAR_COLORS = ['#1A73E8','#7C3AED','#059669','#DC2626','#D97706','#0891B2'];
const getAvatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '')
  ?? 'http://localhost:5000';

const toFullUrl = (url: string) =>
  url.startsWith('http') ? url : `${BASE_URL}${url}`;

// ── PostCard ──────────────────────────────────────────────────────────────────

interface PostCardProps {
  post:            Publication;
  currentUserId:   number;
  onLike:          (id: number) => void;
  onRequestDelete: (id: number) => void;
  onComment:       (post: Publication) => void;
  onImagePress:    (images: string[], index: number) => void;
  onShare: (post: Publication) => void;
  colors:          any;
}

const PostCard: FC<PostCardProps> = ({
  post, currentUserId, onLike, onRequestDelete, onComment, onImagePress, onShare, colors,
}) => (
  <View style={[s.card, { backgroundColor: colors.background }]}>

    {/* En-tête */}
    <View style={s.cardHeader}>
      <AvatarPlaceholder
        nom={post.auteur.nom} prenom={post.auteur.prenom}
        photoProfil={post.auteur.photo}
        userId={post.auteur.id}
        size={44} fontSize={15}
        backgroundColor={getAvatarColor(post.auteur.id)}
        
        />
      <View style={s.cardHeaderInfo}>
        <View style={s.cardHeaderRow}>
          <Text style={[s.authorName, { color: colors.text }]}>
            {post.auteur.prenom} {post.auteur.nom}
          </Text>
          <View style={[s.roleBadge, { backgroundColor: `${ROLE_COLORS[post.auteur.role]}15` }]}>
            <Text style={[s.roleText, { color: ROLE_COLORS[post.auteur.role] }]}>
              {ROLE_LABELS[post.auteur.role]}
            </Text>
          </View>
        </View>
        <Text style={[s.postDate, { color: colors.textLight }]}>
          {formatDate(post.date_publication)}
        </Text>
      </View>
      {post.auteur.id === currentUserId && (
        <TouchableOpacity style={s.moreButton} onPress={() => onRequestDelete(post.id)}>
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
        </TouchableOpacity>
      )}
    </View>

    {/* Contenu */}
    <Text style={[s.cardContent, { color: colors.text }]}>{post.contenu}</Text>

    {/* Images cliquables → lightbox */}
    {post.images.length > 0 && (
      <View style={s.imagesGrid}>
        {post.images.length === 1 ? (
          // 1 image → pleine largeur
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => onImagePress(post.images.map(toFullUrl), 0)}
          >
            <Image
              source={{ uri: toFullUrl(post.images[0]) }}
              style={s.imageSingle}
              resizeMode="cover"
            />
          </TouchableOpacity>
        ) : (
          // 2+ images → grille 2 colonnes avec scroll horizontal si > 4
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.imagesRow}>
            {post.images.map((url, i) => (
              <TouchableOpacity
                key={i}
                activeOpacity={0.9}
                onPress={() => onImagePress(post.images.map(toFullUrl), i)}
              >
                <Image
                  source={{ uri: toFullUrl(url) }}
                  style={s.imageThumb}
                  resizeMode="cover"
                />
                {/* Badge "+N" sur la dernière image si > 4 */}
                {i === 3 && post.images.length > 4 && (
                  <View style={s.moreImagesOverlay}>
                    <Text style={s.moreImagesText}>+{post.images.length - 4}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    )}

    <View style={[s.divider, { backgroundColor: colors.border }]} />

    {/* Actions */}
    <View style={s.cardActions}>
      <TouchableOpacity style={s.actionBtn} onPress={() => onLike(post.id)} activeOpacity={0.7}>
        <Ionicons
          name={post.liked_by_me ? 'heart' : 'heart-outline'}
          size={22}
          color={post.liked_by_me ? colors.danger : colors.textLight}
        />
        <Text style={[s.actionCount, { color: post.liked_by_me ? colors.danger : colors.textLight }]}>
          {post.likes_count}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.actionBtn} activeOpacity={0.7} onPress={() => onComment(post)}>
        <Ionicons name="chatbubble-outline" size={20} color={colors.textLight} />
        <Text style={[s.actionCount, { color: colors.textLight }]}>{post.comments_count}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.actionBtn} activeOpacity={0.7} onPress={() => onShare(post)}>
        <Ionicons name="share-social-outline" size={22} color={colors.textLight} />
      </TouchableOpacity>
    </View>
  </View>
);

// ── Écran principal ───────────────────────────────────────────────────────────

const FeedScreen: FC = () => {
  const navigation = useNavigation<NavProp>();
  const user       = useAuthStore((s) => s.user);
  const { colors } = useTheme();

  const [posts, setPosts]         = useState<Publication[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Lightbox
  const [lightboxImages, setLightboxImages]   = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex]     = useState(0);
  const [lightboxVisible, setLightboxVisible] = useState(false);

  // Modal création post
  const [showModal, setShowModal]             = useState(false);
  const [newPost, setNewPost]                 = useState('');
  const [selectedMedias, setSelectedMedias]   = useState<MediaFile[]>([]);
  const [posting, setPosting]                 = useState(false);
  const [postError, setPostError]             = useState<string | null>(null);

  // Modal confirmation suppression
  const [deleteTargetId, setDeleteTargetId]   = useState<number | null>(null);
  const [deleting, setDeleting]               = useState(false);

  // Modal commentaires
  const [activePost, setActivePost]           = useState<Publication | null>(null);
  const [commentaires, setCommentaires]       = useState<any[]>([]);
  const [newComment, setNewComment]           = useState('');
  const [sendingComment, setSendingComment]   = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);

  // ── Chargement ────────────────────────────────────────────────────────────

  const loadFeed = useCallback(async () => {
    try {
      const data = await getFeed();
      setPosts(data);
    } catch {}
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadFeed(); }, [loadFeed]);
  const onRefresh = () => { setRefreshing(true); loadFeed(); };

  // ── Socket.IO ─────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;
    connectSocket(user.role, user.id);
    const socket = getSocket();

    socket.on('new_publication', (raw: any) => {
      const pub = mapPublication(raw);
      // On s'assure de NE PAS ajouter le post si son ID existe déjà
      setPosts((prev) => {
        if (prev.some((p) => p.id === pub.id)) return prev;
        return [pub, ...prev];
      });
    });

    socket.on('update_likes', ({ pubId, nb_likes }: SocketLikePayload) => {
      setPosts((prev) => prev.map((p) =>
        p.id === pubId ? { ...p, likes_count: nb_likes } : p,
      ));
    });

    socket.on('new_comment', ({ pubId, comment }: SocketCommentPayload) => {
      setPosts((prev) => prev.map((p) =>
        p.id === pubId ? { ...p, comments_count: p.comments_count + 1 } : p,
      ));
      setActivePost((active) => {
        if (active?.id === pubId) {
          setCommentaires((prev) =>
            prev.some((c) => c.id === comment.id) ? prev : [...prev, comment],
          );
        }
        return active;
      });
    });

    socket.on('delete_publication', ({ id }: SocketDeletePayload) => {
      setPosts((prev) => prev.filter((p) => p.id !== id));
    });

    socket.on('delete_comment', ({ pubId, comId }: { pubId: number; comId: number }) => {
      setPosts((prev) => prev.map((p) =>
        p.id === pubId ? { ...p, comments_count: Math.max(0, p.comments_count - 1) } : p,
      ));
      setCommentaires((prev) => prev.filter((c) => c.id !== comId));
    });

    return () => {
      socket.off('new_publication');
      socket.off('update_likes');
      socket.off('new_comment');
      socket.off('delete_publication');
      socket.off('delete_comment');
    };
  }, [user]);

  // ── Lightbox ──────────────────────────────────────────────────────────────

  const openLightbox = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setLightboxVisible(true);
  };

  // ── Like optimiste ────────────────────────────────────────────────────────

  const handleLike = useCallback((id: number) => {
    setPosts((prev) => prev.map((p) =>
      p.id === id
        ? { ...p, liked_by_me: !p.liked_by_me, likes_count: p.liked_by_me ? p.likes_count - 1 : p.likes_count + 1 }
        : p,
    ));
    toggleLike(id).catch(() => {
      setPosts((prev) => prev.map((p) =>
        p.id === id
          ? { ...p, liked_by_me: !p.liked_by_me, likes_count: p.liked_by_me ? p.likes_count - 1 : p.likes_count + 1 }
          : p,
      ));
    });
  }, []);

  // ── Suppression ───────────────────────────────────────────────────────────

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    setPosts((prev) => prev.filter((p) => p.id !== deleteTargetId));
    setDeleteTargetId(null);
    try { await deletePost(deleteTargetId); }
    catch { loadFeed(); }
    finally { setDeleting(false); }
  };

  // ── Sélection multiple d'images ───────────────────────────────────────────

  const pickImages = async () => {
    const remaining = 5 - selectedMedias.length;
    if (remaining <= 0) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,    // sélection multiple native
      selectionLimit: remaining,         // max 5 au total
      quality: 0.8,
      orderedSelection: true,
    });

    if (result.canceled) return;

    const newFiles: MediaFile[] = result.assets.map((asset) => ({
      uri:  asset.uri,
      name: asset.fileName ?? `image_${Date.now()}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
    }));

    setSelectedMedias((prev) => [...prev, ...newFiles].slice(0, 5));
  };

  // ── Création de post ──────────────────────────────────────────────────────

  const handlePost = async () => {
    if (!newPost.trim() && selectedMedias.length === 0) return;
    setPosting(true);
    setPostError(null);
    try {
      const post = await createPost(newPost.trim(), selectedMedias);
      setPosts((prev) => [post, ...prev]);
      setNewPost('');
      setSelectedMedias([]);
      setShowModal(false);
    } catch {
      setPostError('Impossible de publier. Réessayez.');
    } finally {
      setPosting(false);
    }
  };

  // ── Commentaires ──────────────────────────────────────────────────────────

  const openComments = async (post: Publication) => {
    setActivePost(post);
    setLoadingComments(true);
    try {
      const data = await getCommentaires(post.id);
      setCommentaires(data);
    } catch { setCommentaires([]); }
    finally { setLoadingComments(false); }
  };

  const handleSendComment = async () => {
    if (!newComment.trim() || !activePost) return;
    const texte = newComment.trim();
    setSendingComment(true);
    setNewComment('');
    try {
      const comment = await postCommentaire(activePost.id, texte);
      setCommentaires((prev) =>
        prev.some((c) => c.id === comment.id) ? prev : [...prev, comment],
      );
      setPosts((prev) => prev.map((p) =>
        p.id === activePost.id ? { ...p, comments_count: p.comments_count + 1 } : p,
      ));
    } catch { setNewComment(texte); }
    finally { setSendingComment(false); }
  };

  // Partage
    const handleShare = useCallback(async (post: Publication) => {
    try {
      const messagePartage = `${post.auteur.prenom} ${post.auteur.nom} a publié sur HENSA :\n\n"${post.contenu}"\n\nRejoins l'application pour voir les photos !`;
      
      await Share.share({
        message: messagePartage,
        // Sur iOS, on peut ajouter un titre spécifique
        title: `Publication de ${post.auteur.prenom}`,
      });
    } catch (error) {
      console.log("Erreur lors du partage :", error);
    }
  }, []);

  // ── ListHeader ────────────────────────────────────────────────────────────

  const ListHeader = (
    <TouchableOpacity
      style={[s.createPost, { backgroundColor: colors.background }]}
      onPress={() => setShowModal(true)}
      activeOpacity={0.8}
    >
      {user && (
        <AvatarPlaceholder
          nom={user.nom} prenom={user.prenom}
          photoProfil={user.photo}
          userId={user.id}
          size={38} fontSize={13}
          backgroundColor={getAvatarColor(user.id)}
        />
      )}
      <View style={[s.createPostInput, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
        <Text style={[s.createPostPlaceholder, { color: colors.textLight }]}>
          Quoi de neuf, {user?.prenom} ?
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[s.centered, { backgroundColor: colors.feed }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // ── Rendu ─────────────────────────────────────────────────────────────────

  return (
    <View style={[s.container, { backgroundColor: colors.feed }]}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={colors.dark ? 'light-content' : 'dark-content'}
      />

      {/* Top bar — utilise paddingTop dynamique pour ne pas chevaucher la barre d'état */}
      <View   style={[s.topBar, { backgroundColor: colors.background, borderBottomColor: colors.border,}]}>
          <Text style={[s.topBarTitle, { color: colors.primary }]}>HENSA</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <TouchableOpacity
              style={s.notifButton}
              onPress={() => navigation.navigate('Notifications' as any)}
            >
              <Ionicons name="notifications-outline" size={24} color={colors.text} />
              <View style={[s.notifDot, { backgroundColor: colors.danger, borderColor: colors.background }]} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Annonces' as any)}>
              <Ionicons name="megaphone-outline" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

      {/* Feed */}
      <FlatList
        data={posts}
        keyExtractor={(item, index) => `post-${item.id}-${index}`}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            currentUserId={user?.id ?? 0}
            onLike={handleLike}
            onRequestDelete={setDeleteTargetId}
            onComment={openComments}
            onImagePress={openLightbox}
            onShare={handleShare}
            colors={colors}
          />
        )}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={s.emptyState}>
            <Ionicons name="newspaper-outline" size={48} color={colors.textLight} />
            <Text style={[s.emptyText, { color: colors.textLight }]}>Aucune publication pour l'instant</Text>
          </View>
        }
        contentContainerStyle={s.feedContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />

      {/* Lightbox */}
      <ImageLightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        visible={lightboxVisible}
        onClose={() => setLightboxVisible(false)}
      />

      {/* ── Modal : Confirmation suppression ─────────────────────────────── */}
      <Modal visible={deleteTargetId !== null} animationType="fade" transparent onRequestClose={() => setDeleteTargetId(null)}>
        <View style={s.confirmOverlay}>
          <View style={[s.confirmBox, { backgroundColor: colors.background }]}>
            <View style={[s.confirmIconBox, { backgroundColor: `${colors.danger}15` }]}>
              <Ionicons name="trash-outline" size={28} color={colors.danger} />
            </View>
            <Text style={[s.confirmTitle, { color: colors.text }]}>Supprimer la publication ?</Text>
            <Text style={[s.confirmSubtitle, { color: colors.textLight }]}>
              Cette action est irréversible. La publication et ses commentaires seront définitivement supprimés.
            </Text>
            <View style={s.confirmActions}>
              <TouchableOpacity style={[s.confirmBtn, { backgroundColor: colors.inputBg }]} onPress={() => setDeleteTargetId(null)}>
                <Text style={[s.confirmBtnText, { color: colors.text }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.confirmBtn, { backgroundColor: colors.danger }]} onPress={confirmDelete} disabled={deleting}>
                {deleting
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={[s.confirmBtnText, { color: '#fff' }]}>Supprimer</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal : Nouvelle publication ──────────────────────────────────── */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => { setShowModal(false); setSelectedMedias([]); setPostError(null); }}
      >
        <KeyboardAvoidingView style={s.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[s.modalContent, { backgroundColor: colors.background }]}>

            <View style={[s.modalHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={() => { setShowModal(false); setSelectedMedias([]); setPostError(null); }}>
                <Text style={[s.modalCancel, { color: colors.textLight }]}>Annuler</Text>
              </TouchableOpacity>
              <Text style={[s.modalTitle, { color: colors.text }]}>Nouvelle publication</Text>
              <TouchableOpacity
                onPress={handlePost}
                disabled={(!newPost.trim() && selectedMedias.length === 0) || posting}
                style={[
                  s.modalPostBtn, { backgroundColor: colors.primary },
                  (!newPost.trim() && selectedMedias.length === 0) && s.modalPostBtnDisabled,
                ]}
              >
                {posting
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={s.modalPostBtnText}>Publier</Text>}
              </TouchableOpacity>
            </View>

            {postError && (
              <View style={[s.errorBox, { backgroundColor: `${colors.danger}15` }]}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                <Text style={[s.errorText, { color: colors.danger }]}>{postError}</Text>
              </View>
            )}

            <View style={s.modalAuthor}>
              <AvatarPlaceholder
                nom={user?.nom ?? ''} prenom={user?.prenom ?? ''}
                userId={user?.id}
                photoProfil={user?.photo ?? ''}
                size={44} fontSize={15}
                backgroundColor={getAvatarColor(user?.id ?? 0)}
              />
              <View style={{ marginLeft: 12 }}>
                <Text style={[s.modalAuthorName, { color: colors.text }]}>{user?.prenom} {user?.nom}</Text>
                <Text style={[s.modalAudience, { color: colors.textLight }]}>Visible par tous</Text>
              </View>
            </View>

            <TextInput
              style={[s.modalInput, { color: colors.text }]}
              placeholder="Quoi de neuf ?"
              placeholderTextColor={colors.textLight}
              multiline autoFocus
              value={newPost}
              onChangeText={setNewPost}
              textAlignVertical="top"
            />

            {/* Prévisualisation des images sélectionnées */}
            {selectedMedias.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.previewRow}>
                {selectedMedias.map((media, i) => (
                  <View key={i} style={s.previewItem}>
                    <Image source={{ uri: media.uri }} style={s.mediaPreview} resizeMode="cover" />
                    <TouchableOpacity
                      style={s.removeMedia}
                      onPress={() => setSelectedMedias((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      <Ionicons name="close-circle" size={22} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}

            <View style={[s.modalActions, { borderTopColor: colors.border }]}>
              {/* FIX : sélection multiple native via expo-image-picker */}
              <TouchableOpacity
                style={s.mediaBtn}
                onPress={pickImages}
                disabled={selectedMedias.length >= 5}
              >
                <Ionicons
                  name="images-outline"
                  size={24}
                  color={selectedMedias.length >= 5 ? colors.textLight : colors.primary}
                />
                <Text style={[s.mediaBtnText, {
                  color: selectedMedias.length >= 5 ? colors.textLight : colors.primary,
                }]}>
                  {selectedMedias.length > 0
                    ? `Photos (${selectedMedias.length}/5)`
                    : 'Ajouter des photos'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Modal : Commentaires ──────────────────────────────────────────── */}
      <Modal
        visible={!!activePost}
        animationType="slide"
        transparent
        onRequestClose={() => { setActivePost(null); setCommentaires([]); setNewComment(''); }}
      >
        <KeyboardAvoidingView style={s.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[s.modalContent, { backgroundColor: colors.background }]}>

            <View style={[s.modalHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={() => { setActivePost(null); setCommentaires([]); setNewComment(''); }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
              <Text style={[s.modalTitle, { color: colors.text }]}>Commentaires</Text>
              <View style={{ width: 24 }} />
            </View>

            {loadingComments ? (
              <ActivityIndicator style={{ marginTop: 32 }} color={colors.primary} />
            ) : (
              <FlatList
                data={commentaires}
                keyExtractor={(item, index) => `comment-${item.id}-${index}`}
                contentContainerStyle={{ padding: 16, gap: 16 }}
                ListEmptyComponent={
                  <Text style={[s.emptyText, { color: colors.textLight, marginTop: 32, textAlign: 'center' }]}>
                    Aucun commentaire. Soyez le premier !
                  </Text>
                }
                renderItem={({ item }) => (
                  <View style={s.commentItem}>
                    <AvatarPlaceholder
                      nom={item.nom} prenom={item.prenom}
                      photoProfil={item.photo}
                      userId={item.auteur_id}
                      size={36} fontSize={13}
                      backgroundColor={getAvatarColor(item.auteur_id)}
                    />
                    <View style={[s.commentBubble, { backgroundColor: colors.inputBg }]}>
                      <Text style={[s.commentAuthor, { color: colors.text }]}>{item.prenom} {item.nom}</Text>
                      <Text style={[s.commentText, { color: colors.text }]}>{item.contenu}</Text>
                      <Text style={[s.commentDate, { color: colors.textLight }]}>
                        {formatDate(item.created_at)}
                      </Text>
                    </View>
                  </View>
                )}
              />
            )}

            <View style={[s.commentInputRow, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
              <AvatarPlaceholder
                nom={user?.nom ?? ''} prenom={user?.prenom ?? ''}
                photoProfil={user?.photo ?? ''}
                userId={user?.id}
                size={34} fontSize={12}
                backgroundColor={getAvatarColor(user?.id ?? 0)}
              />
              <TextInput
                style={[s.commentTextInput, { color: colors.text, backgroundColor: colors.inputBg }]}
                placeholder="Écrire un commentaire…"
                placeholderTextColor={colors.textLight}
                value={newComment}
                onChangeText={setNewComment}
                multiline
              />
              <TouchableOpacity onPress={handleSendComment} disabled={!newComment.trim() || sendingComment}>
                {sendingComment
                  ? <ActivityIndicator size="small" color={colors.primary} />
                  : <Ionicons name="send" size={22} color={newComment.trim() ? colors.primary : colors.textLight} />}
              </TouchableOpacity>
            </View>

          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Bouton Flottant de Création de Post (FAB) */}
      <TouchableOpacity
        style={[s.fab, { backgroundColor: colors.primary }]}
        onPress={() => setShowModal(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="create-outline" size={24} color="#fff" />
      </TouchableOpacity>

    </View>
  );
};

export default FeedScreen;

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container:   { flex: 1 },
  centered:    { flex: 1, alignItems: 'center', justifyContent: 'center' },
  feedContent: { paddingBottom: 24 },

  //fab button
    fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5, // Ombre sur Android
    shadowColor: '#000', // Ombre sur iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },

  // Top bar — paddingTop = hauteur barre d'état (Android) ou 44 (iOS notch)
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android'
      ? (StatusBar.currentHeight ?? 24) + 8
      : 52,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  topBarTitle: { fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  notifButton: { position: 'relative' },
  notifDot: {
    position: 'absolute', top: -2, right: -2,
    width: 9, height: 9, borderRadius: 5, borderWidth: 1.5,
  },

  createPost: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10, marginBottom: 8 },
  createPostInput: { flex: 1, height: 40, borderRadius: 20, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center' },
  createPostPlaceholder: { fontSize: 14 },

  card: { paddingVertical: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  cardHeader:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginBottom: 10 },
  cardHeaderInfo: { flex: 1, marginLeft: 10 },
  cardHeaderRow:  { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  authorName:     { fontSize: 14, fontWeight: '700' },
  roleBadge:      { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  roleText:       { fontSize: 11, fontWeight: '600' },
  postDate:       { fontSize: 12, marginTop: 2 },
  moreButton:     { padding: 4 },
  cardContent:    { fontSize: 14, lineHeight: 21, paddingHorizontal: 14, marginBottom: 10 },

  // Images
  imagesGrid:  { marginBottom: 10 },
  imagesRow:   { paddingHorizontal: 14 },
  imageSingle: { width: '100%', height: 260 },
  imageThumb:  { width: 160, height: 160, borderRadius: 10, marginRight: 8 },
  moreImagesOverlay: {
    position: 'absolute', top: 0, left: 0, right: 8, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10, alignItems: 'center', justifyContent: 'center',
  },
  moreImagesText: { color: '#fff', fontSize: 22, fontWeight: '800' },

  divider:     { height: 1, marginHorizontal: 14, marginBottom: 4 },
  cardActions: { flexDirection: 'row', paddingHorizontal: 8 },
  actionBtn:   { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 8, flex: 1, justifyContent: 'center' },
  actionCount: { fontSize: 14, fontWeight: '600' },

  emptyState: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText:  { fontSize: 14 },

  // Confirmation
  confirmOverlay:  { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)', padding: 24 },
  confirmBox:      { width: '100%', borderRadius: 20, padding: 24, alignItems: 'center', gap: 12 },
  confirmIconBox:  { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  confirmTitle:    { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  confirmSubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  confirmActions:  { flexDirection: 'row', gap: 12, marginTop: 8, width: '100%' },
  confirmBtn:      { flex: 1, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  confirmBtnText:  { fontSize: 15, fontWeight: '700' },

  // Modals
  modalOverlay:         { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalContent:         { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '92%' },
  modalHeader:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1 },
  modalCancel:          { fontSize: 15 },
  modalTitle:           { fontSize: 16, fontWeight: '700' },
  modalPostBtn:         { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20 },
  modalPostBtnDisabled: { opacity: 0.45 },
  modalPostBtnText:     { color: '#fff', fontWeight: '700', fontSize: 14 },
  modalAuthor:          { flexDirection: 'row', alignItems: 'center', padding: 16 },
  modalAuthorName:      { fontWeight: '700', fontSize: 14 },
  modalAudience:        { fontSize: 12, marginTop: 2 },
  modalInput:           { minHeight: 100, padding: 16, fontSize: 16 },
  errorBox:             { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 12, padding: 10, borderRadius: 10 },
  errorText:            { fontSize: 13, flex: 1 },

  previewRow:  { paddingHorizontal: 14, marginBottom: 10 },
  previewItem: { position: 'relative', marginRight: 8 },
  mediaPreview:{ width: 100, height: 100, borderRadius: 10 },
  removeMedia: { position: 'absolute', top: -6, right: -6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 12 },
  modalActions:{ flexDirection: 'row', padding: 12, borderTopWidth: 1 },
  mediaBtn:    { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8 },
  mediaBtnText:{ fontSize: 14, fontWeight: '600' },

  commentItem:      { flexDirection: 'row', gap: 10 },
  commentBubble:    { flex: 1, borderRadius: 12, padding: 10 },
  commentAuthor:    { fontSize: 13, fontWeight: '700', marginBottom: 3 },
  commentText:      { fontSize: 14, lineHeight: 20 },
  commentDate:      { fontSize: 11, marginTop: 4 },
  commentInputRow:  { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: 1 },
  commentTextInput: { flex: 1, minHeight: 36, maxHeight: 100, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, fontSize: 14 },
});