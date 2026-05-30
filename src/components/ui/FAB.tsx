// ============================================
// BookNest — Floating Action Button
// ============================================

import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Animated } from 'react-native';
import { colors } from '../../constants/colors';
import { borderRadius, spacing, typography, shadows } from '../../constants/layout';
import { Ionicons } from '@expo/vector-icons';

interface FABAction {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  color?: string;
}

interface FABProps {
  actions: FABAction[];
}

export function FAB({ actions }: FABProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => setIsOpen(!isOpen);

  return (
    <View style={styles.container}>
      {isOpen && (
        <>
          <Pressable style={styles.backdrop} onPress={toggleMenu} />
          <View style={styles.actionsContainer}>
            {actions.map((action, index) => (
              <Pressable
                key={index}
                style={styles.actionItem}
                onPress={() => {
                  setIsOpen(false);
                  action.onPress();
                }}
              >
                <Text style={styles.actionLabel}>{action.label}</Text>
                <View style={[styles.actionIcon, { backgroundColor: action.color || colors.primaryLight }]}>
                  <Ionicons name={action.icon} size={20} color={colors.textWhite} />
                </View>
              </Pressable>
            ))}
          </View>
        </>
      )}
      <Pressable
        style={({ pressed }) => [
          styles.fab,
          pressed && styles.fabPressed,
          isOpen && styles.fabOpen,
        ]}
        onPress={toggleMenu}
      >
        <Ionicons
          name={isOpen ? 'close' : 'add'}
          size={28}
          color={colors.textWhite}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    alignItems: 'flex-end',
    zIndex: 100,
  },
  backdrop: {
    position: 'absolute',
    top: -2000,
    left: -2000,
    right: -16,
    bottom: -16,
    width: 5000,
    height: 5000,
  },
  actionsContainer: {
    marginBottom: spacing.md,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  actionLabel: {
    ...typography.captionBold,
    color: colors.text,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    marginRight: spacing.sm,
    ...shadows.md,
    overflow: 'hidden',
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  fabPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.95 }],
  },
  fabOpen: {
    backgroundColor: colors.primaryDark,
  },
});
