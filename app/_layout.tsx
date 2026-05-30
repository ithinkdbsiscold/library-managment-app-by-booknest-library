// ============================================
// BookNest — Root Layout
// ============================================

import React, { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet, LogBox, DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { migrateDb } from '../src/db/schema';
import { colors } from '../src/constants/colors';
import { getSettings } from '../src/db/settingsDb';
import { getExpiringTomorrow } from '../src/db/studentDb';
import { requestNotificationPermissions, scheduleDailyNotification } from '../src/utils/notificationUtils';

const SETUP_COMPLETE_KEY = 'booknest_setup_complete';

function RootNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const [setupComplete, setSetupComplete] = useState(false);
  const router = useRouter();
  const segments = useSegments();
  const db = useSQLiteContext();

  useEffect(() => {
    checkSetup();
    const sub = DeviceEventEmitter.addListener('setup_finished', () => {
      setSetupComplete(true);
    });
    return () => sub.remove();
  }, []);

  // Schedule daily notification based on settings when setup is complete
  useEffect(() => {
    if (!setupComplete) return;
    scheduleNotifications();
  }, [setupComplete]);

  async function scheduleNotifications() {
    try {
      const settings = await getSettings(db);
      if (!settings || !settings.notification_time) return;

      // Parse notification time (HH:MM format)
      const [hour, minute] = settings.notification_time.split(':').map(Number);
      if (isNaN(hour) || isNaN(minute)) return;

      // Get expiring tomorrow students to build notification body
      const expiringTomorrow = await getExpiringTomorrow(db);

      let body = 'Check your dashboard for updates.';
      if (expiringTomorrow.length > 0) {
        body = `${expiringTomorrow.length} membership(s) expire today: ${expiringTomorrow.map(s => s.name).join(', ')}.`;
      }

      await scheduleDailyNotification(
        settings.library_name || 'BookNest',
        body,
        hour,
        minute
      );
    } catch (e) {
      console.error('Failed to schedule notifications:', e);
    }
  }

  useEffect(() => {
    if (isLoading) return;

    const inSetup = segments[0] === 'setup';

    if (!setupComplete && !inSetup) {
      router.replace('/setup');
    } else if (setupComplete && inSetup) {
      router.replace('/(tabs)');
    }
  }, [setupComplete, segments, isLoading]);

  async function checkSetup() {
    try {
      const value = await AsyncStorage.getItem(SETUP_COMPLETE_KEY);
      setSetupComplete(value === 'true');
    } catch (e) {
      console.error('Error checking setup:', e);
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="setup" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    requestNotificationPermissions();
  }, []);

  return (
    <SQLiteProvider databaseName="booknest.db" onInit={migrateDb}>
      <RootNavigator />
    </SQLiteProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
