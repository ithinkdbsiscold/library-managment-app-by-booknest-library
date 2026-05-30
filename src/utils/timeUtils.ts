// ============================================
// BookNest — Time Utility Functions
// ============================================

/**
 * Parse a time string "HH:MM" into minutes from midnight
 */
export function timeToMinutes(time: string): number {
  if (!time) return 0;
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Convert minutes from midnight to "HH:MM" format
 */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Format time to 12-hour format: "6:00 AM"
 */
export function formatTime12h(time: string): string {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Calculate end time from start time + hours booked
 */
export function calculateEndTime(startTime: string, hoursBooked: number): string {
  if (!startTime || !hoursBooked) return '';
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = startMinutes + (hoursBooked * 60);
  return minutesToTime(endMinutes);
}

/**
 * Calculate available-from time: end time + buffer
 */
export function calculateAvailableFrom(endTime: string, bufferMinutes: number): string {
  if (!endTime) return '';
  const endMinutes = timeToMinutes(endTime);
  return minutesToTime(endMinutes + bufferMinutes);
}

/**
 * Check if two time ranges overlap
 * Range 1: start1 to end1
 * Range 2: start2 to end2
 */
export function timeRangesOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);
  return s1 < e2 && s2 < e1;
}

/**
 * Check if a seat is occupied during a given time range
 * Considers buffer time
 */
export function isSeatOccupied(
  studentStartTime: string,
  studentEndTime: string,
  bufferMinutes: number,
  queryStartTime: string,
  queryEndTime: string
): boolean {
  if (!studentStartTime || !studentEndTime) return false;

  const studentStart = timeToMinutes(studentStartTime);
  const studentEndWithBuffer = timeToMinutes(studentEndTime) + bufferMinutes;
  const queryStart = timeToMinutes(queryStartTime);
  const queryEnd = timeToMinutes(queryEndTime);

  return queryStart < studentEndWithBuffer && studentStart < queryEnd;
}

/**
 * Get current time as HH:MM
 */
export function getCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}
