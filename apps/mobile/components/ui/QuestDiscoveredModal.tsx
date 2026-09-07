import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';

type Props = {
  visible: boolean;
  title: string;
  onStart: () => void;
  onDismiss: () => void;
};

export function QuestDiscoveredModal({ visible, title, onStart, onDismiss }: Props) {
  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.badge}>New quest</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>Complete 5 targeted questions to level up this skill.</Text>
          <Button title="Start quest" onPress={onStart} />
          <Pressable onPress={onDismiss}>
            <Text style={styles.later}>Later</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16,19,23,0.35)',
    justifyContent: 'flex-end',
  },
  card: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 10,
    borderTopWidth: 1,
    borderColor: colors.cardBorder,
  },
  badge: {
    color: colors.textMuted,
    fontWeight: '600',
    letterSpacing: 0.6,
    fontSize: 11,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 19,
    fontWeight: '600',
  },
  body: {
    color: colors.textSecondary,
    lineHeight: 20,
    fontSize: 14,
    marginBottom: 6,
  },
  later: {
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: 10,
    fontSize: 14,
  },
});
