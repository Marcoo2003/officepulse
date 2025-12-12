import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Calendar as CalendarIcon, 
  MapPin, 
  Sun, 
  Coffee, 
  Sparkles, 
  Briefcase, 
  ChevronLeft, 
  ChevronRight,
  CheckCircle2,
  XCircle,
  LogOut,
  Sunrise,
  Sunset,
  Clock,
  Loader2
} from 'lucide-react';

import { getWeekDates, formatDateFull } from './utils';
import { AttendanceState, DayInfo, AttendanceType, AttendanceInfo } from './types';
import LoginPage from './components/LoginPage';
import { employees } from './employees';
import { 
  getAttendanceByDateRange, 
  setAttendance as setSupabaseAttendance, 
  removeAttendance as removeSupabaseAttendance,
  subscribeToAttendance,
  AttendanceRecord
} from './services/supabase';

interface LoggedInUser {
  name: string;
  email: string;
  role: string;
}

interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
}

// Genera lista dipendenti con ID ed email dal file employees.js
const generateEmployeesList = (): Employee[] => {
  return employees.map((emp, index) => {
    const nameParts = emp.name.toLowerCase().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join('.');
    const email = `${firstName}.${lastName}@digitiamo.com`;
    
    return {
      id: `emp_${index}`,
      name: emp.name,
      email: email,
      role: emp.role || 'Dipendente',
      avatar: `https://robohash.org/${encodeURIComponent(emp.name)}.png?set=set2` ||
                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(emp.name)}&backgroundColor=3b82f6,8b5cf6,10b981,f59e0b,ef4444&backgroundType=solid`
    };
  });
};

const EMPLOYEES = generateEmployeesList();

const App: React.FC = () => {
  // --- Auth State ---
  const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(() => {
    const saved = localStorage.getItem('officePulse_user');
    return saved ? JSON.parse(saved) : null;
  });

  // --- State (TUTTI gli hook devono essere prima di qualsiasi return) ---
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(new Date());
  const [attendance, setAttendance] = useState<AttendanceState>({});
  const [selectedDateIso, setSelectedDateIso] = useState<string>(new Date().toISOString().split('T')[0]);
  const [insight, setInsight] = useState<string | null>(null);
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);
  const [isLoadingAttendance, setIsLoadingAttendance] = useState(false);

  // --- Derived State ---
  const weekDays = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart]);

  // Trova l'utente corrente nella lista dipendenti
  const currentEmployee = useMemo(() => {
    if (!loggedInUser) return null;
    return EMPLOYEES.find(emp => 
      emp.name.toLowerCase() === loggedInUser.name.toLowerCase()
    ) || null;
  }, [loggedInUser]);

  // Converti i record di Supabase in AttendanceState locale
  const convertToAttendanceState = useCallback((records: AttendanceRecord[]): AttendanceState => {
    const state: AttendanceState = {};
    records.forEach(record => {
      if (!state[record.date]) {
        state[record.date] = [];
      }
      state[record.date].push({
        odId: record.employee_id,
        type: record.type
      });
    });
    return state;
  }, []);

  // Carica le presenze da Supabase per la settimana corrente
  const loadAttendance = useCallback(async () => {
    if (weekDays.length === 0) return;
    
    setIsLoadingAttendance(true);
    const startDate = weekDays[0].isoDate;
    const endDate = weekDays[weekDays.length - 1].isoDate;
    
    try {
      const records = await getAttendanceByDateRange(startDate, endDate);
      const newState = convertToAttendanceState(records);
      setAttendance(prev => ({ ...prev, ...newState }));
    } catch (error) {
      console.error('Error loading attendance:', error);
    } finally {
      setIsLoadingAttendance(false);
    }
  }, [weekDays, convertToAttendanceState]);

  // --- Effects ---
  
  // Carica presenze quando cambia la settimana
  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  // Sottoscrizione realtime alle modifiche
  useEffect(() => {
    const channel = subscribeToAttendance((payload) => {
      console.log('Realtime update:', payload);
      // Ricarica le presenze quando ci sono modifiche
      loadAttendance();
    });

    return () => {
      channel.unsubscribe();
    };
  }, [loadAttendance]);

  // --- Auth Handlers ---
  const handleLogin = (user: LoggedInUser) => {
    setLoggedInUser(user);
    localStorage.setItem('officePulse_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setLoggedInUser(null);
    localStorage.removeItem('officePulse_user');
  };

  // --- Handlers ---
  const setAttendanceType = async (dateIso: string, type: AttendanceType) => {
    if (!currentEmployee) return;
    
    // Aggiornamento ottimistico locale
    setAttendance(prev => {
      const currentAttendees = prev[dateIso] || [];
      const existingIndex = currentAttendees.findIndex(a => a.odId === currentEmployee.id);
      
      let newAttendees;
      if (existingIndex >= 0) {
        newAttendees = [...currentAttendees];
        newAttendees[existingIndex] = { odId: currentEmployee.id, type };
      } else {
        newAttendees = [...currentAttendees, { odId: currentEmployee.id, type }];
      }
      
      return {
        ...prev,
        [dateIso]: newAttendees
      };
    });

    // Salva su Supabase
    try {
      await setSupabaseAttendance(
        currentEmployee.id,
        currentEmployee.name,
        dateIso,
        type
      );
    } catch (error) {
      console.error('Error saving attendance to Supabase:', error);
      // In caso di errore, ricarica i dati dal server
      loadAttendance();
    }
  };

  const handleRemoveAttendance = async (dateIso: string) => {
    if (!currentEmployee) return;
    
    // Aggiornamento ottimistico locale
    setAttendance(prev => {
      const currentAttendees = prev[dateIso] || [];
      const newAttendees = currentAttendees.filter(a => a.odId !== currentEmployee.id);
      
      return {
        ...prev,
        [dateIso]: newAttendees
      };
    });

    // Rimuovi da Supabase
    try {
      await removeSupabaseAttendance(currentEmployee.id, dateIso);
    } catch (error) {
      console.error('Error removing attendance from Supabase:', error);
      // In caso di errore, ricarica i dati dal server
      loadAttendance();
    }
  };

  const handleWeekChange = (offset: number) => {
    const newStart = new Date(currentWeekStart);
    newStart.setDate(newStart.getDate() + (offset * 7));
    setCurrentWeekStart(newStart);
  };

  const handleGenerateInsight = async () => {
    setIsGeneratingInsight(true);
    // Placeholder per insight AI
    setTimeout(() => {
      setInsight("Il giovedì sembra essere il giorno più popolare questa settimana! Perfetto per riunioni di team.");
      setIsGeneratingInsight(false);
    }, 1000);
  };

  const getAttendeesForDate = (dateIso: string): (Employee & { attendanceType: AttendanceType })[] => {
    const attendanceList = attendance[dateIso] || [];
    return attendanceList.map(a => {
      const emp = EMPLOYEES.find(e => e.id === a.odId);
      return emp ? { ...emp, attendanceType: a.type } : null;
    }).filter(Boolean) as (Employee & { attendanceType: AttendanceType })[];
  };

  const isUserPresent = (dateIso: string): boolean => {
    if (!currentEmployee) return false;
    return (attendance[dateIso] || []).some(a => a.odId === currentEmployee.id);
  };

  const getUserAttendanceType = (dateIso: string): AttendanceType | null => {
    if (!currentEmployee) return null;
    const att = (attendance[dateIso] || []).find(a => a.odId === currentEmployee.id);
    return att?.type || null;
  };

  const getAttendanceLabel = (type: AttendanceType): string => {
    switch (type) {
      case 'morning': return 'Mattina';
      case 'afternoon': return 'Pomeriggio';
      case 'fullday': return 'Tutto il giorno';
    }
  };

  const getAttendanceIcon = (type: AttendanceType) => {
    switch (type) {
      case 'morning': return <Sunrise size={14} />;
      case 'afternoon': return <Sunset size={14} />;
      case 'fullday': return <Clock size={14} />;
    }
  };

  // Show login page if not authenticated
  if (!loggedInUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const selectedDateAttendees = getAttendeesForDate(selectedDateIso);
  const isSelectedDateWeekend = weekDays.find(d => d.isoDate === selectedDateIso)?.isWeekend;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <Briefcase size={18} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">Office<span className="text-blue-600">Pulse</span></h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              {currentEmployee && (
                <img 
                  src={currentEmployee.avatar} 
                  alt={loggedInUser.name} 
                  className="w-8 h-8 rounded-full"
                />
              )}
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{loggedInUser.name}</p>
                <p className="text-xs text-gray-500">{loggedInUser.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-red-600 transition"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        
        {/* Weekly Calendar Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <CalendarIcon size={20} className="text-gray-500" />
              Questa Settimana
            </h2>
            <div className="flex gap-2">
              <button onClick={() => handleWeekChange(-1)} className="p-2 hover:bg-gray-200 rounded-full text-gray-600 transition">
                <ChevronLeft size={20} />
              </button>
              <button onClick={() => handleWeekChange(1)} className="p-2 hover:bg-gray-200 rounded-full text-gray-600 transition">
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 md:gap-4 mb-6">
            {weekDays.map((day) => {
              const attendees = getAttendeesForDate(day.isoDate);
              const isSelected = selectedDateIso === day.isoDate;
              const isPresent = isUserPresent(day.isoDate);
              const isWeekend = day.isWeekend;

              return (
                <div 
                  key={day.isoDate} 
                  onClick={() => setSelectedDateIso(day.isoDate)}
                  className={`
                    relative flex flex-col items-center p-3 rounded-2xl cursor-pointer transition-all duration-200 border
                    ${isSelected ? 'bg-white border-blue-500 ring-2 ring-blue-100 shadow-lg scale-105 z-10' : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-md'}
                    ${isWeekend ? 'bg-gray-50 opacity-70' : ''}
                  `}
                >
                  <span className="text-xs font-medium text-gray-400 uppercase mb-1">{day.dayName}</span>
                  <span className={`text-lg font-bold mb-2 ${day.isToday ? 'text-blue-600' : 'text-gray-800'}`}>
                    {day.dayNumber}
                  </span>
                  
                  {/* Indicators */}
                  <div className="flex -space-x-1.5 overflow-hidden h-6 items-center">
                    {attendees.slice(0, 3).map(emp => (
                      <div key={emp.id} className="w-5 h-5 rounded-full ring-2 ring-white inline-block">
                        <img src={emp.avatar} alt={emp.name} className="w-full h-full rounded-full object-cover" />
                      </div>
                    ))}
                    {attendees.length > 3 && (
                      <div className="w-5 h-5 rounded-full bg-gray-100 ring-2 ring-white flex items-center justify-center text-[8px] font-bold text-gray-500">
                        +{attendees.length - 3}
                      </div>
                    )}
                  </div>
                  
                  {/* User Status Dot */}
                  {isPresent && (
                     <div className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full shadow-sm"></div>
                  )}
                  
                  {/* Today Indicator */}
                  {day.isToday && !isPresent && (
                    <div className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-400 rounded-full"></div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        

        {/* Selected Day Details */}
        <section className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 capitalize">
                  {formatDateFull(selectedDateIso)}
                </h2>
                <p className="text-gray-500 mt-1 flex items-center gap-2">
                  <MapPin size={16} /> 
                  {isSelectedDateWeekend ? 'Weekend - Ufficio Chiuso' : 'Ufficio Centrale'}
                </p>
              </div>

              {/* Attendance Type Buttons */}
              {!isSelectedDateWeekend && (
                <div className="flex flex-col gap-3 w-full md:w-auto">
                  {isUserPresent(selectedDateIso) ? (
                    <>
                      <div className="flex items-center gap-2 justify-center md:justify-end">
                        <span className="text-sm text-gray-500">Presente:</span>
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                          {getAttendanceIcon(getUserAttendanceType(selectedDateIso)!)}
                          {getAttendanceLabel(getUserAttendanceType(selectedDateIso)!)}
                        </span>
                      </div>
                      <div className="flex gap-2 flex-wrap justify-center md:justify-end">
                        {(['morning', 'afternoon', 'fullday'] as AttendanceType[]).map(type => (
                          <button
                            key={type}
                            onClick={() => setAttendanceType(selectedDateIso, type)}
                            className={`
                              px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5
                              ${getUserAttendanceType(selectedDateIso) === type
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}
                            `}
                          >
                            {getAttendanceIcon(type)}
                            {getAttendanceLabel(type)}
                          </button>
                        ))}
                        <button
                          onClick={() => handleRemoveAttendance(selectedDateIso)}
                          className="px-3 py-2 rounded-lg text-sm font-medium bg-red-50 text-red-600 hover:bg-red-100 transition-all flex items-center gap-1.5"
                        >
                          <XCircle size={14} />
                          Rimuovi
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex gap-2 flex-wrap justify-center md:justify-end">
                      {(['morning', 'afternoon', 'fullday'] as AttendanceType[]).map(type => (
                        <button
                          key={type}
                          onClick={() => setAttendanceType(selectedDateIso, type)}
                          className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200 hover:shadow-blue-300 transition-all flex items-center gap-2"
                        >
                          {getAttendanceIcon(type)}
                          {getAttendanceLabel(type)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                  Chi c'è in ufficio ({selectedDateAttendees.length})
                </h3>
              </div>

              {selectedDateAttendees.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                  <Coffee size={48} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500 font-medium">Nessuno in ufficio (ancora).</p>
                  <p className="text-sm text-gray-400">Sii il primo a prenotare la scrivania!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedDateAttendees.map(emp => (
                    <div key={emp.id} className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-blue-100 hover:bg-blue-50/50 transition duration-200 group">
                      <img 
                        src={emp.avatar} 
                        alt={emp.name} 
                        className="w-12 h-12 rounded-full ring-2 ring-white shadow-sm"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-gray-900 group-hover:text-blue-700 transition-colors truncate">
                            {currentEmployee && emp.id === currentEmployee.id ? 'Tu' : emp.name}
                          </h4>
                          {currentEmployee && emp.id === currentEmployee.id && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              Tu
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 truncate">{emp.role}</p>
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-400">
                          {getAttendanceIcon(emp.attendanceType)}
                          <span>{getAttendanceLabel(emp.attendanceType)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {isSelectedDateWeekend && (
                 <div className="flex items-center justify-center p-4 bg-orange-50 text-orange-800 rounded-xl">
                   <Sun size={20} className="mr-2" />
                   <span>Goditi il weekend! Nessuno lavora oggi.</span>
                 </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
