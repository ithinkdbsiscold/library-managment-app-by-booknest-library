import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { Card } from '../../../src/components/ui/Card';
import { Badge } from '../../../src/components/ui/Badge';
import { Modal } from '../../../src/components/ui/Modal';
import { Input } from '../../../src/components/ui/Input';
import { Button } from '../../../src/components/ui/Button';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { getPendingPaymentStudents, updatePayment, getAllStudents } from '../../../src/db/studentDb';
import { addPaymentRecord, getTotalRevenue } from '../../../src/db/paymentDb';
import { Student } from '../../../src/types';
import { formatCurrency, getPaymentStatusLabel, formatPhone } from '../../../src/utils/formatUtils';

export default function PaymentsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [showPay, setShowPay] = useState(false);
  const [target, setTarget] = useState<Student | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [payNote, setPayNote] = useState('');
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    const res = showAll ? await getAllStudents(db) : await getPendingPaymentStudents(db);
    setStudents(res);
    setTotalRevenue(await getTotalRevenue(db));
  }, [db, showAll]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handlePay = async () => {
    const amt = parseFloat(payAmt);
    if (!amt || amt <= 0 || !target) return Alert.alert('Error', 'Enter valid amount');
    await addPaymentRecord(db, target.id, amt, payNote);
    await updatePayment(db, target.id, amt);
    setShowPay(false); setPayAmt(''); setPayNote(''); setTarget(null);
    load();
  };

  const handleMarkPaid = async (s: Student) => {
    if (s.due_amount <= 0) return;
    await addPaymentRecord(db, s.id, s.due_amount, 'Marked as fully paid');
    await updatePayment(db, s.id, s.due_amount);
    load();
  };

  const totalDue = students.reduce((acc, s) => acc + s.due_amount, 0);

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.header}>
        <Pressable onPress={() => router.back()} style={st.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={st.headerTitle}>Payments</Text>
        <Pressable onPress={() => setShowAll(!showAll)} style={st.back}><Ionicons name={showAll ? 'filter' : 'list'} size={22} color={colors.primary} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={st.scroll}>
        {/* Summary */}
        <View style={st.summaryRow}>
          <View style={[st.summaryCard, { backgroundColor: colors.warningLight }]}>
            <Text style={[st.summaryNum, { color: colors.warning }]}>{formatCurrency(totalDue)}</Text>
            <Text style={st.summaryLabel}>Outstanding</Text>
          </View>
          <View style={[st.summaryCard, { backgroundColor: colors.successLight }]}>
            <Text style={[st.summaryNum, { color: colors.available }]}>{formatCurrency(totalRevenue)}</Text>
            <Text style={st.summaryLabel}>Revenue</Text>
          </View>
        </View>

        <Text style={st.section}>{showAll ? 'All Students' : 'Pending Payments'} ({students.length})</Text>

        {students.length === 0 ? (
          <EmptyState icon="checkmark-circle-outline" title="All Paid!" message="No pending payments." />
        ) : students.map(s => (
          <Card key={s.id} style={st.card}>
            <View style={st.cardRow}>
              <View style={st.avatar}><Text style={st.avatarTxt}>{s.name.charAt(0)}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={st.name}>{s.name}</Text>
                <Text style={st.meta}>{s.seat_name || 'No Seat'} • {formatPhone(s.phone)}</Text>
              </View>
              <Badge label={getPaymentStatusLabel(s.payment_status)} variant={s.payment_status === 'paid' ? 'success' : s.payment_status === 'partially_paid' ? 'warning' : 'danger'} />
            </View>
            <View style={st.feeRow}>
              <View><Text style={st.feeLabel}>Fee</Text><Text style={st.feeVal}>{formatCurrency(s.fee_amount)}</Text></View>
              <View><Text style={st.feeLabel}>Paid</Text><Text style={[st.feeVal, { color: colors.available }]}>{formatCurrency(s.amount_paid)}</Text></View>
              <View><Text style={st.feeLabel}>Due</Text><Text style={[st.feeVal, { color: s.due_amount > 0 ? colors.warning : colors.available }]}>{formatCurrency(s.due_amount)}</Text></View>
            </View>
            <View style={st.actionRow}>
              <Pressable style={st.actBtn} onPress={() => { setTarget(s); setShowPay(true); }}><Ionicons name="add-circle-outline" size={16} color={colors.primary} /><Text style={st.actTxt}>Add Payment</Text></Pressable>
              {s.due_amount > 0 && <Pressable style={st.actBtn} onPress={() => handleMarkPaid(s)}><Ionicons name="checkmark-circle-outline" size={16} color={colors.available} /><Text style={[st.actTxt, { color: colors.available }]}>Mark Paid</Text></Pressable>}
              <Pressable style={st.actBtn} onPress={() => router.push(`/students/${s.id}`)}><Ionicons name="eye-outline" size={16} color={colors.textSecondary} /><Text style={[st.actTxt, { color: colors.textSecondary }]}>View</Text></Pressable>
            </View>
          </Card>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={showPay} onClose={() => setShowPay(false)} title={`Payment: ${target?.name || ''}`}>
        {target && <Text style={st.modalDesc}>Due: {formatCurrency(target.due_amount)}</Text>}
        <Input label="Amount (₹)" value={payAmt} onChangeText={setPayAmt} keyboardType="decimal-pad" required />
        <Input label="Notes" value={payNote} onChangeText={setPayNote} placeholder="Optional" />
        <Button title="Record Payment" onPress={handlePay} variant="success" fullWidth icon="cash" />
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  back: { padding: spacing.xs },
  headerTitle: { ...typography.h3, color: colors.primary },
  scroll: { padding: spacing.xl },
  summaryRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  summaryCard: { flex: 1, borderRadius: borderRadius.lg, padding: spacing.lg, alignItems: 'center' },
  summaryNum: { fontSize: 20, fontWeight: '800' },
  summaryLabel: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  section: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md },
  card: { marginBottom: spacing.md },
  cardRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryFaded, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  avatarTxt: { fontSize: 16, fontWeight: '700', color: colors.primary },
  name: { ...typography.bodyBold, color: colors.text },
  meta: { ...typography.small, color: colors.textSecondary },
  feeRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: spacing.md, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.borderLight },
  feeLabel: { ...typography.small, color: colors.textSecondary, textAlign: 'center' },
  feeVal: { ...typography.bodyBold, color: colors.text, textAlign: 'center', marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: spacing.md, paddingTop: spacing.md },
  actBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actTxt: { fontSize: 12, fontWeight: '600', color: colors.primary },
  modalDesc: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
});
