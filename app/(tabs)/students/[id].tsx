import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { Input } from '../../../src/components/ui/Input';
import { TimePickerInput } from '../../../src/components/ui/TimePickerInput';
import { Button } from '../../../src/components/ui/Button';
import { Card } from '../../../src/components/ui/Card';
import { Badge } from '../../../src/components/ui/Badge';
import { Modal } from '../../../src/components/ui/Modal';
import { getStudentById, updateStudent, renewMembership, deleteStudent, updatePayment } from '../../../src/db/studentDb';
import { getActiveSeats } from '../../../src/db/seatDb';
import { addPaymentRecord, getPaymentHistory } from '../../../src/db/paymentDb';
import { Student, Seat, PaymentRecord } from '../../../src/types';
import { calculateExpiryDate, formatDate, getMembershipStatus, getExpiryText, daysUntilExpiry } from '../../../src/utils/dateUtils';
import { calculateEndTime, formatTime12h } from '../../../src/utils/timeUtils';
import { formatCurrency, getPaymentStatusLabel, formatPhone } from '../../../src/utils/formatUtils';

export default function StudentDetailScreen() {
  const { id, mode } = useLocalSearchParams<{ id: string; mode?: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const [student, setStudent] = useState<Student | null>(null);
  const [editing, setEditing] = useState(mode === 'edit');
  const [showRenew, setShowRenew] = useState(mode === 'renew');
  const [showPayment, setShowPayment] = useState(false);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [showSeatPicker, setShowSeatPicker] = useState(false);
  const [seatSearchQuery, setSeatSearchQuery] = useState('');
  const [paymentHistory, setPaymentHistory] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');
  const [customDays, setCustomDays] = useState('');
  const [form, setForm] = useState<any>({});

  const loadStudent = useCallback(async () => {
    const s = await getStudentById(db, parseInt(id));
    if (s) { setStudent(s); setForm({ ...s, seat_id: String(s.seat_id || ''), subscription_days: String(s.subscription_days), fee_amount: String(s.fee_amount), amount_paid: String(s.amount_paid), hours_booked: String(s.hours_booked) }); }
    const ph = await getPaymentHistory(db, parseInt(id));
    setPaymentHistory(ph);
  }, [db, id]);

  useEffect(() => { getActiveSeats(db).then(setSeats); }, []);
  useFocusEffect(useCallback(() => { loadStudent(); }, [loadStudent]));

  const filteredSeats = seats.filter(s => s.seat_name.toLowerCase().includes(seatSearchQuery.toLowerCase()));

  const update = (k: string, v: string) => setForm((p: any) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.name?.trim()) return Alert.alert('Error', 'Name is required');
    setLoading(true);
    const fee = parseFloat(form.fee_amount) || 0;
    const paid = parseFloat(form.amount_paid) || 0;
    const due = Math.max(0, fee - paid);
    const pStatus = due <= 0 && fee > 0 ? 'paid' : paid > 0 ? 'partially_paid' : 'pending';
    const expiry = calculateExpiryDate(form.admission_date, parseInt(form.subscription_days) || 30);
    const end = calculateEndTime(form.start_time, parseFloat(form.hours_booked) || 0);
    try {
      await updateStudent(db, parseInt(id), { name: form.name.trim(), phone: form.phone?.trim() || '', admission_date: form.admission_date, subscription_days: parseInt(form.subscription_days) || 30, expiry_date: expiry, seat_id: form.seat_id ? parseInt(form.seat_id) : null, locker_number: form.locker_number || '', fee_amount: fee, amount_paid: paid, due_amount: due, payment_status: pStatus, start_time: form.start_time || '', hours_booked: parseFloat(form.hours_booked) || 0, end_time: end, notes: form.notes || '' });
      setEditing(false);
      loadStudent();
    } catch (e) { Alert.alert('Error', 'Failed to update'); }
    finally { setLoading(false); }
  };

  const handleRenew = async (days: number) => {
    await renewMembership(db, parseInt(id), days);
    setShowRenew(false);
    loadStudent();
    Alert.alert('Success', `Membership renewed by ${days} days`);
  };

  const handlePayment = async () => {
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) return Alert.alert('Error', 'Enter valid amount');
    await addPaymentRecord(db, parseInt(id), amt, payNote);
    await updatePayment(db, parseInt(id), amt);
    setShowPayment(false); setPayAmount(''); setPayNote('');
    loadStudent();
  };

  const handleDelete = () => {
    Alert.alert('Delete Student', `Remove ${student?.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteStudent(db, parseInt(id)); router.back(); } },
    ]);
  };

  if (!student) return <SafeAreaView style={s.safe}><View style={s.center}><Text>Loading...</Text></View></SafeAreaView>;

  const memberStatus = getMembershipStatus(student.expiry_date);
  const statusBadge = memberStatus === 'active' ? 'success' : memberStatus === 'expiring_soon' ? 'warning' : 'expired';

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={s.headerTitle}>{editing ? 'Edit Student' : 'Student Details'}</Text>
        <Pressable onPress={() => setEditing(!editing)} style={s.back}><Ionicons name={editing ? 'close' : 'create-outline'} size={22} color={colors.primary} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {!editing ? (
          <>
            {/* View Mode */}
            <View style={s.profileCard}>
              <View style={s.avatar}><Text style={s.avatarText}>{student.name.charAt(0).toUpperCase()}</Text></View>
              <Text style={s.name}>{student.name}</Text>
              <Text style={s.phone}>{formatPhone(student.phone)}</Text>
              <View style={s.badgeRow}>
                <Badge label={memberStatus === 'active' ? 'Active' : memberStatus === 'expiring_soon' ? 'Expiring Soon' : 'Expired'} variant={statusBadge} size="md" />
                <Badge label={getPaymentStatusLabel(student.payment_status)} variant={student.payment_status === 'paid' ? 'success' : student.payment_status === 'partially_paid' ? 'warning' : 'danger'} size="md" />
              </View>
            </View>

            <Card style={s.infoCard}>
              <Text style={s.infoTitle}>Membership</Text>
              {[['Admission', formatDate(student.admission_date)], ['Duration', `${student.subscription_days} days`], ['Expiry', formatDate(student.expiry_date)], ['Status', getExpiryText(student.expiry_date)]].map(([l, v], i) => (
                <View key={i} style={s.infoRow}><Text style={s.infoLabel}>{l}</Text><Text style={s.infoValue}>{v}</Text></View>
              ))}
            </Card>

            <Card style={s.infoCard}>
              <Text style={s.infoTitle}>Seat & Schedule</Text>
              {[['Seat', student.seat_name || 'Unassigned'], ['Locker', student.locker_number || 'None'], ['Start', formatTime12h(student.start_time)], ['Hours', `${student.hours_booked}h`], ['End', formatTime12h(student.end_time)]].map(([l, v], i) => (
                <View key={i} style={s.infoRow}><Text style={s.infoLabel}>{l}</Text><Text style={s.infoValue}>{v}</Text></View>
              ))}
            </Card>

            <Card style={s.infoCard}>
              <Text style={s.infoTitle}>Payment</Text>
              {[['Fee', formatCurrency(student.fee_amount)], ['Paid', formatCurrency(student.amount_paid)], ['Due', formatCurrency(student.due_amount)]].map(([l, v], i) => (
                <View key={i} style={s.infoRow}><Text style={s.infoLabel}>{l}</Text><Text style={[s.infoValue, i === 2 && student.due_amount > 0 && { color: colors.warning }]}>{v}</Text></View>
              ))}
            </Card>

            {student.notes ? <Card style={s.infoCard}><Text style={s.infoTitle}>Notes</Text><Text style={s.noteText}>{student.notes}</Text></Card> : null}

            {paymentHistory.length > 0 && (
              <Card style={s.infoCard}>
                <Text style={s.infoTitle}>Payment History</Text>
                {paymentHistory.map((p, i) => (
                  <View key={i} style={s.infoRow}><Text style={s.infoLabel}>{formatDate(p.payment_date)}</Text><Text style={[s.infoValue, { color: colors.available }]}>{formatCurrency(p.amount)}</Text></View>
                ))}
              </Card>
            )}

            <View style={s.actions}>
              <Button title="Renew" onPress={() => setShowRenew(true)} variant="primary" icon="refresh" style={s.actionBtn} />
              <Button title="Payment" onPress={() => setShowPayment(true)} variant="success" icon="cash" style={s.actionBtn} />
              <Button title="Delete" onPress={handleDelete} variant="danger" icon="trash" style={s.actionBtn} />
            </View>
          </>
        ) : (
          <>
            {/* Edit Mode */}
            <Text style={s.section}>Personal</Text>
            <Input label="Name" value={form.name} onChangeText={v => update('name', v)} required />
            <Input label="Phone" value={form.phone} onChangeText={v => update('phone', v)} keyboardType="phone-pad" />
            <Text style={s.section}>Membership</Text>
            <Input label="Admission Date" value={form.admission_date} onChangeText={v => update('admission_date', v)} />
            <Input label="Duration (Days)" value={form.subscription_days} onChangeText={v => update('subscription_days', v)} keyboardType="number-pad" />
            <Text style={s.section}>Seat</Text>
            <Pressable onPress={() => setShowSeatPicker(!showSeatPicker)}>
              <Input label="Seat" value={form.seat_name || 'Tap to select'} editable={false} pointerEvents="none" />
            </Pressable>
            {showSeatPicker && (
              <View style={s.picker}>
                <View style={{ padding: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderLight }}>
                  <Input
                    placeholder="Search seat..."
                    value={seatSearchQuery}
                    onChangeText={setSeatSearchQuery}
                    leftIcon={<Ionicons name="search" size={16} color={colors.textSecondary} />}
                    containerStyle={{ marginBottom: 0 }}
                    style={{ paddingVertical: spacing.sm }}
                  />
                </View>
                <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                  <Pressable style={s.opt} onPress={() => { update('seat_id',''); update('seat_name',''); setShowSeatPicker(false); setSeatSearchQuery(''); }}><Text style={s.optTxt}>No Seat</Text></Pressable>
                  {filteredSeats.map(seat => <Pressable key={seat.id} style={s.opt} onPress={() => { update('seat_id', String(seat.id)); update('seat_name', seat.seat_name); setShowSeatPicker(false); setSeatSearchQuery(''); }}><Text style={[s.optTxt, form.seat_id === String(seat.id) && { color: colors.primary, fontWeight: '600' }]}>{seat.seat_name}</Text></Pressable>)}
                  {filteredSeats.length === 0 && <Text style={[s.optTxt, { textAlign: 'center', padding: spacing.md, color: colors.textSecondary }]}>No seats found.</Text>}
                </ScrollView>
              </View>
            )}
            <Input label="Locker" value={form.locker_number} onChangeText={v => update('locker_number', v)} />
            <Text style={s.section}>Time</Text>
            <View style={s.row}><View style={s.half}><TimePickerInput label="Start" value={form.start_time} onChangeTime={v => update('start_time', v)} /></View><View style={s.half}><Input label="Hours" value={form.hours_booked} onChangeText={v => update('hours_booked', v)} keyboardType="decimal-pad" /></View></View>
            <Text style={s.section}>Fees</Text>
            <View style={s.row}><View style={s.half}><Input label="Fee (₹)" value={form.fee_amount} onChangeText={v => update('fee_amount', v)} keyboardType="decimal-pad" /></View><View style={s.half}><Input label="Paid (₹)" value={form.amount_paid} onChangeText={v => update('amount_paid', v)} keyboardType="decimal-pad" /></View></View>
            <Input label="Notes" value={form.notes} onChangeText={v => update('notes', v)} multiline />
            <Button title="Save Changes" onPress={handleSave} loading={loading} fullWidth size="lg" icon="checkmark-circle" style={{ marginTop: spacing.xl }} />
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Renewal Modal */}
      <Modal visible={showRenew} onClose={() => setShowRenew(false)} title="Renew Membership">
        <Text style={s.modalDesc}>Current expiry: {formatDate(student.expiry_date)}</Text>
        {[7, 15, 30, 60, 90].map(d => (
          <Button key={d} title={`+ ${d} Days`} onPress={() => handleRenew(d)} variant="outline" fullWidth style={{ marginBottom: spacing.sm }} />
        ))}
        <View style={s.row}><View style={s.half}><Input label="Custom Days" value={customDays} onChangeText={setCustomDays} keyboardType="number-pad" /></View><View style={s.half}><Button title="Apply" onPress={() => { const d = parseInt(customDays); if (d > 0) handleRenew(d); }} variant="primary" style={{ marginTop: 28 }} /></View></View>
      </Modal>

      {/* Payment Modal */}
      <Modal visible={showPayment} onClose={() => setShowPayment(false)} title="Record Payment">
        <Text style={s.modalDesc}>Due: {formatCurrency(student.due_amount)}</Text>
        <Input label="Amount (₹)" value={payAmount} onChangeText={setPayAmount} keyboardType="decimal-pad" required />
        <Input label="Notes" value={payNote} onChangeText={setPayNote} placeholder="Optional" />
        <Button title="Record Payment" onPress={handlePayment} variant="success" fullWidth icon="cash" />
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  back: { padding: spacing.xs },
  headerTitle: { ...typography.h3, color: colors.primary },
  scroll: { padding: spacing.xl },
  profileCard: { alignItems: 'center', paddingVertical: spacing.xxl, backgroundColor: colors.surface, borderRadius: borderRadius.lg, marginBottom: spacing.lg, ...shadows.sm },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primaryFaded, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  avatarText: { fontSize: 26, fontWeight: '700', color: colors.primary },
  name: { ...typography.h2, color: colors.text, marginBottom: 4 },
  phone: { ...typography.body, color: colors.textSecondary },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  infoCard: { marginBottom: spacing.md },
  infoTitle: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing.md },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  infoLabel: { ...typography.caption, color: colors.textSecondary },
  infoValue: { ...typography.bodyBold, color: colors.text },
  noteText: { ...typography.body, color: colors.text, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  actionBtn: { flex: 1 },
  section: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md, marginTop: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  modalDesc: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  picker: { backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, marginTop: -spacing.md, marginBottom: spacing.lg, ...shadows.md },
  opt: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  optTxt: { ...typography.body, color: colors.text },
});
