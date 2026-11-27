// EmptyState is a friendly placeholder for a list with nothing in it yet:
// an icon, a short message and one button leading to the next action.
// Why: a blank screen confuses people; a friendly message tells them what to do.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BigButton from './BigButton';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

export default function EmptyState({ iconName, title, message, actionLabel, onAction }) {
  return (
    <View style={styles.wrapper}>
      <Ionicons name={iconName || 'leaf-outline'} size={54} color={colors.primary} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel ? <BigButton label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  title: {
    fontSize: fonts.heading,
    fontWeight: weights.bold,
    color: colors.text,
    marginTop: spacing.lg
  },
  message: {
    fontSize: fonts.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm
  }
});
