import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { Card } from '../../../src/components/ui/Card';
import { Button } from '../../../src/components/ui/Button';
import { getAllStudents } from '../../../src/db/studentDb';
import { getAllSeats } from '../../../src/db/seatDb';
import { getAllPaymentHistory } from '../../../src/db/paymentDb';
import { exportStudentsCSV, exportJSONBackup, exportPDF } from '../../../src/utils/exportUtils';
import { exportDatabaseFile, pickAndRestoreBackup } from '../../../src/utils/backupUtils';

export default function BackupScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [loading, setLoading] = useState('');

  const handleExport = async (type: string) => {
    setLoading(type);
    try {
      switch (type) {
        case 'csv': {
          const students = await getAllStudents(db);
          await exportStudentsCSV(students);
          break;
        }
        case 'pdf': {
          const students = await getAllStudents(db);
          const rows = students.map(s => `<tr><td>${s.name}</td><td>${s.phone}</td><td>${s.seat_name || '-'}</td><td>${s.expiry_date}</td><td>${s.payment_status}</td></tr>`).join('');
          await exportPDF('BookNest Full Export', `<table><tr><th>Name</th><th>Phone</th><th>Seat</th><th>Expiry</th><th>Status</th></tr>${rows}</table>`);
          break;
        }
        case 'json': {
          const students = await getAllStudents(db);
          const seats = await getAllSeats(db);
          const payments = await getAllPaymentHistory(db);
          await exportJSONBackup(students, seats, payments);
          break;
        }
        case 'sqlite': {
          await exportDatabaseFile();
          break;
        }
      }
    } catch (e) {
      Alert.alert('Error', `Failed to export: ${e}`);
    } finally {
      setLoading('');
    }
  };

  const exportItems = [
    { id: 'csv', icon: 'document-text', label: 'Export CSV', desc: 'Student data as spreadsheet', color: colors.available },
    { id: 'pdf', icon: 'document', label: 'Export PDF', desc: 'Formatted PDF report', color: colors.occupied },
    { id: 'json', icon: 'code-slash', label: 'JSON Backup', desc: 'Full data backup as JSON', color: colors.accent },
    { id: 'sqlite', icon: 'server', label: 'Database Backup', desc: 'Export raw SQLite file', color: colors.primary },
  ];

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={s.headerTitle}>Backup & Export</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.section}>Export Data</Text>
        <Text style={s.desc}>Export your library data in various formats. Files will be shared using your device's share sheet.</Text>

        {exportItems.map(item => (
          <Card key={item.id} style={s.card} onPress={() => handleExport(item.id)}>
            <View style={s.cardRow}>
              <View style={[s.icon, { backgroundColor: `${item.color}15` }]}>
                <Ionicons name={item.icon as any} size={24} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>{item.label}</Text>
                <Text style={s.cardDesc}>{item.desc}</Text>
              </View>
              {loading === item.id ? (
                <Text style={s.loadingTxt}>Exporting...</Text>
              ) : (
                <Ionicons name="share-outline" size={20} color={colors.textLight} />
              )}
            </View>
          </Card>
        ))}

        <Text style={s.section}>Restore</Text>
        <Text style={s.desc}>Import a previously exported database file to restore all data.</Text>

        <Card style={[s.card, { borderLeftWidth: 3, borderLeftColor: colors.warning }]}>
          <View style={s.cardRow}>
            <Ionicons name="warning" size={22} color={colors.warning} />
            <Text style={[s.restoreNote, { flex: 1, marginLeft: spacing.md }]}>
              Restore will replace all existing data. Backup current data first. App restart required after restore.
            </Text>
          </View>
        </Card>

        <Button
          title="Restore from Backup File"
          icon="download-outline"
          variant="outline"
          onPress={async () => {
            Alert.alert(
              'Restore Database',
              'This will replace ALL current data with the backup. You should export a backup first. After restore, restart the app.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Restore',
                  style: 'destructive',
                  onPress: async () => {
                    setLoading('restore');
                    try {
                      await pickAndRestoreBackup();
                      Alert.alert('Success', 'Database restored. Please restart the app to load the restored data.');
                    } catch (e) {
                      Alert.alert('Error', `Failed to restore: ${e}`);
                    } finally {
                      setLoading('');
                    }
                  },
                },
              ]
            );
          }}
          loading={loading === 'restore'}
          style={{ marginTop: spacing.md }}
        />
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
  section: { ...typography.captionBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.sm, marginTop: spacing.lg },
  desc: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg, lineHeight: 22 },
  card: { marginBottom: spacing.md },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: spacing.lg },
  label: { ...typography.bodyBold, color: colors.text },
  cardDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  loadingTxt: { ...typography.small, color: colors.primary },
  restoreNote: { ...typography.caption, color: colors.warning, lineHeight: 18 },
});
