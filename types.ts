export interface User {
  id: string;
  name: string;
  avatar: string;
  role: string;
  color: string;
}

// Tipo di presenza: mattina, pomeriggio o tutto il giorno
export type AttendanceType = 'morning' | 'afternoon' | 'fullday';

// Informazioni presenza di un singolo utente
export interface AttendanceInfo {
  odId: string;
  type: AttendanceType;
}

// Map of date string (YYYY-MM-DD) to array of attendance info
export interface AttendanceState {
  [date: string]: AttendanceInfo[];
}

export interface DayInfo {
  date: Date;
  isoDate: string; // YYYY-MM-DD
  dayName: string; // Lun, Mar, etc.
  dayNumber: number;
  isToday: boolean;
  isWeekend: boolean;
}

export enum ViewMode {
  WEEK = 'WEEK',
  MONTH = 'MONTH' // Reserved for future use
}