// ============================================
// BookNest — Format Utility Functions
// ============================================

/**
 * Format currency with ₹ symbol
 */
export function formatCurrency(amount: number): string {
  if (amount === 0) return '₹0';
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/**
 * Format phone number for display
 */
export function formatPhone(phone: string): string {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

/**
 * Get payment status label
 */
export function getPaymentStatusLabel(status: string): string {
  switch (status) {
    case 'paid': return 'Paid';
    case 'partially_paid': return 'Partial';
    case 'pending': return 'Pending';
    default: return status;
  }
}

/**
 * Get seat status label
 */
export function getSeatStatusLabel(status: string): string {
  switch (status) {
    case 'active': return 'Active';
    case 'maintenance': return 'Maintenance';
    case 'disabled': return 'Disabled';
    default: return status;
  }
}

/**
 * Truncate text
 */
export function truncate(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) return text || '';
  return text.slice(0, maxLength) + '...';
}
