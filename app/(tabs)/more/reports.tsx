import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { Card } from '../../../src/components/ui/Card';
import { Button } from '../../../src/components/ui/Button';
import { getAllStudents, getExpiringStudents, getExpiredStudents, getPendingPaymentStudents } from '../../../src/db/studentDb';
import { getAllSeats, getSeatCounts } from '../../../src/db/seatDb';
import { getTotalRevenue, getRevenueByMonth, getAllPaymentHistory } from '../../../src/db/paymentDb';
import { getSettings } from '../../../src/db/settingsDb';
import { exportStudentsCSV, exportPDF } from '../../../src/utils/exportUtils';
import { formatCurrency } from '../../../src/utils/formatUtils';
import { formatDate } from '../../../src/utils/dateUtils';
import { formatTime12h } from '../../../src/utils/timeUtils';

const reportTypes = [
  { id: 'student', icon: 'people', label: 'Student Report', desc: 'All active students', color: colors.primary },
  { id: 'seat', icon: 'grid', label: 'Seat Occupancy', desc: 'Current seat usage', color: colors.accent },
  { id: 'expiry', icon: 'warning', label: 'Expiry Report', desc: 'Membership status', color: colors.expiringSoon },
  { id: 'payment', icon: 'cash', label: 'Payment Report', desc: 'Dues and payments', color: colors.rupee },
  { id: 'revenue', icon: 'trending-up', label: 'Revenue Report', desc: 'Monthly breakdown', color: colors.available },
];

export default function ReportsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [generating, setGenerating] = useState('');

  const generateReport = async (type: string) => {
    setGenerating(type);
    try {
      switch (type) {
        case 'student': {
          const students = await getAllStudents(db);
          await exportStudentsCSV(students);
          break;
        }
        case 'seat': {
          const seats = await getAllSeats(db);
          const counts = await getSeatCounts(db);
          const rows = seats.map(s => `<tr><td>${s.seat_name}</td><td>${s.status}</td></tr>`).join('');
          await exportPDF('Seat Occupancy Report', `
            <p>Total: ${counts.total} | Active: ${counts.active} | Maintenance: ${counts.maintenance} | Disabled: ${counts.disabled}</p>
            <table><tr><th>Seat</th><th>Status</th></tr>${rows}</table>`);
          break;
        }
        case 'expiry': {
          const settings = await getSettings(db);
          const expiring = await getExpiringStudents(db, settings?.expiry_warning_days || 7);
          const expired = await getExpiredStudents(db);
          const rows1 = expiring.map(s => `<tr><td>${s.name}</td><td>${s.seat_name || '-'}</td><td>${formatDate(s.expiry_date)}</td><td style="color:orange">Expiring</td></tr>`).join('');
          const rows2 = expired.map(s => `<tr><td>${s.name}</td><td>${s.seat_name || '-'}</td><td>${formatDate(s.expiry_date)}</td><td style="color:red">Expired</td></tr>`).join('');
          await exportPDF('Membership Expiry Report', `
            <h2>Expiring Soon (${expiring.length})</h2>
            <table><tr><th>Name</th><th>Seat</th><th>Expiry</th><th>Status</th></tr>${rows1}</table>
            <h2>Expired (${expired.length})</h2>
            <table><tr><th>Name</th><th>Seat</th><th>Expiry</th><th>Status</th></tr>${rows2}</table>`);
          break;
        }
        case 'payment': {
          const pending = await getPendingPaymentStudents(db);
          const totalDue = pending.reduce((a, s) => a + s.due_amount, 0);
          const rows = pending.map(s => `<tr><td>${s.name}</td><td>${s.seat_name || '-'}</td><td>${formatCurrency(s.fee_amount)}</td><td>${formatCurrency(s.amount_paid)}</td><td style="color:red">${formatCurrency(s.due_amount)}</td></tr>`).join('');
          await exportPDF('Payment Report', `
            <p>Total Outstanding: <strong>${formatCurrency(totalDue)}</strong></p>
            <table><tr><th>Name</th><th>Seat</th><th>Fee</th><th>Paid</th><th>Due</th></tr>${rows}</table>`);
          break;
        }
        case 'revenue': {
          const total = await getTotalRevenue(db);
          const monthly = await getRevenueByMonth(db);
          const rows = monthly.map(m => `<tr><td>${m.month}</td><td>${formatCurrency(m.total)}</td></tr>`).join('');
          await exportPDF('Revenue Report', `
            <p>Total Revenue: <strong>${formatCurrency(total)}</strong></p>
            <h2>Monthly Breakdown</h2>
            <table><tr><th>Month</th><th>Revenue</th></tr>${rows}</table>`);
          break;
        }
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to generate report');
      console.error(e);
    } finally {
      setGenerating('');
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={s.headerTitle}>Reports</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.desc}>Generate and export reports for your library data.</Text>
        {reportTypes.map(rt => (
          <Card key={rt.id} style={s.card} onPress={() => generateReport(rt.id)}>
            <View style={s.cardRow}>
              <View style={[s.icon, { backgroundColor: `${rt.color}15` }]}><Ionicons name={rt.icon as any} size={24} color={rt.color} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>{rt.label}</Text>
                <Text style={s.cardDesc}>{rt.desc}</Text>
              </View>
              {generating === rt.id ? <Text style={s.genTxt}>Generating...</Text> : <Ionicons name="download-outline" size={22} color={colors.textLight} />}
            </View>
          </Card>
        ))}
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
  desc: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg, lineHeight: 22 },
  card: { marginBottom: spacing.md },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: spacing.lg },
  label: { ...typography.bodyBold, color: colors.text },
  cardDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  genTxt: { ...typography.small, color: colors.primary },
});
