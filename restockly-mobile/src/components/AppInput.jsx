// AppInput is every text box in the app: a label above, big readable text, and a
// clear message underneath when something is wrong.
// Why: the border turns red on error, so the shopkeeper spots the problem fast.
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

export default function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  maxLength,
  isSecure,
  errorMessage
}) {
  const hasError = Boolean(errorMessage);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, hasError ? styles.inputError : null]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType || 'default'}
        maxLength={maxLength}
        secureTextEntry={Boolean(isSecure)}
        autoCapitalize="none"
      />
      {hasError ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  label: {
    fontSize: fonts.small,
    fontWeight: weights.semibold,
    color: colors.textMuted,
    marginBottom: spacing.sm
  },
  input: {
    minHeight: 56,
    borderRadius: radius.input,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    fontSize: fonts.body,
    color: colors.text
  },
  inputError: { borderColor: colors.critical },
  errorText: { fontSize: fonts.small, color: colors.critical, marginTop: spacing.sm }
});
