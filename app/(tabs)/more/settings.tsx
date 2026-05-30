import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography } from '../../../src/constants/layout';
import { Input } from '../../../src/components/ui/Input';
import { TimePickerInput } from '../../../src/components/ui/TimePickerInput';
import { Button } from '../../../src/components/ui/Button';
import { getSettings, saveSettings } from '../../../src/db/settingsDb';
import { getExpiringTomorrow } from '../../../src/db/studentDb';
import { syncTotalSeats } from '../../../src/db/seatDb';
import { scheduleDailyNotification } from '../../../src/utils/notificationUtils';
import { Settings } from '../../../src/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    library_name: '', total_seats: '', buffer_time: '',
    expiry_warning_days: '', notification_time: '',
  });

  useFocusEffect(useCallback(() => {
    getSettings(db).then(s => {
      if (s) setForm({
        library_name: s.library_name,
        total_seats: String(s.total_seats),
        buffer_time: String(s.buffer_time),
        expiry_warning_days: String(s.expiry_warning_days),
        notification_time: s.notification_time,
      });
    });
  }, [db]));

  const update = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    setLoading(true);
    try {
      await saveSettings(db, {
        library_name: form.library_name,
        total_seats: parseInt(form.total_seats) || 50,
        buffer_time: parseInt(form.buffer_time) || 60,
        expiry_warning_days: parseInt(form.expiry_warning_days) || 7,
        notification_time: form.notification_time || '09:00',
      });

      // Synchronize the seats table to match the new total seats
      await syncTotalSeats(db, parseInt(form.total_seats) || 50);

      // Reschedule daily notification with updated settings
      try {
        const [hour, minute] = (form.notification_time || '09:00').split(':').map(Number);
        if (!isNaN(hour) && !isNaN(minute)) {
          const expiringTomorrow = await getExpiringTomorrow(db);
          let body = 'Check your dashboard for updates.';
          if (expiringTomorrow.length > 0) {
            body = `${expiringTomorrow.length} membership(s) expire today: ${expiringTomorrow.map(s => s.name).join(', ')}.`;
          }
          await scheduleDailyNotification(
            form.library_name || 'BookNest',
            body,
            hour,
            minute
          );
        }
      } catch (_) {
        // Non-critical if notification scheduling fails
      }

      Alert.alert('Success', 'Settings saved');
    } catch (e: any) { 
      Alert.alert('Error', `Failed to save: ${e.message || JSON.stringify(e)}`); 
      console.error('Settings error:', e);
    }
    finally { setLoading(false); }
  };

  const handleReset = () => {
    Alert.alert(
      'Factory Reset',
      'Are you sure you want to delete all students, seats, and settings? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset App Data', 
          style: 'destructive', 
          onPress: async () => {
            try {
              await db.runAsync('DELETE FROM students');
              await db.runAsync('DELETE FROM seats');
              await db.runAsync('DELETE FROM settings');
              await AsyncStorage.removeItem('booknest_setup_complete');
              
              Alert.alert('Success', 'App data has been reset.');
              router.replace('/setup');
            } catch (e) {
              Alert.alert('Error', 'Failed to reset app data.');
              console.error(e);
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.back}><Ionicons name="arrow-back" size={24} color={colors.primary} /></Pressable>
        <Text style={s.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.section}>Library</Text>
        <Input label="Library Name" value={form.library_name} onChangeText={v => update('library_name', v)} required />
        <Input label="Total Seats" value={form.total_seats} onChangeText={v => update('total_seats', v)} keyboardType="number-pad" helpText="Automatically adds or removes seats to match this number." />

        <Text style={s.section}>Timing</Text>
        <Input label="Buffer Time (Minutes)" value={form.buffer_time} onChangeText={v => update('buffer_time', v)} keyboardType="number-pad" helpText="Gap between students for the same seat" />

        <Text style={s.section}>Notifications</Text>
        <Input label="Expiry Warning (Days)" value={form.expiry_warning_days} onChangeText={v => update('expiry_warning_days', v)} keyboardType="number-pad" helpText="Days before expiry to show warning" />
        <TimePickerInput label="Daily Notification Time" value={form.notification_time} onChangeTime={v => update('notification_time', v)} helpText="24h format, e.g. 09:00" />

        <Button title="Save Settings" onPress={handleSave} loading={loading} fullWidth size="lg" icon="checkmark-circle" style={{ marginTop: spacing.xl }} />
        
        <View style={s.dangerZone}>
          <Text style={s.dangerTitle}>Danger Zone</Text>
          <Text style={s.dangerText}>This will permanently delete all data.</Text>
          <Button title="Factory Reset" onPress={handleReset} variant="outline" style={{ borderColor: colors.error }} textStyle={{ color: colors.error }} icon="warning" />
        </View>

        <View style={s.copyrightContainer}>
          <Text style={s.copyrightText}>BookNest Library</Text>
          <Text style={s.developerText}>Developer: Divy Soni</Text>
          <Text style={s.copyrightYear}>© {new Date().getFullYear()} All Rights Reserved</Text>
        </View>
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
  dangerZone: { marginTop: spacing.xxl * 1.5, padding: spacing.lg, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.errorLight, backgroundColor: colors.surfaceAlt },
  dangerTitle: { ...typography.bodyBold, color: colors.error, marginBottom: spacing.xs },
  dangerText: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.md },
  copyrightContainer: { marginTop: spacing.xxl, marginBottom: spacing.xxl, alignItems: 'center', justifyContent: 'center' },
  copyrightText: { ...typography.bodyBold, color: colors.primary, marginBottom: 2 },
  developerText: { ...typography.caption, color: colors.textSecondary, marginBottom: 4 },
  copyrightYear: { fontSize: 10, color: colors.textLight },
});
