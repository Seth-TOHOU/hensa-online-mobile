import { FC, useState } from 'react';
import {
  Modal, View, Image, TouchableOpacity,
  StyleSheet, FlatList, Dimensions, Platform,
  StatusBar, Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width: W, height: H } = Dimensions.get('window');

interface Props {
  images:       string[];
  initialIndex: number;
  visible:      boolean;
  onClose:      () => void;
}

const ImageLightbox: FC<Props> = ({ images, initialIndex, visible, onClose }) => {
  const [current, setCurrent] = useState(initialIndex);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={s.overlay}>

        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={onClose} style={s.closeBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
          {images.length > 1 && (
            <Text style={s.counter}>{current + 1} / {images.length}</Text>
          )}
        </View>

        {/* Images scrollables */}
        <FlatList
          data={images}
          keyExtractor={(_, i) => i.toString()}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({ length: W, offset: W * index, index })}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / W);
            setCurrent(idx);
          }}
          renderItem={({ item }) => (
            <View style={s.imageContainer}>
              <Image
                source={{ uri: item }}
                style={s.image}
                resizeMode="contain"
              />
            </View>
          )}
        />

        {/* Indicateurs (dots) */}
        {images.length > 1 && (
          <View style={s.dots}>
            {images.map((_, i) => (
              <View
                key={i}
                style={[s.dot, i === current && s.dotActive]}
              />
            ))}
          </View>
        )}

      </View>
    </Modal>
  );
};

export default ImageLightbox;

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  header: {
    position:  'absolute',
    top:       Platform.OS === 'ios' ? 56 : (StatusBar.currentHeight ?? 24) + 8,
    left:      0, right: 0,
    flexDirection: 'row',
    alignItems:    'center',
    justifyContent:'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  closeBtn: {
    width: 40, height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  counter: {
    color: '#fff', fontSize: 15, fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12,
  },
  imageContainer: {
    width: W, height: H,
    alignItems: 'center', justifyContent: 'center',
  },
  image: { width: W, height: H * 0.8 },
  dots: {
    position: 'absolute', bottom: 40,
    left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 6,
  },
  dot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
});