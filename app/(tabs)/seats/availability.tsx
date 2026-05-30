import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { Input } from '../../../src/components/ui/Input';
import { TimePickerInput } from '../../../src/components/ui/TimePickerInput';
import { Button } from '../../../src/components/ui/Button';
import { Badge } from '../../../src/components/ui/Badge';
import { Card } from '../../../src/components/ui/Card';
import { getActiveSeats } from '../../../src/db/seatDb';
import { getSettings } from '../../../src/db/settingsDb';
import { Seat, Student } from '../../../src/types';
import { isSeatOccupied, calculateAvailableFrom, formatTime12h } from '../../../src/utils/timeUtils';
import { getMembershipStatus } from '../../../src/utils/dateUtils';

type SeatResult = { seat: Seat; student?: Student; occupied: boolean; availableFrom?: string };

export default function AvailabilityScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [fromTime, setFromTime] = useState('06:00');
  const [toTime, setToTime] = useState('12:00');
  const [results, setResults] = useState<SeatResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [bufferTime, setBufferTime] = useState(60);

  useFocusEffect(useCallback(() => {
    getSettings(db).then(s => setBufferTime(s?.buffer_time || 60));
  }, [db]));

  const handleSearch = async () => {
    const seats = await getActiveSeats(db);
    const res: SeatResult[] = [];
    for (const seat of seats) {
      const student = await db.getFirstAsync<Student>(
        `SELECT s.*, se.seat_name FROM students s LEFT JOIN seats se ON s.seat_id = se.id WHERE s.seat_id = ? AND s.is_active = 1 AND s.expiry_date >= date('now')`,
        [seat.id]
      );
      if (!student || !student.start_time || !student.end_time) {
        res.push({ seat, occupied: false });
      } else {
        const occ = isSeatOccupied(student.start_time, student.end_time, bufferTime, fromTime, toTime);
        const avail = calculateAvailableFrom(student.end_time, bufferTime);
        res.push({ seat, student, occupied: occ, availableFrom: avail });
      }
    }
    setResults(res);
    setSearched(true);
  };

  const occupied = results.filter(r => r.occupied);
  const available = results.filter(r => !r.occupied);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={s.headerTitle}>Availability Checker</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll}>
        <Card style={s.searchCard}>
          <Text style={s.section}>Search Time Range</Text>
          <View style={s.row}>
            <View style={s.half}><TimePickerInput label="From" value={fromTime} onChangeTime={setFromTime} helpText="24h format" /></View>
            <View style={s.half}><TimePickerInput label="To" value={toTime} onChangeTime={setToTime} helpText="24h format" /></View>
          </View>
          <Button title="Check Availability" onPress={handleSearch} fullWidth icon="search" />
        </Card>

        {searched && (
          <>
            {/* Summary */}
            <View style={s.summaryRow}>
              <View style={[s.summaryCard, { backgroundColor: colors.availableLight }]}>
                <Text style={[s.summaryNum, { color: colors.available }]}>{available.length}</Text>
                <Text style={s.summaryLabel}>Available</Text>
              </View>
              <View style={[s.summaryCard, { backgroundColor: colors.occupiedLight }]}>
                <Text style={[s.summaryNum, { color: colors.occupied }]}>{occupied.length}</Text>
                <Text style={s.summaryLabel}>Occupied</Text>
              </View>
            </View>

            {/* Available Seats */}
            {available.length > 0 && (<>
              <Text style={s.section}>Available Seats</Text>
              {available.map((r, i) => (
                <Card key={i} style={[s.resultCard, { borderLeftColor: colors.available, borderLeftWidth: 3 }]}>
                  <View style={s.resultRow}><Text style={s.resultSeat}>{r.seat.seat_name}</Text><Badge label="Available" variant="success" /></View>
                </Card>
              ))}
            </>)}

            {/* Occupied Seats */}
            {occupied.length > 0 && (<>
              <Text style={s.section}>Occupied Seats</Text>
              {occupied.map((r, i) => (
                <Card key={i} style={[s.resultCard, { borderLeftColor: colors.occupied, borderLeftWidth: 3 }]}>
                  <View style={s.resultRow}>
                    <View><Text style={s.resultSeat}>{r.seat.seat_name}</Text><Text style={s.resultStudent}>{r.student?.name}</Text></View>
                    <Badge label="Occupied" variant="danger" />
                  </View>
                  <View style={s.resultMeta}>
                    <Text style={s.metaTxt}>Until: {formatTime12h(r.student?.end_time || '')}</Text>
                    <Text style={s.metaTxt}>Available: {formatTime12h(r.availableFrom || '')}</Text>
                  </View>
                </Card>
              ))}
            </>)}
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
  searchCard: { marginBottom: spacing.lg },
  section: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md, marginTop: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  summaryRow: { flexDirection: 'row', gap: spacing.md },
  summaryCard: { flex: 1, borderRadius: borderRadius.lg, padding: spacing.lg, alignItems: 'center' },
  summaryNum: { fontSize: 32, fontWeight: '800' },
  summaryLabel: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  resultCard: { marginBottom: spacing.sm },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultSeat: { ...typography.bodyBold, color: colors.text },
  resultStudent: { ...typography.caption, color: colors.textSecondary },
  resultMeta: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderLight },
  metaTxt: { ...typography.caption, color: colors.textSecondary },
});
