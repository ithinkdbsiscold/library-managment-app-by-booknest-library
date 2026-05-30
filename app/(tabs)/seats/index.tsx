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
import { getAllSeats, searchSeats, deleteSeat, updateSeatStatus } from '../../../src/db/seatDb';
import { Seat } from '../../../src/types';
import { getSeatStatusLabel } from '../../../src/utils/formatUtils';

export default function SeatListScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const res = search.trim() ? await searchSeats(db, search.trim()) : await getAllSeats(db);
    setSeats(res);
  }, [db, search]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const statusBadge = (s: string) => {
    if (s === 'active') return <Badge label="Active" variant="success" />;
    if (s === 'maintenance') return <Badge label="Maintenance" variant="info" />;
    return <Badge label="Disabled" variant="default" />;
  };

  const handleStatusChange = (seat: Seat, newStatus: string) => {
    Alert.alert('Change Status', `Set ${seat.seat_name} to ${getSeatStatusLabel(newStatus)}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => { await updateSeatStatus(db, seat.id, newStatus); load(); } },
    ]);
  };

  const handleDelete = (seat: Seat) => {
    Alert.alert('Delete Seat', `Delete ${seat.seat_name}? Students assigned to this seat will be unassigned.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteSeat(db, seat.id); load(); } },
    ]);
  };

  const renderSeat = ({ item }: { item: Seat }) => (
    <Pressable style={[st.card, { borderLeftColor: item.status === 'active' ? colors.available : item.status === 'maintenance' ? colors.maintenance : colors.disabled, borderLeftWidth: 3 }]} onPress={() => router.push(`/seats/${item.id}`)}>
      <View style={st.cardHeader}>
        <View style={st.seatIcon}><Ionicons name="grid" size={20} color={item.status === 'active' ? colors.available : colors.disabled} /></View>
        <View style={{ flex: 1 }}><Text style={st.seatName}>{item.seat_name}</Text></View>
        {statusBadge(item.status)}
      </View>
      <View style={st.cardActions}>
        {item.status !== 'active' && <Pressable style={st.actBtn} onPress={() => handleStatusChange(item, 'active')}><Ionicons name="checkmark-circle-outline" size={16} color={colors.available} /><Text style={[st.actTxt, { color: colors.available }]}>Enable</Text></Pressable>}
        {item.status !== 'disabled' && <Pressable style={st.actBtn} onPress={() => handleStatusChange(item, 'disabled')}><Ionicons name="close-circle-outline" size={16} color={colors.disabled} /><Text style={[st.actTxt, { color: colors.disabled }]}>Disable</Text></Pressable>}
        {item.status !== 'maintenance' && <Pressable style={st.actBtn} onPress={() => handleStatusChange(item, 'maintenance')}><Ionicons name="build-outline" size={16} color={colors.maintenance} /><Text style={[st.actTxt, { color: colors.maintenance }]}>Maint.</Text></Pressable>}
        <Pressable style={st.actBtn} onPress={() => handleDelete(item)}><Ionicons name="trash-outline" size={16} color={colors.error} /><Text style={[st.actTxt, { color: colors.error }]}>Delete</Text></Pressable>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.header}>
        <Text style={st.title}>Seats</Text>
        <View style={st.headerBtns}>
          <Pressable onPress={() => router.push('/seats/map')} style={st.hBtn}><Ionicons name="map-outline" size={22} color={colors.primary} /></Pressable>
          <Text style={st.count}>{seats.length} seats</Text>
        </View>
      </View>
      <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md }}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search seats..." />
      </View>
      <FlatList data={seats} renderItem={renderSeat} keyExtractor={i => String(i.id)} contentContainerStyle={st.list}
        ListEmptyComponent={<EmptyState icon="grid-outline" title="No Seats" message="Add seats to get started." actionLabel="Add Seats" onAction={() => router.push('/seats/add')} />} />
      <FAB actions={[
        { icon: 'add-circle', label: 'Add Seats', onPress: () => router.push('/seats/add'), color: colors.primary },
        { icon: 'map', label: 'Seat Map', onPress: () => router.push('/seats/map'), color: colors.accent },
        { icon: 'time', label: 'Availability Checker', onPress: () => router.push('/seats/availability'), color: colors.occupied },
        { icon: 'search', label: 'Forecast', onPress: () => router.push('/seats/forecast'), color: colors.available },
      ]} />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  title: { ...typography.h2, color: colors.primary },
  headerBtns: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  hBtn: { padding: spacing.xs },
  count: { ...typography.caption, color: colors.textSecondary },
  list: { padding: spacing.xl, paddingTop: 0, paddingBottom: 100 },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadows.sm },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  seatIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  seatName: { ...typography.bodyBold, color: colors.text },
  cardActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderLight },
  actBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  actTxt: { fontSize: 11, fontWeight: '600' },
});
