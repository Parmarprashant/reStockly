// ErrorView shows a friendly problem message with one "Try again" button.
// Why: a calm sentence plus a retry button is far kinder than a red crash screen.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BigButton from './BigButton';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';
import { strings } from '../strings/en';

export default function ErrorView({ message, onRetry }) {
  return (
    <View style={styles.wrapper}>
      <Ionicons name="cloud-offline-outline" size={54} color={colors.critical} />
      <Text style={styles.title}>{message || strings.common.unknownError}</Text>
      <BigButton label={strings.common.tryAgain} onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl
  },
  title: {
    fontSize: fonts.body,
    fontWeight: weights.medium,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.lg
  }
});
