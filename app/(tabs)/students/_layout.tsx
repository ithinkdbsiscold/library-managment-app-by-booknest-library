// ============================================
// BookNest — Students Stack Layout
// ============================================

import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../src/constants/colors';

export default function StudentsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
