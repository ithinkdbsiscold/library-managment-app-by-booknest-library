// ============================================
// BookNest — Date Utility Functions
// ============================================

/**
 * Format date string to readable format: "15 Jun 2026"
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Format date for display: "15/06/2026"
 */
export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

/**
 * Get ISO date string from Date object: "2026-06-15"
 */
export function toISODateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Calculate expiry date: admission + days
 */
export function calculateExpiryDate(admissionDate: string, days: number): string {
  const date = new Date(admissionDate);
  date.setDate(date.getDate() + days);
  return toISODateString(date);
}

/**
 * Calculate days remaining until expiry
 */
export function daysUntilExpiry(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  const diffTime = expiry.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Check membership status based on expiry
 */
export function getMembershipStatus(expiryDate: string, warningDays: number = 7): 'active' | 'expiring_soon' | 'expired' {
  const days = daysUntilExpiry(expiryDate);
  if (days < 0) return 'expired';
  if (days <= warningDays) return 'expiring_soon';
  return 'active';
}

/**
 * Get human-readable expiry text
 */
export function getExpiryText(expiryDate: string): string {
  const days = daysUntilExpiry(expiryDate);
  if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} ago`;
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Expires tomorrow';
  return `Expires in ${days} days`;
}

/**
 * Get today's date as ISO string
 */
export function getTodayISO(): string {
  return toISODateString(new Date());
}
