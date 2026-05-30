// ============================================
// BookNest — Setup Wizard Screen
// ============================================

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../src/constants/colors';
import { spacing, borderRadius, typography, shadows } from '../src/constants/layout';
import { Input } from '../src/components/ui/Input';
import { TimePickerInput } from '../src/components/ui/TimePickerInput';
import { Button } from '../src/components/ui/Button';
import { saveSettings } from '../src/db/settingsDb';
import { syncTotalSeats } from '../src/db/seatDb';

const SETUP_COMPLETE_KEY = 'booknest_setup_complete';

export default function SetupScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    library_name: 'BookNest',
    total_seats: '50',
    buffer_time: '60',
    expiry_warning_days: '7',
    notification_time: '09:00',
  });

  const updateForm = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const steps = [
    {
      title: 'Welcome to BookNest',
      subtitle: "Let's set up your library in just a few steps",
      icon: 'library' as const,
    },
    {
      title: 'Library Details',
      subtitle: 'Name your library and set the number of seats',
      icon: 'business' as const,
    },
    {
      title: 'Preferences',
      subtitle: 'Configure time buffers and notification settings',
      icon: 'settings' as const,
    },
  ];

  const handleComplete = async () => {
    setLoading(true);
    try {
      // Save settings
      await saveSettings(db, {
        library_name: form.library_name,
        total_seats: parseInt(form.total_seats) || 50,
        buffer_time: parseInt(form.buffer_time) || 60,
        expiry_warning_days: parseInt(form.expiry_warning_days) || 7,
        notification_time: form.notification_time,
      });

      // Generate seats synchronously
      const seatCount = parseInt(form.total_seats) || 50;
      await syncTotalSeats(db, seatCount);

      // Mark setup complete
      await AsyncStorage.setItem(SETUP_COMPLETE_KEY, 'true');
      import('react-native').then(({ DeviceEventEmitter }) => {
        DeviceEventEmitter.emit('setup_finished');
      });
      router.replace('/(tabs)');
    } catch (e) {
      console.error('Setup error:', e);
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (step) {
      case 0:
        return (
          <View style={styles.welcomeContainer}>
            <View style={styles.welcomeIconWrapper}>
              <Ionicons name="library" size={64} color={colors.primary} />
            </View>
            <Text style={styles.welcomeTitle}>BookNest</Text>
            <Text style={styles.welcomeSubtitle}>Library Manager</Text>
            <Text style={styles.welcomeDescription}>
              Manage your reading library with ease. Track students, seats, memberships, payments, and more — all completely offline.
            </Text>
            <View style={styles.featureList}>
              {[
                { icon: 'people', text: 'Student Management' },
                { icon: 'grid', text: 'Visual Seat Map' },
                { icon: 'time', text: 'Occupancy Tracking' },
                { icon: 'notifications', text: 'Smart Alerts' },
                { icon: 'card', text: 'Payment Tracking' },
                { icon: 'download', text: 'Export & Backup' },
              ].map((feature, i) => (
                <View key={i} style={styles.featureItem}>
                  <View style={styles.featureIcon}>
                    <Ionicons name={feature.icon as any} size={18} color={colors.primary} />
                  </View>
                  <Text style={styles.featureText}>{feature.text}</Text>
                </View>
              ))}
            </View>
          </View>
        );

      case 1:
        return (
          <View>
            <Input
              label="Library Name"
              value={form.library_name}
              onChangeText={(v) => updateForm('library_name', v)}
              placeholder="e.g. BookNest Reading Library"
              required
            />
            <Input
              label="Total Seats"
              value={form.total_seats}
              onChangeText={(v) => updateForm('total_seats', v)}
              placeholder="e.g. 50"
              keyboardType="number-pad"
              required
              helpText="Seats will be auto-generated (Seat 1, Seat 2, etc.). You can customize them later."
            />
          </View>
        );

      case 2:
        return (
          <View>
            <Input
              label="Buffer Time (Minutes)"
              value={form.buffer_time}
              onChangeText={(v) => updateForm('buffer_time', v)}
              placeholder="e.g. 60"
              keyboardType="number-pad"
              helpText="Gap between students occupying the same seat"
            />
            <Input
              label="Expiry Warning (Days)"
              value={form.expiry_warning_days}
              onChangeText={(v) => updateForm('expiry_warning_days', v)}
              placeholder="e.g. 7"
              keyboardType="number-pad"
              helpText="Get alerts this many days before membership expires"
            />
            <TimePickerInput
              label="Daily Notification Time"
              value={form.notification_time}
              onChangeTime={(v) => updateForm('notification_time', v)}
              helpText="Time for daily summary notification (24h format)"
            />
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            {steps.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.progressDot,
                  i <= step && styles.progressDotActive,
                  i < step && styles.progressDotComplete,
                ]}
              />
            ))}
          </View>

          {/* Step Header */}
          <View style={styles.stepHeader}>
            <View style={[styles.stepIconWrapper, { backgroundColor: colors.primaryFaded }]}>
              <Ionicons name={steps[step].icon as any} size={28} color={colors.primary} />
            </View>
            <Text style={styles.stepTitle}>{steps[step].title}</Text>
            <Text style={styles.stepSubtitle}>{steps[step].subtitle}</Text>
          </View>

          {/* Step Content */}
          <View style={styles.stepContent}>
            {renderStepContent()}
          </View>
        </ScrollView>

        {/* Navigation Buttons */}
        <View style={styles.buttonContainer}>
          {step > 0 && (
            <Button
              title="Back"
              onPress={() => setStep(step - 1)}
              variant="ghost"
              icon="arrow-back"
              style={styles.backButton}
            />
          )}
          <View style={styles.flex} />
          {step < steps.length - 1 ? (
            <Button
              title="Next"
              onPress={() => setStep(step + 1)}
              variant="primary"
              size="lg"
              icon="arrow-forward"
            />
          ) : (
            <Button
              title="Get Started"
              onPress={handleComplete}
              variant="primary"
              size="lg"
              icon="checkmark-circle"
              loading={loading}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.xl,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
    marginTop: spacing.md,
  },
  progressDot: {
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  progressDotActive: {
    backgroundColor: colors.primary,
    width: 48,
  },
  progressDotComplete: {
    backgroundColor: colors.primaryLight,
    width: 32,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  stepIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  stepTitle: {
    ...typography.h1,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  stepSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  stepContent: {
    flex: 1,
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.surface,
  },
  backButton: {
    marginRight: spacing.md,
  },
  // Welcome screen styles
  welcomeContainer: {
    alignItems: 'center',
  },
  welcomeIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  welcomeTitle: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -1,
  },
  welcomeSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
  welcomeDescription: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  featureList: {
    width: '100%',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  featureText: {
    ...typography.bodyBold,
    color: colors.text,
  },
});
