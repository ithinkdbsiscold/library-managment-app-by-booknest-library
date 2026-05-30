import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { Input } from '../../../src/components/ui/Input';
import { TimePickerInput } from '../../../src/components/ui/TimePickerInput';
import { Button } from '../../../src/components/ui/Button';
import { Card } from '../../../src/components/ui/Card';
import { getActiveSeats } from '../../../src/db/seatDb';
import { getSettings } from '../../../src/db/settingsDb';
import { Seat, Student } from '../../../src/types';
import { isSeatOccupied, timeToMinutes, minutesToTime, formatTime12h } from '../../../src/utils/timeUtils';

type ForecastData = {
  total: number;
  occupied: number;
  available: number;
  occupancyPercent: number;
  availablePercent: number;
  availableSeats: Seat[];
};

type TimeBlock = {
  label: string;
  start: string;
  end: string;
  available: number;
};

export default function ForecastScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [fromTime, setFromTime] = useState('10:00');
  const [toTime, setToTime] = useState('12:00');
  const [loading, setLoading] = useState(false);
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [bufferTime, setBufferTime] = useState(60);
  
  const [smartForecasts, setSmartForecasts] = useState<TimeBlock[]>([]);
  const [bestTime, setBestTime] = useState<TimeBlock | null>(null);

  useFocusEffect(useCallback(() => {
    getSettings(db).then(s => setBufferTime(s?.buffer_time || 60));
  }, [db]));

  const calculateAvailability = async (start: string, end: string, activeSeats: Seat[]): Promise<{ occupied: number, availableSeats: Seat[] }> => {
    const availableSeats: Seat[] = [];
    let occupiedCount = 0;
    
    for (const seat of activeSeats) {
      const student = await db.getFirstAsync<Student>(
        `SELECT s.* FROM students s WHERE s.seat_id = ? AND s.is_active = 1 AND s.expiry_date >= date('now')`,
        [seat.id]
      );
      if (!student || !student.start_time || !student.end_time) {
        availableSeats.push(seat);
      } else {
        const occ = isSeatOccupied(student.start_time, student.end_time, bufferTime, start, end);
        if (occ) {
          occupiedCount++;
        } else {
          availableSeats.push(seat);
        }
      }
    }
    return { occupied: occupiedCount, availableSeats };
  };

  const generateSmartForecasts = async (activeSeats: Seat[]) => {
    const blocks = [
      { start: '10:00', end: '12:00', label: '10:00 AM - 12:00 PM', available: 0 },
      { start: '12:00', end: '14:00', label: '12:00 PM - 2:00 PM', available: 0 },
      { start: '14:00', end: '16:00', label: '2:00 PM - 4:00 PM', available: 0 },
    ];
    
    for (const block of blocks) {
      const res = await calculateAvailability(block.start, block.end, activeSeats);
      block.available = res.availableSeats.length;
    }
    setSmartForecasts(blocks);

    // Calculate Best Time to Visit (Scan 2-hour blocks from 06:00 to 20:00)
    let bestBlock: TimeBlock | null = null;
    let maxAvail = -1;

    for (let m = 360; m <= 1200; m += 60) { // 6:00 AM to 8:00 PM starts
      const sStart = minutesToTime(m);
      const sEnd = minutesToTime(m + 120); // 2 hour block
      const res = await calculateAvailability(sStart, sEnd, activeSeats);
      if (res.availableSeats.length > maxAvail) {
        maxAvail = res.availableSeats.length;
        bestBlock = { 
          start: sStart, 
          end: sEnd, 
          label: `${formatTime12h(sStart)} - ${formatTime12h(sEnd)}`, 
          available: maxAvail 
        };
      }
    }
    setBestTime(bestBlock);
  };

  const handleSearch = async () => {
    if (!fromTime || !toTime) return;
    setLoading(true);
    try {
      const activeSeats = await getActiveSeats(db);
      const res = await calculateAvailability(fromTime, toTime, activeSeats);
      
      const total = activeSeats.length;
      const occPercent = total > 0 ? Math.round((res.occupied / total) * 100) : 0;
      const availPercent = total > 0 ? 100 - occPercent : 0;

      setForecast({
        total: total,
        occupied: res.occupied,
        available: res.availableSeats.length,
        occupancyPercent: occPercent,
        availablePercent: availPercent,
        availableSeats: res.availableSeats,
      });

      await generateSmartForecasts(activeSeats);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text style={s.headerTitle}>Seat Forecast</Text>
        <View style={{ width: 40 }} />
      </View>
      
      <ScrollView contentContainerStyle={s.scroll}>
        <Card style={s.searchCard}>
          <Text style={s.sectionTitle}>Check Availability Range</Text>
          <View style={s.row}>
            <View style={s.half}><TimePickerInput label="Start Time" value={fromTime} onChangeTime={setFromTime} helpText="24h format" /></View>
            <View style={s.half}><TimePickerInput label="End Time" value={toTime} onChangeTime={setToTime} helpText="24h format" /></View>
          </View>
          <Button title="Check Availability" onPress={handleSearch} fullWidth icon="search" loading={loading} />
        </Card>

        {forecast && (
          <>
            {/* Summary */}
            <View style={s.summaryContainer}>
              <View style={s.summaryItem}>
                <Text style={s.summaryNum}>{forecast.total}</Text>
                <Text style={s.summaryLabel}>Total Seats</Text>
              </View>
              <View style={[s.summaryItem, { borderRightWidth: 0 }]}>
                <Text style={[s.summaryNum, { color: colors.available }]}>{forecast.available}</Text>
                <Text style={s.summaryLabel}>Available</Text>
              </View>
            </View>

            {/* Occupancy Percentage */}
            <Card style={s.card}>
              <Text style={s.cardTitle}>Occupancy Forecast</Text>
              <View style={s.progressRow}>
                <View style={[s.progressBar, { backgroundColor: colors.available, flex: forecast.availablePercent || 1 }]} />
                <View style={[s.progressBar, { backgroundColor: colors.occupied, flex: forecast.occupancyPercent || 0 }]} />
              </View>
              <View style={s.progressLabels}>
                <Text style={[s.pLabel, { color: colors.available }]}>{forecast.availablePercent}% Available</Text>
                <Text style={[s.pLabel, { color: colors.occupied }]}>{forecast.occupancyPercent}% Occupied</Text>
              </View>
            </Card>

            {/* Best Time To Visit */}
            {bestTime && (
              <Card style={[s.card, { backgroundColor: colors.availableLight, borderColor: colors.available, borderWidth: 1 }]}>
                <View style={s.bestTimeHeader}>
                  <Ionicons name="star" size={20} color={colors.available} />
                  <Text style={[s.cardTitle, { color: colors.available, marginBottom: 0 }]}>Best Time to Visit</Text>
                </View>
                <Text style={s.bestTimeText}>Highest availability: {bestTime.label}</Text>
                <Text style={[s.bestTimeText, { fontWeight: 'bold' }]}>({bestTime.available} seats free)</Text>
              </Card>
            )}

            {/* Available Seats List */}
            <Card style={s.card}>
              <Text style={s.cardTitle}>Available Seats List</Text>
              {forecast.availableSeats.length === 0 ? (
                <Text style={s.noSeats}>No seats available in this period.</Text>
              ) : (
                <View style={s.seatGrid}>
                  {forecast.availableSeats.map(seat => (
                    <View key={seat.id} style={s.seatTag}>
                      <Ionicons name="checkmark-circle" size={16} color={colors.available} />
                      <Text style={s.seatTagText}>{seat.seat_name}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Card>

            {/* Smart Forecast Cards */}
            <Text style={s.sectionTitle}>Smart Forecasts</Text>
            {smartForecasts.map((block, idx) => (
              <Card key={idx} style={s.smartCard}>
                <Text style={s.smartTime}>{block.label}</Text>
                <View style={s.smartAvailRow}>
                  <Ionicons name="people-outline" size={18} color={block.available > 0 ? colors.available : colors.occupied} />
                  <Text style={[s.smartAvail, { color: block.available > 0 ? colors.available : colors.occupied }]}>
                    {block.available} Seats Available
                  </Text>
                </View>
              </Card>
            ))}
          </>
        )}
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
  searchCard: { marginBottom: spacing.xl },
  sectionTitle: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.md, marginTop: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  summaryContainer: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.lg, marginBottom: spacing.lg, ...shadows.sm },
  summaryItem: { flex: 1, alignItems: 'center', borderRightWidth: 1, borderRightColor: colors.borderLight },
  summaryNum: { fontSize: 28, fontWeight: '800', color: colors.text },
  summaryLabel: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  card: { marginBottom: spacing.lg },
  cardTitle: { ...typography.h4, color: colors.primary, marginBottom: spacing.md },
  progressRow: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', marginBottom: spacing.sm },
  progressBar: { height: '100%' },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  pLabel: { ...typography.captionBold },
  seatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  seatTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.background, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: borderRadius.sm, borderWidth: 1, borderColor: colors.borderLight },
  seatTagText: { ...typography.bodyBold, color: colors.text },
  noSeats: { ...typography.body, color: colors.textSecondary, fontStyle: 'italic' },
  smartCard: { marginBottom: spacing.sm, paddingVertical: spacing.md },
  smartTime: { ...typography.bodyBold, color: colors.text, marginBottom: spacing.xs },
  smartAvailRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smartAvail: { ...typography.body, fontWeight: '600' },
  bestTimeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.xs },
  bestTimeText: { ...typography.body, color: colors.text, lineHeight: 22 },
});
