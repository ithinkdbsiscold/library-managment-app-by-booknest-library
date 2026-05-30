// ============================================
// BookNest — Student List Screen
// ============================================

import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';
import { SearchBar } from '../../../src/components/ui/SearchBar';
import { Badge } from '../../../src/components/ui/Badge';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { FAB } from '../../../src/components/ui/FAB';
import { getAllStudents, searchStudents, deleteStudent } from '../../../src/db/studentDb';
import { Student } from '../../../src/types';
import { formatDate, daysUntilExpiry, getMembershipStatus, getExpiryText } from '../../../src/utils/dateUtils';
import { formatCurrency, getPaymentStatusLabel, formatPhone } from '../../../src/utils/formatUtils';

export default function StudentListScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');

  const loadStudents = useCallback(async () => {
    try {
      if (search.trim()) {
        const results = await searchStudents(db, search.trim());
        setStudents(results);
      } else {
        const all = await getAllStudents(db);
        setStudents(all);
      }
    } catch (e) {
      console.error('Error loading students:', e);
    }
  }, [db, search]);

  useFocusEffect(
    useCallback(() => {
      loadStudents();
    }, [loadStudents])
  );

  const handleDelete = (student: Student) => {
    Alert.alert(
      'Delete Student',
      `Are you sure you want to remove ${student.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteStudent(db, student.id);
            loadStudents();
          },
        },
      ]
    );
  };

  const getMembershipBadge = (expiryDate: string) => {
    const status = getMembershipStatus(expiryDate);
    switch (status) {
      case 'active':
        return <Badge label="Active" variant="success" />;
      case 'expiring_soon':
        return <Badge label="Expiring Soon" variant="warning" />;
      case 'expired':
        return <Badge label="Expired" variant="expired" />;
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge label="Paid" variant="success" />;
      case 'partially_paid':
        return <Badge label="Partial" variant="warning" />;
      case 'pending':
        return <Badge label="Pending" variant="danger" />;
      default:
        return null;
    }
  };

  const renderStudent = ({ item }: { item: Student }) => (
    <Pressable
      style={({ pressed }) => [styles.studentCard, pressed && styles.cardPressed]}
      onPress={() => router.push(`/students/${item.id}`)}
    >
      <View style={styles.studentHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.studentInfo}>
          <Text style={styles.studentName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.studentPhone}>{formatPhone(item.phone)}</Text>
        </View>
        <View style={styles.badgeColumn}>
          {getMembershipBadge(item.expiry_date)}
          <View style={{ height: 4 }} />
          {getPaymentBadge(item.payment_status)}
        </View>
      </View>

      <View style={styles.studentDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="grid-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.detailText}>{item.seat_name || 'No Seat'}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.detailText}>{getExpiryText(item.expiry_date)}</Text>
        </View>
        {item.due_amount > 0 && (
          <View style={styles.detailItem}>
            <Ionicons name="cash-outline" size={14} color={colors.warning} />
            <Text style={[styles.detailText, { color: colors.warning }]}>
              Due: {formatCurrency(item.due_amount)}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.actionRow}>
        <Pressable
          style={styles.actionButton}
          onPress={() => router.push(`/students/${item.id}`)}
        >
          <Ionicons name="eye-outline" size={16} color={colors.primary} />
          <Text style={styles.actionText}>View</Text>
        </Pressable>
        <Pressable
          style={styles.actionButton}
          onPress={() => router.push({ pathname: `/students/${item.id}`, params: { mode: 'edit' } })}
        >
          <Ionicons name="create-outline" size={16} color={colors.primary} />
          <Text style={styles.actionText}>Edit</Text>
        </Pressable>
        <Pressable
          style={styles.actionButton}
          onPress={() => router.push({ pathname: `/students/${item.id}`, params: { mode: 'renew' } })}
        >
          <Ionicons name="refresh-outline" size={16} color={colors.available} />
          <Text style={[styles.actionText, { color: colors.available }]}>Renew</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={() => handleDelete(item)}>
          <Ionicons name="trash-outline" size={16} color={colors.error} />
          <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
        </Pressable>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Students</Text>
          <Text style={styles.count}>{students.length} total</Text>
        </View>

        <View style={styles.searchContainer}>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, phone, or seat..."
          />
        </View>

        <FlatList
          data={students}
          renderItem={renderStudent}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="No Students"
              message={search ? 'No students match your search.' : 'Add your first student to get started.'}
              actionLabel="Add Student"
              onAction={() => router.push('/students/add')}
            />
          }
        />

        <FAB
          actions={[
            { icon: 'person-add', label: 'Add Student', onPress: () => router.push('/students/add'), color: colors.primary },
          ]}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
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
  title: { ...typography.h2, color: colors.primary },
  count: { ...typography.caption, color: colors.textSecondary },
  searchContainer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  listContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 100 },
  studentCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  cardPressed: { opacity: 0.95, transform: [{ scale: 0.99 }] },
  studentHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: colors.primary },
  studentInfo: { flex: 1 },
  studentName: { ...typography.bodyBold, color: colors.text },
  studentPhone: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  badgeColumn: { alignItems: 'flex-end' },
  studentDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailText: { ...typography.caption, color: colors.textSecondary },
  actionRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  actionText: { ...typography.small, color: colors.primary, fontWeight: '600' },
});
