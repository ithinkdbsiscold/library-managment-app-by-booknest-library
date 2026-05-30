import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../src/constants/colors';

export default function MoreLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="payments" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="backup" />
    </Stack>
  );
}
