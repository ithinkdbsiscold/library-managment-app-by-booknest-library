// ============================================
// BookNest — Badge Component
// ============================================

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../constants/colors';
import { borderRadius, spacing } from '../../constants/layout';

interface BadgeProps {
  label: string;
  variant?: 'success' | 'danger' | 'warning' | 'info' | 'default' | 'expired';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

const variantColors = {
  success: { bg: colors.availableLight, text: colors.available },
  danger: { bg: colors.occupiedLight, text: colors.occupied },
  warning: { bg: colors.expiringSoonLight, text: colors.warning },
  info: { bg: colors.infoLight, text: colors.info },
  default: { bg: colors.disabledLight, text: colors.disabled },
  expired: { bg: colors.expiredLight, text: colors.expired },
};

export function Badge({ label, variant = 'default', size = 'sm', style }: BadgeProps) {
  const colorSet = variantColors[variant];
  
  return (
    <View style={[
      styles.badge,
      { backgroundColor: colorSet.bg },
      size === 'md' && styles.badgeMd,
      style,
    ]}>
      <Text style={[
        styles.text,
        { color: colorSet.text },
        size === 'md' && styles.textMd,
      ]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  badgeMd: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  textMd: {
    fontSize: 13,
  },
});
