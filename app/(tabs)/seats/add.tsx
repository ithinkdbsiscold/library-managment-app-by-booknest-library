import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography } from '../../../src/constants/layout';
import { Input } from '../../../src/components/ui/Input';
import { Button } from '../../../src/components/ui/Button';
import { addSeat, addMultipleSeats } from '../../../src/db/seatDb';

export default function AddSeatScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [count, setCount] = useState('10');
  const [prefix, setPrefix] = useState('Seat');
  const [manualName, setManualName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAutoGenerate = async () => {
    const n = parseInt(count);
    if (!n || n < 1) return Alert.alert('Error', 'Enter a valid count');
    setLoading(true);
    try {
      await addMultipleSeats(db, n, prefix || 'Seat');
      Alert.alert('Success', `${n} seats created`);
      router.back();
    } catch (e) { Alert.alert('Error', 'Failed to create seats'); }
    finally { setLoading(false); }
  };

  const handleManualAdd = async () => {
    if (!manualName.trim()) return Alert.alert('Error', 'Enter a seat name');
    setLoading(true);
    try {
      await addSeat(db, manualName.trim());
      setManualName('');
      Alert.alert('Success', `Seat "${manualName.trim()}" created`);
    } catch (e) { Alert.alert('Error', 'Seat name may already exist'); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={s.headerTitle}>Add Seats</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll}>
        {/* Mode Selector */}
        <View style={s.modeRow}>
          <Pressable style={[s.modeBtn, mode === 'auto' && s.modeBtnActive]} onPress={() => setMode('auto')}>
            <Ionicons name="flash" size={18} color={mode === 'auto' ? colors.textWhite : colors.primary} />
            <Text style={[s.modeTxt, mode === 'auto' && s.modeTxtActive]}>Auto Generate</Text>
          </Pressable>
          <Pressable style={[s.modeBtn, mode === 'manual' && s.modeBtnActive]} onPress={() => setMode('manual')}>
            <Ionicons name="create" size={18} color={mode === 'manual' ? colors.textWhite : colors.primary} />
            <Text style={[s.modeTxt, mode === 'manual' && s.modeTxtActive]}>Manual</Text>
          </Pressable>
        </View>

        {mode === 'auto' ? (
          <>
            <Text style={s.section}>Auto Generate Seats</Text>
            <Input label="Number of Seats" value={count} onChangeText={setCount} keyboardType="number-pad" placeholder="10" required helpText="How many new seats to create" />
            <Input label="Prefix" value={prefix} onChangeText={setPrefix} placeholder="Seat" helpText='Seats will be named "Prefix 1", "Prefix 2", etc.' />
            <Button title={`Generate ${parseInt(count) || 0} Seats`} onPress={handleAutoGenerate} loading={loading} fullWidth size="lg" icon="flash" style={{ marginTop: spacing.lg }} />
          </>
        ) : (
          <>
            <Text style={s.section}>Add Seat Manually</Text>
            <Input label="Seat Name" value={manualName} onChangeText={setManualName} placeholder="e.g. A1, VIP-1, etc." required helpText="Enter a unique name for this seat" />
            <Button title="Add Seat" onPress={handleManualAdd} loading={loading} fullWidth size="lg" icon="add-circle" style={{ marginTop: spacing.lg }} />
            <Text style={s.hint}>You can add multiple seats one by one. Each seat name must be unique.</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  back: { padding: spacing.xs },
  headerTitle: { ...typography.h3, color: colors.primary },
  scroll: { padding: spacing.xl },
  modeRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.md, borderRadius: borderRadius.md, borderWidth: 1.5, borderColor: colors.primary },
  modeBtnActive: { backgroundColor: colors.primary },
  modeTxt: { ...typography.bodyBold, color: colors.primary },
  modeTxtActive: { color: colors.textWhite },
  section: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md, marginTop: spacing.sm },
  hint: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.lg, lineHeight: 20 },
});
