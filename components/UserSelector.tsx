import React from 'react';
import { User } from '../types';
import { ChevronDown, Users } from 'lucide-react';

interface UserSelectorProps {
  currentUser: User;
  users: User[];
  onSelectUser: (user: User) => void;
}

const UserSelector: React.FC<UserSelectorProps> = ({ currentUser, users, onSelectUser }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 bg-white px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shadow-sm"
      >
        <div className="w-6 h-6 rounded-full overflow-hidden bg-gray-100">
           <img src={currentUser.avatar} alt="Current" />
        </div>
        <span className="text-sm font-medium text-gray-700 hidden md:block">
          Stai usando come: {currentUser.name}
        </span>
        <ChevronDown size={16} className="text-gray-400" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 z-20 overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                <Users size={12} /> Seleziona Utente (Simulazione)
              </p>
            </div>
            <ul className="max-h-64 overflow-y-auto">
              {users.map((user) => (
                <li key={user.id}>
                  <button
                    onClick={() => {
                      onSelectUser(user);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center px-4 py-3 hover:bg-blue-50 transition-colors text-left ${
                      currentUser.id === user.id ? 'bg-blue-50' : ''
                    }`}
                  >
                    <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full mr-3" />
                    <div>
                      <p className={`text-sm font-medium ${currentUser.id === user.id ? 'text-blue-700' : 'text-gray-900'}`}>
                        {user.name}
                      </p>
                      <p className="text-xs text-gray-500">{user.role}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
};

export default UserSelector;