// SearchBox is the rounded search field at the top of a list.
// Why its own component: the magnifying-glass icon and the "search key runs it"
// behaviour stay in one place, so a list screen never repeats those details.
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts } from '../theme/fonts';

export default function SearchBox({ value, onChangeText, onSubmit, placeholder }) {
  return (
    <View style={styles.wrapper}>
      <Ionicons name="search" size={20} color={colors.textMuted} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: radius.input,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md
  },
  input: { flex: 1, marginLeft: spacing.sm, fontSize: fonts.body, color: colors.text, paddingVertical: spacing.sm }
});
