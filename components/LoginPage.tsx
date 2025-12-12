import React, { useState } from 'react';
import { Briefcase, Mail, AlertCircle, LogIn } from 'lucide-react';
import { employees } from '../employees';

interface LoginPageProps {
  onLogin: (user: { name: string; email: string; role: string }) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const validateLogin = (email: string): { valid: boolean; user?: { name: string; email: string; role: string }; error?: string } => {
    const emailLower = email.toLowerCase().trim();
    
    // Verifica formato email
    if (!emailLower.endsWith('@digitiamo.com')) {
      return { valid: false, error: 'Usa la tua email aziendale @digitiamo.com' };
    }

    // Estrai nome.cognome dalla mail
    const localPart = emailLower.replace('@digitiamo.com', '');
    const parts = localPart.split('.');
    
    if (parts.length < 2) {
      return { valid: false, error: 'Formato email non valido. Usa nome.cognome@digitiamo.com' };
    }

    // Ricostruisci nome e cognome
    const firstName = parts[0];
    const lastName = parts.slice(1).join(' '); // Gestisce cognomi composti

    // Cerca il dipendente nell'elenco
    const employee = employees.find(emp => {
      const empNameLower = emp.name.toLowerCase();
      const empParts = empNameLower.split(' ');
      
      if (empParts.length < 2) return false;
      
      const empFirstName = empParts[0];
      const empLastName = empParts.slice(1).join(' ');
      
      // Confronto nome.cognome
      // Supporta sia "nome.cognome" che cognomi composti come "nome.cognome1.cognome2"
      const emailFullName = `${firstName}.${lastName}`;
      const empFullName = empNameLower.replace(/ /g, '.');
      
      return emailFullName === empFullName || 
             (firstName === empFirstName && lastName === empLastName.replace(/ /g, '.'));
    });

    if (!employee) {
      return { valid: false, error: 'Email non trovata nel registro aziendale' };
    }

    return { 
      valid: true, 
      user: { 
        name: employee.name, 
        email: emailLower,
        role: employee.role || 'Dipendente'
      } 
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    // Simula un breve delay per UX
    await new Promise(resolve => setTimeout(resolve, 500));

    const result = validateLogin(email);
    
    if (result.valid && result.user) {
      onLogin(result.user);
    } else {
      setError(result.error || 'Errore durante il login');
    }
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo e titolo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl shadow-lg shadow-blue-200 mb-4">
            <Briefcase size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">
            Office<span className="text-blue-600">Pulse</span>
          </h1>
          <p className="text-gray-500 mt-2">Accedi con la tua email aziendale</p>
        </div>

        {/* Form di login */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email aziendale
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail size={20} className="text-gray-400" />
                </div>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  placeholder="nome.cognome@digitiamo.com"
                  className={`
                    w-full pl-12 pr-4 py-3 rounded-xl border-2 transition-all duration-200
                    focus:outline-none focus:ring-2 focus:ring-blue-100
                    ${error 
                      ? 'border-red-300 focus:border-red-400' 
                      : 'border-gray-200 focus:border-blue-400'}
                  `}
                  required
                />
              </div>
              
              {/* Messaggio di errore */}
              {error && (
                <div className="flex items-center gap-2 mt-3 text-red-600 text-sm">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || !email}
              className={`
                w-full py-3 px-4 rounded-xl font-semibold text-white
                flex items-center justify-center gap-2 transition-all duration-200
                ${isLoading || !email
                  ? 'bg-gray-300 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 hover:shadow-blue-300'}
              `}
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Accesso in corso...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Accedi
                </>
              )}
            </button>
          </form>

          {/* Info box */}
          <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
            <p className="text-sm text-blue-700">
              <strong>Formato email:</strong> nome.cognome@digitiamo.com
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Es: marco.zanchin@digitiamo.com
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-gray-400 text-sm mt-6">
          © 2025 OfficePulse - Digitiamo
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
