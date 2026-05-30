// ============================================
// BookNest — Dashboard (Home) Screen
// ============================================

import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../src/constants/layout';
import { StatCard } from '../../src/components/dashboard/StatCard';
import { FAB } from '../../src/components/ui/FAB';
import { getSettings } from '../../src/db/settingsDb';
import { getSeatCounts } from '../../src/db/seatDb';
import { getDashboardStats } from '../../src/db/studentDb';
import { formatCurrency } from '../../src/utils/formatUtils';
import { Settings, DashboardStats } from '../../src/types';

export default function DashboardScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [seatCounts, setSeatCounts] = useState({ total: 0, active: 0, maintenance: 0, disabled: 0 });
  const [stats, setStats] = useState<DashboardStats>({
    totalActiveSeats: 0,
    occupiedSeats: 0,
    availableSeats: 0,
    activeStudents: 0,
    expiringSoon: 0,
    expiredMemberships: 0,
    pendingPayments: 0,
    totalOutstanding: 0,
  });

  const loadData = useCallback(async () => {
    try {
      const s = await getSettings(db);
      setSettings(s);

      const sc = await getSeatCounts(db);
      setSeatCounts(sc);

      const ds = await getDashboardStats(db, s?.expiry_warning_days || 7);

      // Calculate occupied seats (students with active membership assigned to a seat)
      const occupiedResult = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(DISTINCT seat_id) as count FROM students 
         WHERE is_active = 1 AND seat_id IS NOT NULL AND expiry_date >= date('now')`
      );
      const occupied = occupiedResult?.count || 0;

      setStats({
        totalActiveSeats: sc.active,
        occupiedSeats: occupied,
        availableSeats: Math.max(0, sc.active - occupied),
        activeStudents: ds.activeStudents || 0,
        expiringSoon: ds.expiringSoon || 0,
        expiredMemberships: ds.expiredMemberships || 0,
        pendingPayments: ds.pendingPayments || 0,
        totalOutstanding: ds.totalOutstanding || 0,
      });
    } catch (e) {
      console.error('Dashboard load error:', e);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const fabActions = [
    {
      icon: 'person-add' as const,
      label: 'Add Student',
      onPress: () => router.push('/students/add'),
      color: colors.primary,
    },
    {
      icon: 'add-circle' as const,
      label: 'Add Seat',
      onPress: () => router.push('/seats/add'),
      color: colors.available,
    },
    {
      icon: 'card' as const,
      label: 'Payments',
      onPress: () => router.push('/more/payments'),
      color: colors.accent,
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back 👋</Text>
            <Text style={styles.libraryName}>{settings?.library_name || 'BookNest'}</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="library" size={28} color={colors.primary} />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Seat Overview */}
          <Text style={styles.sectionTitle}>Seat Overview</Text>
          <View style={styles.statsRow}>
            <StatCard
              title="Total Seats"
              value={stats.totalActiveSeats}
              icon="grid"
              color={colors.primary}
              bgColor={colors.primaryFaded}
              style={styles.statCardHalf}
            />
            <View style={{ width: spacing.md }} />
            <StatCard
              title="Occupied"
              value={stats.occupiedSeats}
              icon="person"
              color={colors.occupied}
              bgColor={colors.occupiedLight}
              style={styles.statCardHalf}
            />
          </View>

          <View style={styles.statsRow}>
            <StatCard
              title="Available"
              value={stats.availableSeats}
              icon="checkmark-circle"
              color={colors.available}
              bgColor={colors.availableLight}
              style={styles.statCardHalf}
              onPress={() => router.push('/seats/availability')}
            />
            <View style={{ width: spacing.md }} />
            <StatCard
              title="Students"
              value={stats.activeStudents}
              icon="people"
              color={colors.accent}
              bgColor={colors.accentLight}
              style={styles.statCardHalf}
              onPress={() => router.push('/students')}
            />
          </View>

          {/* Alerts Overview */}
          <Text style={styles.sectionTitle}>Alerts</Text>
          <View style={styles.statsRow}>
            <StatCard
              title="Expiring Soon"
              value={stats.expiringSoon}
              icon="warning"
              color={colors.expiringSoon}
              bgColor={colors.expiringSoonLight}
              subtitle={`Within ${settings?.expiry_warning_days || 7} days`}
              style={styles.statCardHalf}
              onPress={() => router.push('/alerts')}
            />
            <View style={{ width: spacing.md }} />
            <StatCard
              title="Expired"
              value={stats.expiredMemberships}
              icon="alert-circle"
              color={colors.expired}
              bgColor={colors.expiredLight}
              style={styles.statCardHalf}
              onPress={() => router.push('/alerts')}
            />
          </View>

          {/* Financial Overview */}
          <Text style={styles.sectionTitle}>Financials</Text>
          <View style={styles.statsRow}>
            <StatCard
              title="Pending"
              value={stats.pendingPayments}
              icon="time"
              color={colors.warning}
              bgColor={colors.warningLight}
              subtitle="Payments"
              style={styles.statCardHalf}
              onPress={() => router.push('/more/payments')}
            />
            <View style={{ width: spacing.md }} />
            <StatCard
              title="Outstanding"
              value={formatCurrency(stats.totalOutstanding)}
              icon="cash"
              color={colors.rupee}
              bgColor={colors.successLight}
              subtitle="Total Dues"
              style={styles.statCardHalf}
              onPress={() => router.push('/more/payments')}
            />
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            {[
              { icon: 'map', label: 'Seat Map', route: '/seats/map', color: colors.primary },
              { icon: 'search', label: 'Availability', route: '/seats/availability', color: colors.available },
              { icon: 'calendar', label: 'Forecast', route: '/seats/forecast', color: colors.accent },
              { icon: 'bar-chart', label: 'Reports', route: '/more/reports', color: colors.warning },
            ].map((action, i) => (
              <View key={i} style={styles.quickActionWrapper}>
                <StatCard
                  title=""
                  value=""
                  icon={action.icon as any}
                  color={action.color}
                  bgColor={`${action.color}15`}
                  onPress={() => router.push(action.route as any)}
                  style={styles.quickActionCard}
                />
                <Text style={styles.quickActionLabel}>{action.label}</Text>
              </View>
            ))}
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        <FAB actions={fabActions} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  greeting: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  libraryName: {
    ...typography.h2,
    color: colors.primary,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.captionBold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  statCardHalf: {
    flex: 1,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  quickActionWrapper: {
    width: '22%',
    alignItems: 'center',
  },
  quickActionCard: {
    width: '100%',
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
  },
  quickActionLabel: {
    ...typography.small,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
});
