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
          <Text style={styles.badge}>NEW QUEST DISCOVERED</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>Complete 5 targeted questions to level up this skill.</Text>
          <Button title="START QUEST" onPress={onStart} />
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
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  card: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.worldPurple,
  },
  badge: {
    color: colors.worldPurple,
    fontWeight: '800',
    letterSpacing: 1,
    fontSize: 12,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '900',
  },
  body: {
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  later: {
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: 12,
    fontWeight: '600',
  },
});
