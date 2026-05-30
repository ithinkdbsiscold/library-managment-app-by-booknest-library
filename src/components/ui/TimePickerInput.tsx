// ============================================
// BookNest — Time Picker Input Component
// ============================================

import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, ViewStyle } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { borderRadius, spacing, typography } from '../../constants/layout';

interface TimePickerInputProps {
  label?: string;
  value: string; // HH:MM format
  onChangeTime: (time: string) => void;
  error?: string;
  helpText?: string;
  containerStyle?: ViewStyle;
  required?: boolean;
}

export function TimePickerInput({
  label,
  value,
  onChangeTime,
  error,
  helpText,
  containerStyle,
  required = false,
}: TimePickerInputProps) {
  const [show, setShow] = useState(false);

  // Parse "HH:MM" to Date object
  const getDateFromValue = () => {
    const d = new Date();
    if (!value) {
      d.setHours(9, 0, 0, 0); // Default 09:00 if empty
      return d;
    }
    const [h, m] = value.split(':').map(Number);
    if (!isNaN(h) && !isNaN(m)) {
      d.setHours(h, m, 0, 0);
    }
    return d;
  };

  const handlePress = () => {
    setShow(true);
  };

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS !== 'ios') {
      setShow(false);
    }
    
    if (selectedDate) {
      const h = String(selectedDate.getHours()).padStart(2, '0');
      const m = String(selectedDate.getMinutes()).padStart(2, '0');
      onChangeTime(`${h}:${m}`);
    }
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={styles.label}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
      )}
      
      <Pressable 
        style={({ pressed }) => [
          styles.inputWrapper, 
          error ? styles.inputError : undefined,
          pressed && Platform.OS !== 'ios' ? styles.pressed : undefined
        ]}
        onPress={handlePress}
      >
        <Text style={[styles.input, !value && styles.placeholder]}>
          {value || 'Select Time'}
        </Text>
        <View style={styles.rightElement}>
          <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
        </View>
      </Pressable>
      
      {error && <Text style={styles.errorText}>{error}</Text>}
      {helpText && !error && <Text style={styles.helpText}>{helpText}</Text>}

      {show && (
        <DateTimePicker
          value={getDateFromValue()}
          mode="time"
          is24Hour={true}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.captionBold,
    color: colors.text,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  required: {
    color: colors.error,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 52,
  },
  inputError: {
    borderColor: colors.error,
  },
  pressed: {
    opacity: 0.7,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  placeholder: {
    color: colors.textLight,
  },
  rightElement: {
    paddingRight: spacing.md,
  },
  errorText: {
    ...typography.small,
    color: colors.error,
    marginTop: spacing.xs,
  },
  helpText: {
    ...typography.small,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});
