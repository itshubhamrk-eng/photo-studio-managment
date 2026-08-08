import { EmployeeRole } from './studio.models';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LEAVE' | 'HOLIDAY';

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  role: EmployeeRole;
  date: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
  markedBy?: string;
  createdAt?: string;
}

export interface AttendanceRosterEntry {
  attendanceId?: number;
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  role: EmployeeRole;
  profilePhoto?: string;
  status?: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
}

export interface AttendanceStats {
  date: string;
  totalEmployees: number;
  present: number;
  absent: number;
  halfDay: number;
  leave: number;
  holiday: number;
  unmarked: number;
}

export interface MarkAttendanceRequest {
  employeeId: number;
  date: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
}

export const ATTENDANCE_STATUS_LABEL: Record<AttendanceStatus, string> = {
  PRESENT: 'Present',
  ABSENT: 'Absent',
  HALF_DAY: 'Half Day',
  LEAVE: 'Leave',
  HOLIDAY: 'Holiday',
};

export const ATTENDANCE_STATUS_COLOR: Record<AttendanceStatus, string> = {
  PRESENT: '#10b981',
  ABSENT: '#ef4444',
  HALF_DAY: '#f59e0b',
  LEAVE: '#6366f1',
  HOLIDAY: '#06b6d4',
};
