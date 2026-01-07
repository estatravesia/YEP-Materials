
import React, { useState, useRef } from 'react';
import { Job, Language, UserRole } from '../types';
import { translations } from '../translations';
import { JobCard } from './JobCard';
import { 
  Plus,
  Loader2,
  Calendar as CalendarIcon,
  X,
  Save,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';

export type CalendarViewMode = 'day' | 'week' | 'month';

interface CalendarProps {
  currentDate: Date;
  jobs: Job[];
  onDayClick: (date: string) => void;
  onJobClick: (jobId: string) => void;
  onUpdateJob?: (jobId: string, updates: Partial<Job>) => void;
  onDeleteJob?: (jobId: string) => void;
  viewMode: CalendarViewMode;
  onViewModeChange: (mode: CalendarViewMode) => void;
  language: Language;
  userRole: UserRole;
  onUploadJob?: (files: FileList) => void;
  onJobberSync?: () => void;
  isProcessing?: boolean;
  uploadError?: string | null;
}

const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const Calendar: React.FC<CalendarProps> = ({ 
  currentDate, 
  jobs, 
  onDayClick, 
  onJobClick,
  onUpdateJob,
  onDeleteJob,
  viewMode, 
  language,
  userRole,
  onUploadJob,
  onJobberSync,
  isProcessing,
  uploadError
}) => {
  const t = translations[language];
  const getJobsForDay = (dateStr: string) => jobs.filter(job => job.date === dateStr);
  const todayStr = formatLocalDate(new Date());
  const locale = language === 'en' ? 'en-US' : 'es-ES';

  const [reschedulingJob, setReschedulingJob] = useState<Job | null>(null);
  const [newDate, setNewDate] = useState<string>('');
  const [rescheduleMonth, setRescheduleMonth] = useState(new Date());

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Full Admin privileges (Edit, Delete, Labor viewing)
  const isActualAdmin = userRole === 'admin';

  const openInMaps = (e: React.MouseEvent, address: string) => {
    e.stopPropagation();
    const encodedAddress = encodeURIComponent(address);
    // Use destination parameter for direct directions to the job site
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`, '_blank');
  };

  const openRescheduleModal = (e: React.MouseEvent, job: Job) => {
    e.stopPropagation();
    setReschedulingJob(job);
    setNewDate(job.date);
    const [y, m, d] = job.date.split('-').map(Number);
    setRescheduleMonth(new Date(y, m - 1, 1));
  };

  const handleSaveReschedule = () => {
    if (onUpdateJob && reschedulingJob && newDate) {
      onUpdateJob(reschedulingJob.id, { date: newDate });
    }
    setReschedulingJob(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0 && onUploadJob) {
      onUploadJob(e.target.files);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getMonthDays = (baseDate: Date) => {
    const daysArr = [];
    const firstDay = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
    const startDay = firstDay.getDay();
    for (let i = 0; i < startDay; i++) {
      const d = new Date(firstDay);
      d.setDate(firstDay.getDate() - (startDay - i));
      daysArr.push(d);
    }
    const date = new Date(firstDay);
    while (date.getMonth() === baseDate.getMonth()) {
      daysArr.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    while(daysArr.length % 7 !== 0) {
      daysArr.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return daysArr;
  };

  const days = (() => {
    if (viewMode === 'day') return [new Date(currentDate)];
    if (viewMode === 'week') {
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(startOfWeek);
        d.setDate(startOfWeek.getDate() + i);
        return d;
      });
    }
    return getMonthDays(currentDate);
  })();

  if (viewMode === 'day') {
    const day = days[0];
    const dateStr = formatLocalDate(day);
    const dayJobs = getJobsForDay(dateStr);
    const isToday = todayStr === dateStr;

    return (
      <div className="space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-500 relative">
        {/* Reschedule Modal */}
        {reschedulingJob && (
          <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in duration-200" onClick={() => setReschedulingJob(null)}>
            <div className="w-full max-w-[320px] bg-white rounded-[2.5rem] p-6 shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-[10px] font-black text-gray-900 uppercase tracking-widest">{t.reschedule}</h3>
                <button onClick={() => setReschedulingJob(null)} className="p-2 text-gray-300 hover:text-red-500 transition-colors">
                  <X size={18}/>
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-2xl p-3">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-[9px] font-black text-gray-900 uppercase">
                      {rescheduleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                    </span>
                    <div className="flex gap-1">
                      <button onClick={() => setRescheduleMonth(new Date(rescheduleMonth.getFullYear(), rescheduleMonth.getMonth() - 1))} className="p-1 hover:bg-gray-200 rounded text-gray-400"><ChevronLeft size={14}/></button>
                      <button onClick={() => setRescheduleMonth(new Date(rescheduleMonth.getFullYear(), rescheduleMonth.getMonth() + 1))} className="p-1 hover:bg-gray-200 rounded text-gray-400"><ChevronRight size={14}/></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {['S','M','T','W','T','F','S'].map(d => <div key={d} className="text-center text-[7px] font-black text-gray-300 uppercase">{d}</div>)}
                    {getMonthDays(rescheduleMonth).map((d, i) => {
                      const dStr = formatLocalDate(d);
                      const isSelected = dStr === newDate;
                      const isCurrentMonth = d.getMonth() === rescheduleMonth.getMonth();
                      return (
                        <button 
                          key={i} 
                          onClick={() => setNewDate(dStr)}
                          className={`aspect-square flex items-center justify-center rounded-lg text-[9px] font-bold transition-all ${!isCurrentMonth ? 'opacity-20' : ''} ${isSelected ? 'bg-[#D32F2F] text-white shadow-md' : 'hover:bg-gray-200 text-gray-700'}`}
                        >
                          {d.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button 
                    onClick={() => setReschedulingJob(null)} 
                    className="flex-1 py-3 bg-gray-100 text-gray-400 text-[9px] font-black uppercase tracking-widest rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    {t.cancel}
                  </button>
                  <button 
                    onClick={handleSaveReschedule} 
                    className="flex-1 py-3 bg-[#D32F2F] text-white text-[9px] font-black uppercase tracking-widest rounded-xl shadow-lg shadow-red-200 flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                  >
                    <Save size={12} />
                    {t.save}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className={`bg-white rounded-[1.5rem] border overflow-hidden shadow-sm transition-all ${isToday ? 'border-[#D32F2F]/30 ring-1 ring-[#D32F2F]/10' : 'border-gray-200'}`}>
          <div className={`px-4 py-3 flex items-center justify-between border-b relative mb-2 ${isToday ? 'bg-red-50/50 border-[#D32F2F]/10' : 'bg-gray-50/50 border-gray-200'}`}>
            <div className="flex items-center gap-3">
              <span className={`text-4xl font-black leading-none ${isToday ? 'text-[#D32F2F]' : 'text-gray-900'}`}>
                {day.getDate()}
              </span>
              <div className="flex items-center gap-3">
                <div className="flex flex-col">
                  <p className={`text-[10px] font-black uppercase tracking-widest leading-none ${isToday ? 'text-[#D32F2F]' : 'text-gray-400'}`}>
                    {day.toLocaleDateString(locale, { weekday: 'short' })}
                  </p>
                  <p className="text-[8px] font-black text-gray-400 uppercase tracking-tighter leading-none mt-1">
                    {day.toLocaleDateString(locale, { month: 'short' })}
                  </p>
                </div>
                {/* Day Status Legend Dots */}
                <div className="flex items-center gap-1 ml-1 pl-3 border-l border-gray-100">
                  <div className="w-1.5 h-1.5 rounded-full bg-gray-300" title="Unverified"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400" title="Partial"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-700" title="Complete"></div>
                </div>
              </div>
            </div>
          </div>

          <div className="px-1 pb-1">
            {dayJobs.length > 0 ? (
              dayJobs.map((job, idx) => (
                <JobCard 
                  key={job.id}
                  job={job}
                  index={idx}
                  isAdmin={isActualAdmin}
                  userRole={userRole}
                  language={language}
                  onJobClick={onJobClick}
                  openInMaps={openInMaps}
                  openRescheduleModal={openRescheduleModal}
                  onDeleteJob={onDeleteJob}
                  onUpdateJob={onUpdateJob}
                />
              ))
            ) : (
              <div className="py-6 flex flex-col items-center justify-center text-gray-300 opacity-60 border border-dashed border-gray-100 rounded-[1.5rem] mx-2 mb-2">
                <span className="text-[10px] font-black uppercase tracking-[0.1em]">{t.noTasks}</span>
              </div>
            )}
          </div>
          {(onUploadJob || onJobberSync) && (
            <div className="p-3 border-t border-gray-100 bg-gray-50/30 space-y-2">
              {onUploadJob && (
                <>
                  <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} accept="application/pdf" multiple />
                  <button onClick={() => fileInputRef.current?.click()} disabled={isProcessing} className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#D32F2F] text-white rounded-xl shadow-lg shadow-red-50 hover:scale-[1.01] active:scale-95 disabled:opacity-50 transition-all">
                    {isProcessing ? <Loader2 className="animate-spin" size={12} /> : <Plus size={12} />}
                    <span className="text-[9px] font-black uppercase tracking-widest">{t.addJob}</span>
                  </button>
                </>
              )}
              {onJobberSync && (
                 <button onClick={onJobberSync} disabled={isProcessing} className="w-full flex items-center justify-center gap-2 py-2.5 bg-white border border-gray-200 text-gray-600 rounded-xl shadow-sm hover:bg-gray-50 active:scale-95 disabled:opacity-50 transition-all">
                   {isProcessing ? <Loader2 className="animate-spin" size={12} /> : <RefreshCw size={12} />}
                   <span className="text-[9px] font-black uppercase tracking-widest">{t.sync}</span>
                 </button>
              )}
              {uploadError && <p className="text-[7px] font-black text-red-500 uppercase tracking-widest text-center mt-2">{uploadError}</p>}
              {isProcessing && <p className="text-[7px] font-black text-[#D32F2F] uppercase tracking-widest text-center mt-2 animate-pulse">{t.analyzeDoc}</p>}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-[2rem] p-3 shadow-sm border border-gray-200 animate-in fade-in duration-500 relative ${viewMode === 'month' ? 'zoom-in-95' : 'slide-in-from-right-4'}`}>
      <div className="grid grid-cols-7 gap-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} className="text-center text-[8px] font-black text-gray-300 py-1.5 uppercase tracking-widest">{d}</div>
        ))}
        {days.map((day, idx) => {
          const dateStr = formatLocalDate(day);
          const dayJobs = getJobsForDay(dateStr);
          const isToday = todayStr === dateStr;
          const isSelectedMonth = day.getMonth() === currentDate.getMonth();
          
          const isMonthView = viewMode === 'month';
          const maxJobs = isMonthView ? 20 : 6;
          const lineHeight = isMonthView ? "w-1 h-1" : "w-full h-[3.5px]";

          return (
            <button
              key={idx}
              onClick={() => onDayClick(dateStr)}
              className={`relative ${viewMode === 'week' ? 'min-h-[80px]' : 'aspect-square'} flex flex-col items-center justify-start p-1 rounded-xl border transition-all ${
                isToday ? 'bg-red-50/50 border-[#D32F2F]/20 ring-1 ring-[#D32F2F]/10' : 'bg-gray-50/30 border-gray-200 hover:bg-gray-100'
              } ${viewMode === 'month' && !isSelectedMonth ? 'opacity-20' : ''}`}
            >
              <span className={`text-[9px] font-black mt-0.5 ${isToday ? 'text-[#D32F2F]' : 'text-gray-900'}`}>{day.getDate()}</span>
              {/* Conditional Layout for Week vs Month view */}
              <div className={`w-full ${isMonthView ? 'mt-0.5 flex flex-row flex-wrap justify-center gap-0.5' : 'mt-1.5 space-y-1'} px-0.5`}>
                {dayJobs.slice(0, maxJobs).map((job) => {
                  const isFullyVerified = job.materialsVerified && job.descriptionVerified && job.salespersonVerified;
                  const isPartiallyVerified = job.materialsVerified || job.descriptionVerified || job.salespersonVerified;
                  
                  let colorClass = 'bg-[#D32F2F]'; // Default red/grey-ish
                  if (isFullyVerified) colorClass = 'bg-green-800'; // Dark Green
                  else if (isPartiallyVerified) colorClass = 'bg-green-400'; // Standard Green
                  else colorClass = 'bg-gray-300'; // Gray for unstarted
                  
                  return (
                    <div key={job.id} className={`${lineHeight} rounded-full shadow-xs ${colorClass}`} />
                  );
                })}
                {dayJobs.length > maxJobs && !isMonthView && <div className="text-[5px] font-black text-gray-400 text-center">+{dayJobs.length - maxJobs}</div>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
