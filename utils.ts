import { User, DayInfo } from './types';

// Mock Users
export const MOCK_USERS: User[] = [
  { id: 'u1', name: 'Tu (Io)', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix', role: 'Frontend Dev', color: 'bg-blue-500' },
  { id: 'u2', name: 'Giulia', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka', role: 'Product Manager', color: 'bg-purple-500' },
  { id: 'u3', name: 'Marco', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marco', role: 'Backend Dev', color: 'bg-green-500' },
  { id: 'u4', name: 'Sofia', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sofia', role: 'Designer', color: 'bg-pink-500' },
  { id: 'u5', name: 'Luca', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Luca', role: 'CTO', color: 'bg-orange-500' },
  { id: 'u6', name: 'Elena', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Elena', role: 'Marketing', color: 'bg-indigo-500' },
];

export const getWeekDates = (startDate: Date = new Date()): DayInfo[] => {
  const week: DayInfo[] = [];
  // Adjust to start on Monday
  const current = new Date(startDate);
  const day = current.getDay();
  const diff = current.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  
  const monday = new Date(current.setDate(diff));

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    
    const isoDate = d.toISOString().split('T')[0];
    const isToday = new Date().toISOString().split('T')[0] === isoDate;

    week.push({
      date: d,
      isoDate,
      dayName: new Intl.DateTimeFormat('it-IT', { weekday: 'short' }).format(d),
      dayNumber: d.getDate(),
      isToday,
      isWeekend: d.getDay() === 0 || d.getDay() === 6
    });
  }
  return week;
};

export const formatDateFull = (dateStr: string): string => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
};

export const generateMockAttendance = (): Record<string, string[]> => {
  const attendance: Record<string, string[]> = {};
  const week = getWeekDates();
  
  week.forEach(day => {
    if (!day.isWeekend) {
      // Randomly assign 2-4 users per weekday
      const shuffled = [...MOCK_USERS.slice(1)].sort(() => 0.5 - Math.random()); // Exclude "Me" initially
      const selected = shuffled.slice(0, Math.floor(Math.random() * 3) + 2);
      attendance[day.isoDate] = selected.map(u => u.id);
    }
  });
  
  return attendance;
};