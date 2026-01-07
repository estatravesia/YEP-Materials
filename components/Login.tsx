
import React, { useState } from 'react';
import { UserRole, User, Language } from '../types';
import { translations } from '../translations';
import { LanguageToggle } from './LanguageToggle';
import { ShieldCheck, User as UserIcon, ArrowRight, UserCheck, Lock, X } from 'lucide-react';
import { LogoSVG } from '../App';

interface LoginProps {
  onLogin: (user: User) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin, language, onLanguageChange }) => {
  const t = translations[language];
  const [showPasscode, setShowPasscode] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);

  const handleRoleSelect = (role: UserRole) => {
    if (role === 'crew_chief') {
      setShowPasscode(true);
      return;
    }
    
    onLogin({
      id: role === 'worker' ? 'worker-1' : 'admin-1',
      name: role === 'worker' ? 'Michael Scott' : 'Pam Beesly',
      role
    });
  };

  const attemptLogin = (code: string) => {
    if (code === '0000') {
      onLogin({
        id: 'manual-1',
        name: 'Manuel',
        role: 'crew_chief'
      });
    } else {
      setError(true);
      setPasscode('');
      setTimeout(() => setError(false), 1000);
    }
  };

  const handlePasscodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, ''); // Ensure only numbers
    setPasscode(val);
    if (val.length === 4) {
      attemptLogin(val);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center p-6">
      {showPasscode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-[280px] bg-white rounded-[2.5rem] p-10 text-center animate-in zoom-in-95 duration-200">
            <button onClick={() => { setShowPasscode(false); setPasscode(''); }} className="absolute top-6 right-6 p-2 text-gray-300 hover:text-red-500 transition-colors">
              <X size={20} />
            </button>
            <div className={`w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center transition-colors ${error ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-400'}`}>
              <Lock size={32} />
            </div>
            <h3 className="font-black text-gray-900 mb-6 uppercase text-xs tracking-widest">Enter Passcode</h3>
            <div className="space-y-6">
              <input 
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                value={passcode}
                autoFocus
                onChange={handlePasscodeChange}
                className={`w-full bg-gray-50 border-2 rounded-2xl p-4 text-center text-2xl font-black tracking-[1em] focus:outline-none transition-all ${error ? 'border-red-500 bg-red-50 animate-bounce shadow-xl shadow-red-100' : 'border-gray-100 focus:border-[#C62828]'}`}
              />
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest opacity-60">
                4-digit code required
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-sm bg-white rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] overflow-hidden border border-gray-100 relative">
        <div className="absolute top-8 right-8 z-10">
          <LanguageToggle language={language} onLanguageChange={onLanguageChange} />
        </div>

        <div className="bg-white py-16 flex flex-col items-center relative border-b border-gray-50">
          <div className="animate-in zoom-in-95 duration-700">
            <LogoSVG />
          </div>
        </div>

        <div className="p-8 space-y-4">
          <div className="text-center mb-4">
            <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em]">{t.selectRole}</p>
          </div>

          <button 
            onClick={() => handleRoleSelect('worker')}
            className="w-full group flex items-center justify-between p-5 bg-white border-2 border-gray-100 rounded-2xl hover:border-[#C62828] hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center gap-4">
              <div className="bg-gray-100 p-3 rounded-xl group-hover:bg-red-50 group-hover:text-[#C62828] transition-colors">
                <UserIcon size={20} />
              </div>
              <p className="font-black text-gray-900 text-sm whitespace-nowrap">{t.workerAccess}</p>
            </div>
            <ArrowRight size={18} className="text-gray-300 group-hover:text-[#C62828] shrink-0" />
          </button>

          <button 
            onClick={() => handleRoleSelect('crew_chief')}
            className="w-full group flex items-center justify-between p-5 bg-white border-2 border-gray-100 rounded-2xl hover:border-[#C62828] hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center gap-4">
              <div className="bg-gray-100 p-3 rounded-xl group-hover:bg-red-50 group-hover:text-[#C62828] transition-colors">
                <UserCheck size={20} />
              </div>
              <p className="font-black text-gray-900 text-sm whitespace-nowrap">Crew Chief - Manuel</p>
            </div>
            <ArrowRight size={18} className="text-gray-300 group-hover:text-[#C62828] shrink-0" />
          </button>

          <button 
            onClick={() => handleRoleSelect('admin')}
            className="w-full group flex items-center justify-between p-5 bg-white border-2 border-gray-100 rounded-2xl hover:border-[#C62828] hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center gap-4">
              <div className="bg-gray-100 p-3 rounded-xl group-hover:bg-red-50 group-hover:text-[#C62828] transition-colors">
                <ShieldCheck size={20} />
              </div>
              <p className="font-black text-gray-900 text-sm whitespace-nowrap">{t.adminAccess}</p>
            </div>
            <ArrowRight size={18} className="text-gray-300 group-hover:text-[#C62828] shrink-0" />
          </button>
        </div>

        <div className="p-6 bg-gray-50 text-center border-t border-gray-100">
          <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">{t.powerBy}</p>
        </div>
      </div>
    </div>
  );
};
