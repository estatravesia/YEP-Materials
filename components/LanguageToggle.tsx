
import React from 'react';
import { Language } from '../types';

interface LanguageToggleProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  className?: string;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ language, onLanguageChange, className = "" }) => {
  return (
    <div className={`flex bg-gray-100 p-0.5 rounded-lg w-fit h-fit ${className}`}>
      <button 
        type="button"
        onClick={() => onLanguageChange('en')}
        className={`px-3 py-1 text-[9px] font-black uppercase rounded-md transition-all ${language === 'en' ? 'bg-[#C62828] text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
      >EN</button>
      <button 
        type="button"
        onClick={() => onLanguageChange('es')}
        className={`px-3 py-1 text-[9px] font-black uppercase rounded-md transition-all ${language === 'es' ? 'bg-[#C62828] text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
      >ES</button>
    </div>
  );
};
