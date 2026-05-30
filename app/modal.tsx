import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/src/constants/colors';
import { typography, spacing, borderRadius } from '@/src/constants/layout';

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>BookNest</Text>
      <View style={styles.separator} />
      <Text style={styles.message}>This is a modal screen.</Text>
      <StatusBar style={Platform.OS === 'ios' ? 'light' : 'auto'} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  title: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.md,
  },
  separator: {
    marginVertical: spacing.lg,
    height: 1,
    width: '80%',
    backgroundColor: colors.border,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
