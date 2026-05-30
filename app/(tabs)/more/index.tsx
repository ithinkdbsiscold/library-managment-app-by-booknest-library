import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../../../src/constants/layout';

const menuItems = [
  { icon: 'cash-outline', label: 'Payments', desc: 'Manage fees & dues', route: '/more/payments', color: colors.rupee },
  { icon: 'bar-chart-outline', label: 'Reports', desc: 'Generate reports', route: '/more/reports', color: colors.accent },
  { icon: 'settings-outline', label: 'Settings', desc: 'Library configuration', route: '/more/settings', color: colors.primary },
  { icon: 'cloud-download-outline', label: 'Backup & Restore', desc: 'Export & import data', route: '/more/backup', color: colors.maintenance },
];

export default function MoreScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}><Text style={s.title}>More</Text></View>
      <ScrollView contentContainerStyle={s.scroll}>
        {menuItems.map((item, i) => (
          <Pressable key={i} style={({ pressed }) => [s.card, pressed && s.cardPressed]} onPress={() => router.push(item.route as any)}>
            <View style={[s.icon, { backgroundColor: `${item.color}15` }]}><Ionicons name={item.icon as any} size={24} color={item.color} /></View>
            <View style={s.textWrap}><Text style={s.label}>{item.label}</Text><Text style={s.desc}>{item.desc}</Text></View>
            <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
          </Pressable>
        ))}
        <View style={s.footer}>
          <Text style={s.footerTxt}>BookNest Library Manager v1.0</Text>
          <Text style={s.developerText}>Developer: Divy Soni</Text>
          <Text style={s.copyrightYear}>© {new Date().getFullYear()} All Rights Reserved</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  title: { ...typography.h2, color: colors.primary },
  scroll: { padding: spacing.xl },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadows.sm },
  cardPressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: spacing.lg },
  textWrap: { flex: 1 },
  label: { ...typography.bodyBold, color: colors.text },
  desc: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  footer: { alignItems: 'center', marginTop: spacing.xxxl },
  footerTxt: { ...typography.bodyBold, color: colors.primary, marginBottom: 2 },
  developerText: { ...typography.caption, color: colors.textSecondary, marginBottom: 4 },
  copyrightYear: { fontSize: 10, color: colors.textLight },
});
