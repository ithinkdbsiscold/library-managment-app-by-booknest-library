import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { Input } from '../../../src/components/ui/Input';
import { TimePickerInput } from '../../../src/components/ui/TimePickerInput';
import { Button } from '../../../src/components/ui/Button';
import { Modal } from '../../../src/components/ui/Modal';
import { getAllSeats } from '../../../src/db/seatDb';
import { getSettings } from '../../../src/db/settingsDb';
import { Seat, Student } from '../../../src/types';
import { formatTime12h, calculateAvailableFrom, isSeatOccupied, getCurrentTime } from '../../../src/utils/timeUtils';
import { formatDate, getMembershipStatus, getExpiryText } from '../../../src/utils/dateUtils';
import { formatCurrency, formatPhone, getPaymentStatusLabel } from '../../../src/utils/formatUtils';

const SCREEN_W = Dimensions.get('window').width;
const COLS = 4;
const GAP = 8;
const CARD_W = (SCREEN_W - spacing.xl * 2 - GAP * (COLS - 1)) / COLS;

type SeatWithStudent = Seat & { student?: Student; gridStatus: 'available' | 'occupied' | 'available_soon' | 'maintenance' | 'disabled' };

export default function SeatMapScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [seats, setSeats] = useState<SeatWithStudent[]>([]);
  const [selected, setSelected] = useState<SeatWithStudent | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [bufferTime, setBufferTime] = useState(60);

  const [mode, setMode] = useState<'live' | 'forecast'>('live');
  const [fromTime, setFromTime] = useState('10:00');
  const [toTime, setToTime] = useState('12:00');

  const load = useCallback(async () => {
    const settings = await getSettings(db);
    const bt = settings?.buffer_time || 60;
    setBufferTime(bt);
    const allSeats = await getAllSeats(db);
    const now = getCurrentTime();
    
    const queryStart = mode === 'live' ? now : fromTime;
    const queryEnd = mode === 'live' ? now : toTime;

    const enriched: SeatWithStudent[] = [];

    for (const seat of allSeats) {
      if (seat.status !== 'active') {
        enriched.push({ ...seat, gridStatus: seat.status as any });
        continue;
      }
      const student = await db.getFirstAsync<Student>(
        `SELECT s.*, se.seat_name FROM students s LEFT JOIN seats se ON s.seat_id = se.id WHERE s.seat_id = ? AND s.is_active = 1 AND s.expiry_date >= date('now')`,
        [seat.id]
      );
      if (!student || !student.start_time || !student.end_time) {
        enriched.push({ ...seat, student: student || undefined, gridStatus: 'available' });
      } else {
        const occupied = isSeatOccupied(student.start_time, student.end_time, bt, queryStart, queryEnd);
        
        // "Available Soon" only makes sense in live mode
        let gridStatus: 'available' | 'occupied' | 'available_soon' = 'available';
        
        if (occupied) {
          gridStatus = 'occupied';
        } else if (mode === 'live') {
          const endWithBuffer = calculateAvailableFrom(student.end_time, bt);
          const soonThreshold = 60; // within 60 min
          const endMin = parseInt(endWithBuffer.split(':')[0]) * 60 + parseInt(endWithBuffer.split(':')[1]);
          const nowMin = parseInt(now.split(':')[0]) * 60 + parseInt(now.split(':')[1]);
          const isSoon = endMin > nowMin && (endMin - nowMin) <= soonThreshold;
          if (isSoon) gridStatus = 'available_soon';
        }

        enriched.push({ ...seat, student, gridStatus });
      }
    }
    setSeats(enriched);
  }, [db, mode, fromTime, toTime]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const getColor = (status: string) => {
    switch (status) {
      case 'available': return colors.available;
      case 'occupied': return colors.occupied;
      case 'available_soon': return colors.expiringSoon;
      case 'maintenance': return colors.maintenance;
      case 'disabled': return colors.disabled;
      default: return colors.disabled;
    }
  };

  const getBg = (status: string) => {
    switch (status) {
      case 'available': return colors.availableLight;
      case 'occupied': return colors.occupiedLight;
      case 'available_soon': return colors.expiringSoonLight;
      case 'maintenance': return colors.maintenanceLight;
      case 'disabled': return colors.disabledLight;
      default: return colors.disabledLight;
    }
  };

  const handleTap = (seat: SeatWithStudent) => {
    setSelected(seat);
    setShowModal(true);
  };

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.header}>
        <Pressable onPress={() => router.back()} style={st.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={st.headerTitle}>Seat Map</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Mode Toggle */}
      <View style={st.modeContainer}>
        <View style={st.modeRow}>
          <Pressable style={[st.modeBtn, mode === 'live' && st.modeBtnActive]} onPress={() => setMode('live')}>
            <Ionicons name="radio-button-on" size={16} color={mode === 'live' ? colors.textWhite : colors.primary} />
            <Text style={[st.modeTxt, mode === 'live' && st.modeTxtActive]}>Live Now</Text>
          </Pressable>
          <Pressable style={[st.modeBtn, mode === 'forecast' && st.modeBtnActive]} onPress={() => setMode('forecast')}>
            <Ionicons name="calendar" size={16} color={mode === 'forecast' ? colors.textWhite : colors.primary} />
            <Text style={[st.modeTxt, mode === 'forecast' && st.modeTxtActive]}>Custom Time</Text>
          </Pressable>
        </View>

        {mode === 'forecast' && (
          <View style={st.timeRow}>
            <View style={st.timeInput}><TimePickerInput label="Start" value={fromTime} onChangeTime={setFromTime} /></View>
            <View style={st.timeInput}><TimePickerInput label="End" value={toTime} onChangeTime={setToTime} /></View>
            <Pressable style={st.applyBtn} onPress={load}>
              <Ionicons name="search" size={20} color={colors.textWhite} />
            </Pressable>
          </View>
        )}
      </View>

      {/* Legend */}
      <View style={st.legend}>
        {[['Available', colors.available], ['Occupied', colors.occupied], ['Soon', colors.expiringSoon], ['Maint.', colors.maintenance], ['Disabled', colors.disabled]].map(([l, c]) => (
          <View key={l as string} style={st.legendItem}><View style={[st.legendDot, { backgroundColor: c as string }]} /><Text style={st.legendTxt}>{l as string}</Text></View>
        ))}
      </View>

      <ScrollView contentContainerStyle={st.grid}>
        <View style={st.gridWrap}>
          {seats.map(seat => (
            <Pressable key={seat.id} style={[st.seatCard, { backgroundColor: getBg(seat.gridStatus), borderColor: getColor(seat.gridStatus) }]} onPress={() => handleTap(seat)}>
              <Text style={[st.seatLabel, { color: getColor(seat.gridStatus) }]} numberOfLines={1}>{seat.seat_name}</Text>
              {seat.student && <Text style={st.seatStudent} numberOfLines={1}>{seat.student.name}</Text>}
              <View style={[st.seatDot, { backgroundColor: getColor(seat.gridStatus) }]} />
            </Pressable>
          ))}
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Seat Detail Modal */}
      <Modal visible={showModal} onClose={() => setShowModal(false)} title={selected?.seat_name || 'Seat'}>
        {selected && (
          <View>
            <View style={st.modalStatus}><View style={[st.modalDot, { backgroundColor: getColor(selected.gridStatus) }]} /><Text style={[st.modalStatusTxt, { color: getColor(selected.gridStatus) }]}>{selected.gridStatus.replace('_', ' ').toUpperCase()}</Text></View>
            {selected.student ? (
              <View>
                {[['Student', selected.student.name], ['Phone', formatPhone(selected.student.phone)],
                  ['Occupied Until', formatTime12h(selected.student.end_time)],
                  ['Available From', formatTime12h(calculateAvailableFrom(selected.student.end_time, bufferTime))],
                  ['Membership', getExpiryText(selected.student.expiry_date)],
                  ['Payment', getPaymentStatusLabel(selected.student.payment_status)],
                  ['Locker', selected.student.locker_number || 'None'],
                ].map(([l, v], i) => (
                  <View key={i} style={st.modalRow}><Text style={st.modalLabel}>{l}</Text><Text style={st.modalVal}>{v}</Text></View>
                ))}
              </View>
            ) : (
              <Text style={st.noStudent}>{selected.status === 'active' ? 'No student assigned' : `Seat is ${selected.status}`}</Text>
            )}
          </View>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  back: { padding: spacing.xs },
  headerTitle: { ...typography.h3, color: colors.primary },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendTxt: { fontSize: 10, color: colors.textSecondary, fontWeight: '600' },
  grid: { padding: spacing.xl },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  seatCard: { width: CARD_W, height: CARD_W, borderRadius: borderRadius.md, borderWidth: 1.5, padding: spacing.sm, justifyContent: 'center', alignItems: 'center' },
  seatLabel: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  seatStudent: { fontSize: 9, color: colors.textSecondary, marginTop: 2, textAlign: 'center' },
  seatDot: { width: 6, height: 6, borderRadius: 3, marginTop: 4 },
  modalStatus: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  modalDot: { width: 12, height: 12, borderRadius: 6 },
  modalStatusTxt: { ...typography.bodyBold, textTransform: 'capitalize' },
  modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  modalLabel: { ...typography.caption, color: colors.textSecondary },
  modalVal: { ...typography.bodyBold, color: colors.text },
  noStudent: { ...typography.body, color: colors.textSecondary, textAlign: 'center', paddingVertical: spacing.xxl },
  modeContainer: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, backgroundColor: colors.surface },
  modeRow: { flexDirection: 'row', gap: spacing.md },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: spacing.sm, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.primary },
  modeBtnActive: { backgroundColor: colors.primary },
  modeTxt: { ...typography.bodyBold, color: colors.primary, fontSize: 13 },
  modeTxtActive: { color: colors.textWhite },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  timeInput: { flex: 1 },
  applyBtn: { width: 44, height: 44, borderRadius: borderRadius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
});
