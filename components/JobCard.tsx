
import React, { useState, useEffect } from 'react';
import { Job, Language, UserRole } from '../types';
import { 
  MapPin, 
  CircleDollarSign, 
  User, 
  Edit2, 
  Trash2, 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Users, 
  ChevronDown, 
  Plus, 
  Check,
  Ban
} from 'lucide-react';
import { translations } from '../translations';

interface JobCardProps {
  job: Job;
  index: number;
  isAdmin: boolean;
  userRole?: UserRole;
  language: Language;
  onJobClick: (jobId: string) => void;
  openInMaps: (e: React.MouseEvent, address: string) => void;
  openRescheduleModal: (e: React.MouseEvent, job: Job) => void;
  onDeleteJob?: (jobId: string) => void;
  onUpdateJob?: (jobId: string, updates: Partial<Job>) => void;
}

const formatLaborPrice = (price?: string) => {
  if (!price) return '$0';
  const num = parseFloat(price.replace(/[^0-9.-]+/g, ""));
  return isNaN(num) ? price : `$${Math.round(num)}`;
};

const RECENT_CREWS_KEY = 'yep_recent_crews';

export const JobCard: React.FC<JobCardProps> = ({
  job,
  index,
  isAdmin,
  userRole,
  language,
  onJobClick,
  openInMaps,
  openRescheduleModal,
  onDeleteJob,
  onUpdateJob
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCrewMenu, setShowCrewMenu] = useState(false);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customCrewName, setCustomCrewName] = useState('');
  
  const [recentCrews, setRecentCrews] = useState<string[]>(() => {
    const saved = localStorage.getItem(RECENT_CREWS_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const t = translations[language];

  // Load the most up-to-date crew list when opening the menu
  useEffect(() => {
    if (showCrewMenu) {
      const saved = localStorage.getItem(RECENT_CREWS_KEY);
      if (saved) setRecentCrews(JSON.parse(saved));
    }
  }, [showCrewMenu]);

  // Keep recent crews synchronized with current job assignment
  useEffect(() => {
    if (job.assignedTo && job.assignedTo !== t.noCrewAvailable && !recentCrews.includes(job.assignedTo)) {
      const updated = [job.assignedTo, ...recentCrews].slice(0, 20);
      setRecentCrews(updated);
      localStorage.setItem(RECENT_CREWS_KEY, JSON.stringify(updated));
    }
  }, [job.assignedTo, t.noCrewAvailable]);

  const triggerDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(true);
  };

  const confirmDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDeleteJob) {
      onDeleteJob(job.id);
    }
    setShowDeleteConfirm(false);
  };

  const handleAssign = (crewName: string) => {
    if (onUpdateJob) {
      onUpdateJob(job.id, { assignedTo: crewName });
      
      if (crewName !== t.noCrewAvailable) {
        const updated = [crewName, ...recentCrews.filter(c => c !== crewName)].slice(0, 20);
        setRecentCrews(updated);
        localStorage.setItem(RECENT_CREWS_KEY, JSON.stringify(updated));
      }
    }
    setShowCrewMenu(false);
    setIsCustomMode(false);
    setCustomCrewName('');
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customCrewName.trim()) {
      handleAssign(customCrewName.trim());
    }
  };

  const isEven = index % 2 === 0;
  const isAllVerified = job.materialsVerified && job.descriptionVerified && job.salespersonVerified;
  
  let cardBgColor = '';
  if (isAllVerified) {
    cardBgColor = isEven ? 'bg-green-100' : 'bg-green-50';
  } else {
    cardBgColor = isEven ? 'bg-gray-100' : 'bg-gray-50';
  }

  const hoverColor = isAllVerified ? 'hover:bg-green-200/50' : 'hover:bg-gray-200/50';

  const canAssign = userRole === 'admin' || userRole === 'crew_chief';
  const showLabor = userRole === 'admin' || userRole === 'crew_chief';
  const isStrictAdmin = userRole === 'admin';

  // Specific state for color coding
  const isNoCrew = job.assignedTo === t.noCrewAvailable;
  const isAssigned = job.assignedTo && !isNoCrew;

  // Determine Crew Pill Styling
  let crewPillClasses = "border rounded px-1.5 py-1 flex items-center justify-center gap-1 shrink-0 shadow-xs transition-all min-h-[20px] ";
  if (isNoCrew) {
    crewPillClasses += "bg-[#C62828] border-[#C62828] text-white";
  } else if (isAssigned) {
    crewPillClasses += "bg-green-50 border-green-100 text-green-700";
  } else {
    crewPillClasses += "bg-red-50 border-red-100 text-[#C62828]";
  }
  crewPillClasses += !canAssign ? ' cursor-default' : ' cursor-pointer hover:opacity-80';

  return (
    <>
      {showCrewMenu && (
        <div 
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200" 
          onClick={(e) => { e.stopPropagation(); setShowCrewMenu(false); setIsCustomMode(false); }}
        >
          <div 
            className="w-full max-w-[280px] bg-white rounded-[2rem] p-5 shadow-2xl animate-in zoom-in-95 duration-200" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-gray-900 text-[10px] uppercase tracking-widest">{t.assignCrew}</h3>
              <button onClick={() => { setShowCrewMenu(false); setIsCustomMode(false); }} className="p-1 text-gray-300 hover:text-red-500">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2">
              <div className="space-y-1 overflow-y-auto max-h-[250px] pr-1">
                <p className="text-[7px] font-black text-gray-400 uppercase tracking-widest px-1 mb-1">{t.recent}</p>
                {/* No Crew Available option */}
                <button
                  onClick={() => handleAssign(t.noCrewAvailable)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-wide flex items-center justify-between transition-all mb-1 ${job.assignedTo === t.noCrewAvailable ? 'bg-[#C62828] text-white shadow-md' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                >
                  <div className="flex items-center gap-2">
                    <Ban size(10) />
                    {t.noCrewAvailable}
                  </div>
                  {job.assignedTo === t.noCrewAvailable && <Check size={10} />}
                </button>

                {recentCrews.length > 0 ? recentCrews.map((crew) => (
                  <button
                    key={crew}
                    onClick={() => handleAssign(crew)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-wide flex items-center justify-between transition-all mb-1 ${job.assignedTo === crew ? 'bg-[#C62828] text-white shadow-md' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                  >
                    {crew}
                    {job.assignedTo === crew && <Check size={10} />}
                  </button>
                )) : (
                  <p className="text-[8px] text-gray-300 font-bold uppercase tracking-widest text-center py-4">No recent crews</p>
                )}
              </div>

              <div className="pt-2 border-t border-gray-100">
                {!isCustomMode ? (
                  <button 
                    onClick={() => setIsCustomMode(true)}
                    className="w-full py-2.5 bg-gray-50 text-gray-400 text-[9px] font-black uppercase tracking-widest rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
                  >
                    <Plus size={12} />
                    {t.custom}
                  </button>
                ) : (
                  <form onSubmit={handleCustomSubmit} className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                    <input 
                      type="text" 
                      value={customCrewName}
                      onChange={(e) => setCustomCrewName(e.target.value)}
                      placeholder={t.enterCrewName}
                      autoFocus
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-[10px] font-black uppercase tracking-wide focus:outline-none focus:border-[#C62828] transition-all"
                    />
                    <div className="flex gap-2">
                      <button 
                        type="button"
                        onClick={() => setIsCustomMode(false)}
                        className="flex-1 py-2 text-[8px] font-black uppercase tracking-widest text-gray-400"
                      >
                        {t.cancel}
                      </button>
                      <button 
                        type="submit"
                        className="flex-1 py-2 bg-[#C62828] text-white text-[8px] font-black uppercase tracking-widest rounded-lg shadow-sm"
                      >
                        {t.save}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200" onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(false); }}>
          <div className="w-full max-w-[280px] bg-white rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-50 text-[#C62828] rounded-2xl flex items-center justify-center mb-4">
                <AlertTriangle size={24} />
              </div>
              <h3 className="font-black text-gray-900 text-sm uppercase tracking-widest mb-2">{t.delete}?</h3>
              <p className="text-[10px] text-gray-400 font-bold leading-tight mb-6">
                Are you sure you want to permanently remove <span className="text-gray-900">{job.name}</span>?
              </p>
              <div className="flex w-full gap-2">
                <button 
                  onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(false); }}
                  className="flex-1 py-3 bg-gray-100 text-gray-400 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-gray-100 transition-colors"
                >
                  {t.cancel}
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 py-3 bg-[#C62828] text-white text-[10px] font-black uppercase tracking-widest rounded-xl shadow-lg shadow-red-200 hover:bg-red-800 transition-colors"
                >
                  {t.delete}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className={`relative overflow-hidden group mb-1.5 mx-1 rounded-xl border border-gray-100/50 shadow-sm transition-all duration-300 active:scale-[0.99] ${cardBgColor} ${hoverColor}`}>
        <div className="w-full flex flex-col min-h-[64px]">
          <div 
            className="flex-1 flex px-2.5 py-2.5 min-w-0 cursor-pointer overflow-hidden items-center" 
            onClick={() => onJobClick(job.id)}
          >
            <div className="flex-1 flex flex-col justify-center min-w-0 pr-2">
              <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                <h4 className="font-black text-[13px] truncate leading-tight text-gray-900 max-w-[130px]">
                  {job.name}
                </h4>
                {isAllVerified && <CheckCircle2 size={11} className="text-green-600 shrink-0" />}
                
                {isStrictAdmin && (
                  <div className="flex items-center gap-0.5 ml-0.5">
                    <button 
                      onClick={(e) => openRescheduleModal(e, job)}
                      className="p-0.5 rounded text-blue-500 hover:bg-blue-100/60 transition-colors active:scale-90"
                    >
                      <Edit2 size={9} />
                    </button>
                    <button 
                      onClick={triggerDelete}
                      className="p-0.5 rounded text-red-400 hover:bg-red-100/60 transition-colors active:scale-90"
                    >
                      <Trash2 size={9} />
                    </button>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col gap-1.5">
                {job.jobType && (
                  <div className="flex items-center">
                    <span className="flex items-center justify-center text-[9px] font-bold px-1.5 py-1 min-h-[20px] bg-white border border-gray-200 text-gray-500 rounded uppercase tracking-wide leading-none text-center">
                      {job.jobType}
                    </span>
                  </div>
                )}
                
                <div className="flex items-center gap-1.5">
                  {showLabor && (
                    <div className="bg-white border border-gray-200 rounded px-1.5 py-1 flex items-center justify-center gap-1 shrink-0 shadow-xs min-h-[20px]">
                      <CircleDollarSign size={8} className="text-gray-400" />
                      <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wide leading-none">
                        {formatLaborPrice(job.labor)}
                      </span>
                    </div>
                  )}
                  <div 
                    onClick={canAssign ? (e) => { e.stopPropagation(); setShowCrewMenu(true); } : undefined}
                    className={crewPillClasses}
                  >
                    {isNoCrew ? <Ban size={8} /> : <Users size={8} />}
                    <span className="text-[9px] font-bold uppercase tracking-wide leading-none truncate max-w-[55px]">
                      {job.assignedTo || t.unassigned}
                    </span>
                    {canAssign && <ChevronDown size={8} className="ml-0.5 opacity-50" />}
                  </div>
                </div>
              </div>
            </div>

            <button 
              onClick={(e) => openInMaps(e, job.address)}
              className="flex flex-col items-end justify-start shrink-0 min-w-[75px] max-w-[110px] border border-gray-200 rounded-lg bg-white overflow-hidden shadow-xs hover:border-[#C62828] transition-all active:scale-95 group/map"
            >
              <div className="px-1.5 py-1.5 min-h-[34px] w-full flex items-center justify-end bg-white">
                <p className="text-[8px] text-gray-500 font-bold uppercase tracking-tight leading-[1.1] text-right line-clamp-2 overflow-hidden group-hover/map:text-[#C62828] transition-colors">
                  {job.address}
                </p>
              </div>
              
              <div className="flex items-center justify-center gap-1 py-1 w-full bg-[#C62828] text-white border-t border-gray-100 group-hover/map:bg-red-800 transition-colors">
                <MapPin size={9} strokeWidth={2.5} />
                <span className="text-[7px] font-black uppercase tracking-widest">MAP</span>
              </div>
            </button>
          </div>

          <div className="flex w-full h-1.5 gap-[1px] mt-auto">
            <div className={`flex-1 transition-all duration-500 ${job.descriptionVerified ? 'bg-green-500' : 'bg-gray-300/20'}`}></div>
            <div className={`flex-1 transition-all duration-500 ${job.materialsVerified ? 'bg-green-500' : 'bg-gray-300/20'}`}></div>
            <div className={`flex-1 transition-all duration-500 ${job.salespersonVerified ? 'bg-green-500' : 'bg-gray-300/20'}`}></div>
          </div>
        </div>
      </div>
    </>
  );
};
