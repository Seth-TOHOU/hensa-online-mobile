import { FC } from 'react';
import { Text, Linking, StyleSheet } from 'react-native';
import colors from '../constants/colors';

interface Props {
  text: string;
  textStyle?: object;
  isMine?: boolean;
}

// Détecte URLs, emails, numéros de téléphone
const PATTERNS = [
  {
    regex: /(https?:\/\/[^\s]+)/g,
    type: 'url',
  },
  {
    regex: /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
    type: 'email',
  },
  {
    regex: /(\+?[\d\s\-().]{10,})/g,
    type: 'phone',
  },
];

const LinkedText: FC<Props> = ({ text, textStyle, isMine = false }) => {
  // Découpe le texte en segments (texte normal / lien)
  const segments: { text: string; type: string | null }[] = [];
  let remaining = text;
  let lastIndex = 0;

  // Fusionne tous les patterns
  const allMatches: { index: number; length: number; text: string; type: string }[] = [];

  PATTERNS.forEach(({ regex, type }) => {
    let match;
    const r = new RegExp(regex.source, regex.flags);
    while ((match = r.exec(text)) !== null) {
      allMatches.push({
        index: match.index,
        length: match[0].length,
        text: match[0],
        type,
      });
    }
  });

  // Trie par position
  allMatches.sort((a, b) => a.index - b.index);

  // Déduplique les overlaps
  const deduped = allMatches.filter((m, i) =>
    i === 0 || m.index >= allMatches[i - 1].index + allMatches[i - 1].length
  );

  let cursor = 0;
  deduped.forEach((m) => {
    if (m.index > cursor) {
      segments.push({ text: text.slice(cursor, m.index), type: null });
    }
    segments.push({ text: m.text, type: m.type });
    cursor = m.index + m.length;
  });

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), type: null });
  }

  const handlePress = (segment: { text: string; type: string | null }) => {
    if (!segment.type) return;
    if (segment.type === 'url')   Linking.openURL(segment.text);
    if (segment.type === 'email') Linking.openURL(`mailto:${segment.text}`);
    if (segment.type === 'phone') Linking.openURL(`tel:${segment.text.replace(/\s/g, '')}`);
  };

  return (
    <Text style={textStyle}>
      {segments.map((seg, i) =>
        seg.type ? (
          <Text
            key={i}
            style={[
              styles.link,
              isMine ? styles.linkMine : styles.linkOther,
            ]}
            onPress={() => handlePress(seg)}
          >
            {seg.text}
          </Text>
        ) : (
          <Text key={i}>{seg.text}</Text>
        )
      )}
    </Text>
  );
};

export default LinkedText;

const styles = StyleSheet.create({
  link: {
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
  linkMine: {
    color: 'rgba(255,255,255,0.9)',
  },
  linkOther: {
    color: colors.primary,
  },
});