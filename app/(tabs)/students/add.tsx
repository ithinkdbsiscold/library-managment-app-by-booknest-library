import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { Input } from '../../../src/components/ui/Input';
import { TimePickerInput } from '../../../src/components/ui/TimePickerInput';
import { Button } from '../../../src/components/ui/Button';
import { Card } from '../../../src/components/ui/Card';
import { addStudent } from '../../../src/db/studentDb';
import { getActiveSeats } from '../../../src/db/seatDb';
import { Seat } from '../../../src/types';
import { calculateExpiryDate, formatDate, getTodayISO } from '../../../src/utils/dateUtils';
import { calculateEndTime, formatTime12h } from '../../../src/utils/timeUtils';
import { formatCurrency } from '../../../src/utils/formatUtils';

export default function AddStudentScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [showSeatPicker, setShowSeatPicker] = useState(false);
  const [seatSearchQuery, setSeatSearchQuery] = useState('');
  const [form, setForm] = useState({
    name: '', phone: '', admission_date: getTodayISO(),
    subscription_days: '30', seat_id: '', seat_name: '',
    locker_number: '', fee_amount: '', amount_paid: '',
    start_time: '06:00', hours_booked: '6', notes: '',
  });

  useEffect(() => { getActiveSeats(db).then(setSeats); }, []);

  const filteredSeats = seats.filter(s => s.seat_name.toLowerCase().includes(seatSearchQuery.toLowerCase()));

  const update = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const expiryDate = form.admission_date && form.subscription_days
    ? calculateExpiryDate(form.admission_date, parseInt(form.subscription_days) || 0) : '';
  const endTime = form.start_time && form.hours_booked
    ? calculateEndTime(form.start_time, parseFloat(form.hours_booked) || 0) : '';
  const fee = parseFloat(form.fee_amount) || 0;
  const paid = parseFloat(form.amount_paid) || 0;
  const due = Math.max(0, fee - paid);
  const pStatus = due <= 0 && fee > 0 ? 'paid' : paid > 0 ? 'partially_paid' : 'pending';

  const handleSave = async () => {
    if (!form.name.trim()) return Alert.alert('Error', 'Student name is required');
    if (!form.phone.trim()) return Alert.alert('Error', 'Phone number is required');
    setLoading(true);
    try {
      await addStudent(db, {
        name: form.name.trim(), phone: form.phone.trim(),
        admission_date: form.admission_date,
        subscription_days: parseInt(form.subscription_days) || 30,
        expiry_date: expiryDate,
        seat_id: form.seat_id ? parseInt(form.seat_id) : null,
        locker_number: form.locker_number.trim(),
        fee_amount: fee, amount_paid: paid, due_amount: due,
        payment_status: pStatus, start_time: form.start_time,
        hours_booked: parseFloat(form.hours_booked) || 0,
        end_time: endTime, notes: form.notes.trim(),
      });
      router.back();
    } catch (e: any) { 
      Alert.alert('Error', `Failed to add student: ${e.message || JSON.stringify(e)}`); 
      console.error('Add student error:', e);
    }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text style={s.headerTitle}>Add Student</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <Text style={s.section}>Personal Information</Text>
        <Input label="Student Name" value={form.name} onChangeText={v => update('name', v)} placeholder="Full name" required />
        <Input label="Phone Number" value={form.phone} onChangeText={v => update('phone', v)} placeholder="Phone" keyboardType="phone-pad" required />

        <Text style={s.section}>Membership</Text>
        <Input label="Admission Date" value={form.admission_date} onChangeText={v => update('admission_date', v)} placeholder="YYYY-MM-DD" helpText="Format: YYYY-MM-DD" />
        <Input label="Duration (Days)" value={form.subscription_days} onChangeText={v => update('subscription_days', v)} placeholder="30" keyboardType="number-pad" />
        {expiryDate ? <Card style={s.calc}><View style={s.calcRow}><Ionicons name="calendar" size={18} color={colors.available} /><Text style={s.calcLabel}>Expiry:</Text><Text style={s.calcVal}>{formatDate(expiryDate)}</Text></View></Card> : null}

        <Text style={s.section}>Seat & Locker</Text>
        <Pressable onPress={() => setShowSeatPicker(!showSeatPicker)}>
          <Input label="Seat" value={form.seat_name || 'Tap to select'} editable={false} pointerEvents="none" rightElement={<Ionicons name="chevron-down" size={18} color={colors.textSecondary} />} />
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
            <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              <Pressable style={s.opt} onPress={() => { update('seat_id',''); update('seat_name',''); setShowSeatPicker(false); setSeatSearchQuery(''); }}>
                <Text style={s.optTxt}>No Seat</Text>
              </Pressable>
              {filteredSeats.map(seat => (
                <Pressable key={seat.id} style={[s.opt, form.seat_id === String(seat.id) && s.optSel]} onPress={() => { update('seat_id', String(seat.id)); update('seat_name', seat.seat_name); setShowSeatPicker(false); setSeatSearchQuery(''); }}>
                  <Text style={[s.optTxt, form.seat_id === String(seat.id) && { color: colors.primary, fontWeight: '600' }]}>{seat.seat_name}</Text>
                </Pressable>
              ))}
              {filteredSeats.length === 0 && (
                <Text style={[s.optTxt, { textAlign: 'center', padding: spacing.md, color: colors.textSecondary }]}>No seats found.</Text>
              )}
            </ScrollView>
          </View>
        )}
        <Input label="Locker Number" value={form.locker_number} onChangeText={v => update('locker_number', v)} placeholder="Optional" />

        <Text style={s.section}>Time Slot</Text>
        <View style={s.row}>
          <View style={s.half}><TimePickerInput label="Start Time" value={form.start_time} onChangeTime={v => update('start_time', v)} helpText="24h format" /></View>
          <View style={s.half}><Input label="Hours" value={form.hours_booked} onChangeText={v => update('hours_booked', v)} placeholder="6" keyboardType="decimal-pad" /></View>
        </View>
        {endTime ? <Card style={s.calc}><View style={s.calcRow}><Ionicons name="time" size={18} color={colors.accent} /><Text style={s.calcLabel}>End Time:</Text><Text style={s.calcVal}>{formatTime12h(endTime)}</Text></View></Card> : null}

        <Text style={s.section}>Fee Details</Text>
        <View style={s.row}>
          <View style={s.half}><Input label="Fee (₹)" value={form.fee_amount} onChangeText={v => update('fee_amount', v)} placeholder="0" keyboardType="decimal-pad" /></View>
          <View style={s.half}><Input label="Paid (₹)" value={form.amount_paid} onChangeText={v => update('amount_paid', v)} placeholder="0" keyboardType="decimal-pad" /></View>
        </View>
        {fee > 0 && <Card style={s.calc}><View style={s.calcRow}><Ionicons name="cash" size={18} color={due > 0 ? colors.warning : colors.available} /><Text style={s.calcLabel}>Due:</Text><Text style={[s.calcVal, { color: due > 0 ? colors.warning : colors.available }]}>{formatCurrency(due)}</Text></View></Card>}

        <Text style={s.section}>Notes</Text>
        <Input value={form.notes} onChangeText={v => update('notes', v)} placeholder="Additional notes..." multiline numberOfLines={3} />
        <Button title="Add Student" onPress={handleSave} loading={loading} fullWidth size="lg" icon="checkmark-circle" style={{ marginTop: spacing.xl }} />
        <View style={{ height: 40 }} />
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
  section: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md, marginTop: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  calc: { backgroundColor: colors.surfaceAlt, padding: spacing.md, marginBottom: spacing.md, borderLeftWidth: 3, borderLeftColor: colors.primary },
  calcRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  calcLabel: { ...typography.captionBold, color: colors.textSecondary },
  calcVal: { ...typography.bodyBold, color: colors.primary },
  picker: { backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, marginTop: -spacing.md, marginBottom: spacing.lg, ...shadows.md },
  opt: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  optSel: { backgroundColor: colors.primaryFaded },
  optTxt: { ...typography.body, color: colors.text },
});
