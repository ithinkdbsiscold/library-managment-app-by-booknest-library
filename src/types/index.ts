// ============================================
// BookNest Library Manager — Type Definitions
// ============================================

export interface Settings {
  id: number;
  library_name: string;
  total_seats: number;
  buffer_time: number;
  expiry_warning_days: number;
  notification_time: string;
  theme: 'light' | 'dark';
  created_at: string;
  updated_at: string;
}

export interface Seat {
  id: number;
  seat_name: string;
  status: 'active' | 'maintenance' | 'disabled';
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: number;
  name: string;
  phone: string;
  admission_date: string;
  subscription_days: number;
  expiry_date: string;
  seat_id: number | null;
  seat_name?: string;
  locker_number: string;
  fee_amount: number;
  amount_paid: number;
  due_amount: number;
  payment_status: 'paid' | 'partially_paid' | 'pending';
  start_time: string;
  hours_booked: number;
  end_time: string;
  notes: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface PaymentRecord {
  id: number;
  student_id: number;
  amount: number;
  payment_date: string;
  notes: string;
  student_name?: string;
  seat_name?: string;
}

export interface DashboardStats {
  totalActiveSeats: number;
  occupiedSeats: number;
  availableSeats: number;
  activeStudents: number;
  expiringSoon: number;
  expiredMemberships: number;
  pendingPayments: number;
  totalOutstanding: number;
}

export interface OccupancyResult {
  seat_id: number;
  seat_name: string;
  student_name: string | null;
  phone: string | null;
  occupied_until: string | null;
  available_from: string | null;
  membership_status: 'active' | 'expiring_soon' | 'expired';
  is_occupied: boolean;
}

export interface SeatForecast {
  seat_id: number;
  seat_name: string;
  student_name: string | null;
  occupied_until: string | null;
  available_from: string | null;
  status: 'available' | 'occupied' | 'available_soon' | 'maintenance' | 'disabled';
}

export interface StudentFormData {
  name: string;
  phone: string;
  admission_date: string;
  subscription_days: string;
  seat_id: string;
  locker_number: string;
  fee_amount: string;
  amount_paid: string;
  start_time: string;
  hours_booked: string;
  notes: string;
}

export interface SeatFormData {
  seat_name: string;
  status: 'active' | 'maintenance' | 'disabled';
}

export interface SetupFormData {
  library_name: string;
  total_seats: string;
  buffer_time: string;
  expiry_warning_days: string;
  notification_time: string;
}

export type ReportType = 'student' | 'seat' | 'expiry' | 'payment' | 'revenue';
