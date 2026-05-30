import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../src/constants/layout';
import { Card } from '../../src/components/ui/Card';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Modal } from '../../src/components/ui/Modal';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { getExpiringStudents, getExpiredStudents, getExpiringTomorrow, getPendingPaymentStudents, renewMembership } from '../../src/db/studentDb';
import { getSettings } from '../../src/db/settingsDb';
import { Student } from '../../src/types';
import { formatDate, getExpiryText, daysUntilExpiry } from '../../src/utils/dateUtils';
import { formatCurrency, formatPhone } from '../../src/utils/formatUtils';

export default function AlertsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [tomorrow, setTomorrow] = useState<Student[]>([]);
  const [expiring, setExpiring] = useState<Student[]>([]);
  const [expired, setExpired] = useState<Student[]>([]);
  const [pending, setPending] = useState<Student[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showRenew, setShowRenew] = useState(false);
  const [renewTarget, setRenewTarget] = useState<Student | null>(null);

  const load = useCallback(async () => {
    const s = await getSettings(db);
    const warn = s?.expiry_warning_days || 7;
    setTomorrow(await getExpiringTomorrow(db));
    setExpiring(await getExpiringStudents(db, warn));
    setExpired(await getExpiredStudents(db));
    setPending(await getPendingPaymentStudents(db));
  }, [db]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleQuickRenew = async (days: number) => {
    if (!renewTarget) return;
    await renewMembership(db, renewTarget.id, days);
    setShowRenew(false); setRenewTarget(null);
    load();
  };

  const openRenew = (s: Student) => { setRenewTarget(s); setShowRenew(true); };

  const hasAlerts = tomorrow.length + expiring.length + expired.length + pending.length > 0;

  const renderStudentAlert = (s: Student, type: 'expiry' | 'payment') => (
    <Card key={s.id} style={st.alertCard}>
      <View style={st.alertRow}>
        <View style={st.alertAvatar}><Text style={st.alertAvatarTxt}>{s.name.charAt(0)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={st.alertName}>{s.name}</Text>
          <Text style={st.alertMeta}>{s.seat_name || 'No Seat'} • {formatPhone(s.phone)}</Text>
          <Text style={[st.alertDetail, { color: type === 'expiry' ? colors.warning : colors.occupied }]}>
            {type === 'expiry' ? getExpiryText(s.expiry_date) : `Due: ${formatCurrency(s.due_amount)}`}
          </Text>
        </View>
        <View style={st.alertActions}>
          {type === 'expiry' && <Pressable style={st.alertBtn} onPress={() => openRenew(s)}><Ionicons name="refresh" size={18} color={colors.primary} /></Pressable>}
          <Pressable style={st.alertBtn} onPress={() => router.push(`/students/${s.id}`)}><Ionicons name="eye" size={18} color={colors.textSecondary} /></Pressable>
        </View>
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.header}>
        <Text style={st.title}>Alerts</Text>
        <Text style={st.count}>{tomorrow.length + expiring.length + expired.length + pending.length} total</Text>
      </View>
      <ScrollView contentContainerStyle={st.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}>
        {!hasAlerts ? (
          <EmptyState icon="checkmark-circle-outline" title="All Clear!" message="No alerts right now. Everything is up to date." />
        ) : (
          <>
            {tomorrow.length > 0 && (<>
              <View style={st.sectionRow}><Ionicons name="alert-circle" size={18} color={colors.occupied} /><Text style={[st.section, { color: colors.occupied }]}>Expiring Tomorrow ({tomorrow.length})</Text></View>
              {tomorrow.map(s => renderStudentAlert(s, 'expiry'))}
            </>)}
            {expiring.length > 0 && (<>
              <View style={st.sectionRow}><Ionicons name="warning" size={18} color={colors.expiringSoon} /><Text style={[st.section, { color: colors.expiringSoon }]}>Expiring Soon ({expiring.length})</Text></View>
              {expiring.map(s => renderStudentAlert(s, 'expiry'))}
            </>)}
            {expired.length > 0 && (<>
              <View style={st.sectionRow}><Ionicons name="close-circle" size={18} color={colors.expired} /><Text style={[st.section, { color: colors.expired }]}>Expired ({expired.length})</Text></View>
              {expired.map(s => renderStudentAlert(s, 'expiry'))}
            </>)}
            {pending.length > 0 && (<>
              <View style={st.sectionRow}><Ionicons name="cash" size={18} color={colors.warning} /><Text style={[st.section, { color: colors.warning }]}>Pending Payments ({pending.length})</Text></View>
              {pending.map(s => renderStudentAlert(s, 'payment'))}
            </>)}
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={showRenew} onClose={() => setShowRenew(false)} title={`Renew: ${renewTarget?.name || ''}`}>
        {renewTarget && <Text style={st.renewMeta}>Current expiry: {formatDate(renewTarget.expiry_date)}</Text>}
        {[7, 15, 30, 60, 90].map(d => (
          <Button key={d} title={`+ ${d} Days`} onPress={() => handleQuickRenew(d)} variant="outline" fullWidth style={{ marginBottom: spacing.sm }} />
        ))}
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  title: { ...typography.h2, color: colors.primary },
  count: { ...typography.caption, color: colors.textSecondary },
  scroll: { padding: spacing.xl },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.md },
  section: { ...typography.captionBold, textTransform: 'uppercase', letterSpacing: 0.5 },
  alertCard: { marginBottom: spacing.sm },
  alertRow: { flexDirection: 'row', alignItems: 'center' },
  alertAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryFaded, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  alertAvatarTxt: { fontSize: 16, fontWeight: '700', color: colors.primary },
  alertName: { ...typography.bodyBold, color: colors.text },
  alertMeta: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  alertDetail: { ...typography.captionBold, marginTop: 4 },
  alertActions: { flexDirection: 'row', gap: spacing.sm },
  alertBtn: { padding: spacing.xs },
  renewMeta: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
});
