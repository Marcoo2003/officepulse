import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials not found. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local');
}

export const supabase = createClient(
  supabaseUrl || '',
  supabaseAnonKey || ''
);

// Tipi per il database
export interface AttendanceRecord {
  id?: number;
  employee_id: string;
  employee_name: string;
  date: string; // YYYY-MM-DD
  type: 'morning' | 'afternoon' | 'fullday';
  created_at?: string;
  updated_at?: string;
}

// Funzioni helper per le operazioni CRUD

/**
 * Ottiene tutte le presenze per una data specifica
 */
export async function getAttendanceByDate(date: string): Promise<AttendanceRecord[]> {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('date', date);
  
  if (error) {
    console.error('Error fetching attendance:', error);
    return [];
  }
  
  return data || [];
}

/**
 * Ottiene tutte le presenze per un range di date
 */
export async function getAttendanceByDateRange(startDate: string, endDate: string): Promise<AttendanceRecord[]> {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .gte('date', startDate)
    .lte('date', endDate);
  
  if (error) {
    console.error('Error fetching attendance range:', error);
    return [];
  }
  
  return data || [];
}

/**
 * Imposta o aggiorna la presenza di un dipendente
 */
export async function setAttendance(
  employeeId: string, 
  employeeName: string,
  date: string, 
  type: 'morning' | 'afternoon' | 'fullday'
): Promise<AttendanceRecord | null> {
  // Prima controlla se esiste già una presenza per questo dipendente in questa data
  const { data: existing } = await supabase
    .from('attendance')
    .select('*')
    .eq('employee_id', employeeId)
    .eq('date', date)
    .single();
  
  if (existing) {
    // Aggiorna la presenza esistente
    const { data, error } = await supabase
      .from('attendance')
      .update({ type, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating attendance:', error);
      return null;
    }
    return data;
  } else {
    // Crea nuova presenza
    const { data, error } = await supabase
      .from('attendance')
      .insert({
        employee_id: employeeId,
        employee_name: employeeName,
        date,
        type
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error inserting attendance:', error);
      return null;
    }
    return data;
  }
}

/**
 * Rimuove la presenza di un dipendente per una data
 */
export async function removeAttendance(employeeId: string, date: string): Promise<boolean> {
  const { error } = await supabase
    .from('attendance')
    .delete()
    .eq('employee_id', employeeId)
    .eq('date', date);
  
  if (error) {
    console.error('Error removing attendance:', error);
    return false;
  }
  
  return true;
}

/**
 * Sottoscrizione realtime alle modifiche delle presenze
 */
export function subscribeToAttendance(
  callback: (payload: any) => void
) {
  return supabase
    .channel('attendance-changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'attendance'
      },
      callback
    )
    .subscribe();
}
