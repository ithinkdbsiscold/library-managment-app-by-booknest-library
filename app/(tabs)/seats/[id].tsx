import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, typography } from '../../../src/constants/layout';
import { Input } from '../../../src/components/ui/Input';
import { Button } from '../../../src/components/ui/Button';
import { getSeatById, updateSeat } from '../../../src/db/seatDb';

export default function EditSeatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const [name, setName] = useState('');
  const [status, setStatus] = useState('active');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getSeatById(db, parseInt(id)).then(s => { if (s) { setName(s.seat_name); setStatus(s.status); } });
  }, []);

  const handleSave = async () => {
    if (!name.trim()) return Alert.alert('Error', 'Seat name is required');
    setLoading(true);
    try {
      await updateSeat(db, parseInt(id), name.trim(), status);
      router.back();
    } catch (e) { Alert.alert('Error', 'Name may already exist'); }
    finally { setLoading(false); }
  };

  const statuses = [
    { val: 'active', label: 'Active', color: colors.available, icon: 'checkmark-circle' },
    { val: 'maintenance', label: 'Maintenance', color: colors.maintenance, icon: 'build' },
    { val: 'disabled', label: 'Disabled', color: colors.disabled, icon: 'close-circle' },
  ];

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={s.headerTitle}>Edit Seat</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={s.content}>
        <Input label="Seat Name" value={name} onChangeText={setName} required />
        <Text style={s.section}>Status</Text>
        <View style={s.statusRow}>
          {statuses.map(st => (
            <Pressable key={st.val} style={[s.statusBtn, status === st.val && { backgroundColor: st.color, borderColor: st.color }]} onPress={() => setStatus(st.val)}>
              <Ionicons name={st.icon as any} size={18} color={status === st.val ? '#fff' : st.color} />
              <Text style={[s.statusTxt, status === st.val && { color: '#fff' }]}>{st.label}</Text>
            </Pressable>
          ))}
        </View>
        <Button title="Save" onPress={handleSave} loading={loading} fullWidth size="lg" icon="checkmark-circle" style={{ marginTop: spacing.xxl }} />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  back: { padding: spacing.xs },
  headerTitle: { ...typography.h3, color: colors.primary },
  content: { padding: spacing.xl },
  section: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md, marginTop: spacing.md },
  statusRow: { flexDirection: 'row', gap: spacing.sm },
  statusBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: spacing.md, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border },
  statusTxt: { fontSize: 12, fontWeight: '600', color: colors.text },
});
