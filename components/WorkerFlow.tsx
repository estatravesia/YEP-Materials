
import React, { useState, useRef, useEffect } from 'react';
import { Job, Material, Language, UserRole } from '../types';
import { translations } from '../translations';
import { translateText, extractJobDataFromPdf } from '../services/geminiService';
import { NotificationSettings } from '../App';
import { 
  ChevronLeft, 
  CheckCircle2, 
  Camera,
  X,
  Check,
  Store,
  Trash2,
  Loader2,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  MapPin,
  Plus,
  FileText,
  Users,
  ChevronDown,
  Edit2,
  Ban
} from 'lucide-react';

interface WorkerJobViewProps {
  job: Job;
  onBack: () => void;
  onUpdate: (updates: Partial<Job>) => void;
  userRole: UserRole;
  language: Language;
  onDelete?: () => void;
  notificationSettings?: NotificationSettings;
}

const RECENT_CREWS_KEY = 'yep_recent_crews';

export const WorkerJobView: React.FC<WorkerJobViewProps> = ({ job, onBack, onUpdate, userRole, language, notificationSettings }) => {
  const t = translations[language];
  const [activeTab, setActiveTab] = useState<'description' | 'materials' | 'salesperson'>('materials');
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null);
  
  const [localDescription, setLocalDescription] = useState(job.jobDescription || '');
  const [localSalesNotes, setLocalSalesNotes] = useState(job.salespersonNotes || '');
  
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  
  const [reportingIssueId, setReportingIssueId] = useState<string | null>(null);
  const [discrepancyNote, setDiscrepancyNote] = useState('');
  const [discrepancyPhotos, setDiscrepancyPhotos] = useState<string[]>([]);
  
  const [vendorToDelete, setVendorToDelete] = useState<string | null>(null);
  const [renamingVendor, setRenamingVendor] = useState<string | null>(null);
  const [renamedValue, setRenamedValue] = useState('');

  const [showCrewMenu, setShowCrewMenu] = useState(false);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customCrewName, setCustomCrewName] = useState('');
  const [recentCrews, setRecentCrews] = useState<string[]>(() => {
    const saved = localStorage.getItem(RECENT_CREWS_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  // Keep list updated if current job has a new crew
  useEffect(() => {
    if (job.assignedTo && job.assignedTo !== t.noCrewAvailable && !recentCrews.includes(job.assignedTo)) {
      const updated = [job.assignedTo, ...recentCrews].slice(0, 20);
      setRecentCrews(updated);
      localStorage.setItem(RECENT_CREWS_KEY, JSON.stringify(updated));
    }
  }, [job.assignedTo, t.noCrewAvailable]);

  const [hasIssues, setHasIssues] = useState<boolean | null>(() => {
    if ((job.salespersonNotes && job.salespersonNotes.trim() !== '') || 
        (job.salespersonPhotoUrls && job.salespersonPhotoUrls.length > 0)) {
      return true;
    }
    return null;
  });

  const descPhotoInputRef = useRef<HTMLInputElement>(null);
  const salesPhotoInputRef = useRef<HTMLInputElement>(null);
  const discrepancyPhotoInputRef = useRef<HTMLInputElement>(null);
  const materialsPhotoInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  
  const descTextAreaRef = useRef<HTMLTextAreaElement>(null);
  const salesTextAreaRef = useRef<HTMLTextAreaElement>(null);

  const isAdmin = userRole === 'admin' || userRole === 'crew_chief';
  const isStrictAdmin = userRole === 'admin';

  const showNotification = (title: string, body: string, settingKey: keyof NotificationSettings) => {
    const isEnabled = notificationSettings ? notificationSettings[settingKey] : true;
    if (isEnabled && "Notification" in window && Notification.permission === "granted") {
      new Notification(title, { 
        body, 
        icon: 'https://cdn-icons-png.flaticon.com/512/1063/1063376.png',
        tag: `yep-${settingKey}-${job.id}` // Prevent duplicates for same action/job
      });
    }
  };

  useEffect(() => {
    const performTranslation = async () => {
      if (!job.jobDescription || job.jobDescription.trim() === '') return;
      setIsTranslating(true);
      try {
        const translated = await translateText(job.jobDescription, language);
        setLocalDescription(translated);
      } catch (err) { console.error("Translation failed", err); }
      finally { setIsTranslating(false); }
    };
    performTranslation();
  }, [language, job.jobDescription]);

  useEffect(() => {
    setLocalDescription(job.jobDescription || '');
    setLocalSalesNotes(job.salespersonNotes || '');
  }, [job.jobDescription, job.salespersonNotes]);

  const adjustHeight = (el: HTMLTextAreaElement | null) => {
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      adjustHeight(descTextAreaRef.current);
      adjustHeight(salesTextAreaRef.current);
      const extraAreas = document.querySelectorAll('.extra-instruction-textarea');
      extraAreas.forEach(area => adjustHeight(area as HTMLTextAreaElement));
    }, 0);
    return () => clearTimeout(timeout);
  }, [localDescription, localSalesNotes, activeTab, hasIssues, job.extraInstructions]);

  const handleDescChange = (val: string) => {
    setLocalDescription(val);
    onUpdate({ jobDescription: val });
  };

  const handleSalesNotesChange = (val: string) => {
    setLocalSalesNotes(val);
    onUpdate({ salespersonNotes: val });
  };

  const handleAddExtraInstruction = () => {
    const nextExtras = [...(job.extraInstructions || []), ""];
    onUpdate({ extraInstructions: nextExtras });
  };

  const handleExtraInstructionChange = (idx: number, val: string) => {
    const nextExtras = [...(job.extraInstructions || [])];
    nextExtras[idx] = val;
    onUpdate({ extraInstructions: nextExtras });
  };

  const handleRemoveExtraInstruction = (idx: number) => {
    const nextExtras = (job.extraInstructions || []).filter((_, i) => i !== idx);
    onUpdate({ extraInstructions: nextExtras });
  };

  const handleAssignCrew = (crewName: string) => {
    onUpdate({ assignedTo: crewName });
    if (crewName !== t.noCrewAvailable) {
      const updated = [crewName, ...recentCrews.filter(c => c !== crewName)].slice(0, 20);
      setRecentCrews(updated);
      localStorage.setItem(RECENT_CREWS_KEY, JSON.stringify(updated));
    }
    setShowCrewMenu(false);
    setIsCustomMode(false);
    setCustomCrewName('');
  };

  const handleCustomCrewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customCrewName.trim()) {
      handleAssignCrew(customCrewName.trim());
    }
  };

  const materials = job.materials || [];
  const vendors: string[] = Array.from(new Set(materials.map(m => (m.vendor || '').trim()).filter(v => v.length > 0)));
  if (materials.some(m => !m.vendor || m.vendor.trim() === '')) vendors.push(t.noVendors);

  const handleMaterialChange = (materialId: string, updates: Partial<Material>) => {
    if (job.materialsVerified) return;
    const newMaterials = materials.map(m => m.id === materialId ? { ...m, ...updates } : m);
    onUpdate({ materials: newMaterials });

    if (selectedVendor) {
      const vendorKey = selectedVendor === t.noVendors ? '' : selectedVendor;
      const vendorItems = newMaterials.filter(m => (m.vendor || '').trim() === vendorKey);
      const isComplete = vendorItems.every(m => m.status !== 'pending');
      if (isComplete) {
        setSelectedVendor(null);
      }
    }
  };

  const handleVendorReport = (status: 'delivered' | 'not_delivered') => {
    if (!selectedVendor || job.materialsVerified) return;
    const vendorKey = selectedVendor === t.noVendors ? '' : selectedVendor;
    const previousStatus = job.vendorReports?.[selectedVendor];
    const updatedReports = { ...(job.vendorReports || {}), [selectedVendor]: status };

    if (status === 'not_delivered') {
      const newMaterials = materials.map(m => {
        if ((m.vendor || '').trim() === vendorKey) {
          return { ...m, status: 'missing' as const, deliveredQuantity: undefined };
        }
        return m;
      });
      onUpdate({ materials: newMaterials, vendorReports: updatedReports });
      setSelectedVendor(null);
    } else {
      let newMaterials = materials;
      if (previousStatus === 'not_delivered') {
        newMaterials = materials.map(m => {
          if ((m.vendor || '').trim() === vendorKey && (m.status === 'missing' || m.status === 'discrepancy')) {
            return { ...m, status: 'pending' as const, note: undefined, discrepancyPhotoUrls: undefined };
          }
          return m;
        });
      }
      onUpdate({ materials: newMaterials, vendorReports: updatedReports });
    }
  };

  const handleToggleCheck = (material: Material) => {
    if (job.materialsVerified) return;
    const isAlreadyDelivered = material.status === 'delivered';
    handleMaterialChange(material.id, { 
      deliveredQuantity: isAlreadyDelivered ? undefined : material.expectedQuantity,
      status: isAlreadyDelivered ? 'pending' : 'delivered',
      note: undefined 
    });
  };

  const handleToggleMissing = (material: Material) => {
    if (job.materialsVerified) return;
    setReportingIssueId(material.id);
    setDiscrepancyNote(material.note || '');
    setDiscrepancyPhotos(material.discrepancyPhotoUrls || []);
  };

  const handleSaveIssue = () => {
    if (reportingIssueId) {
      handleMaterialChange(reportingIssueId, { 
        status: 'missing' as const,
        note: discrepancyNote,
        discrepancyPhotoUrls: discrepancyPhotos,
        deliveredQuantity: undefined
      });
      setReportingIssueId(null);
    }
  };

  const handleDeleteVendor = (vendorName: string) => {
    const vendorKey = vendorName === t.noVendors ? '' : vendorName;
    const newMaterials = materials.filter(m => (m.vendor || '').trim() !== vendorKey);
    onUpdate({ materials: newMaterials });
    setVendorToDelete(null);
    if (selectedVendor === vendorName) setSelectedVendor(null);
  };

  const handleRenameVendor = () => {
    if (renamingVendor && renamedValue.trim()) {
      const oldNameKey = renamingVendor;
      const oldNameActual = renamingVendor === t.noVendors ? '' : renamingVendor;
      const newNameActual = renamedValue.trim();
      const newMaterials = materials.map(m => 
        (m.vendor || '').trim() === oldNameActual.trim() ? { ...m, vendor: newNameActual } : m
      );
      const updatedReports = { ...(job.vendorReports || {}) };
      if (updatedReports[oldNameKey]) {
        updatedReports[newNameActual] = updatedReports[oldNameKey];
        delete updatedReports[oldNameKey];
      }
      onUpdate({ materials: newMaterials, vendorReports: updatedReports });
      setRenamingVendor(null);
      setRenamedValue('');
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isExtracting) return;
    setIsExtracting(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        try {
          const extracted = await extractJobDataFromPdf(base64);
          if (extracted.materials && extracted.materials.length > 0) {
            const newMaterials: Material[] = extracted.materials.map((m: any) => ({
              id: Math.random().toString(36).substr(2, 9),
              name: m.name,
              expectedQuantity: m.quantity,
              vendor: (m.vendor && !['default', 'misc', 'miscellaneous', 'none', 'n/a'].includes(m.vendor.toLowerCase())) ? String(m.vendor) : undefined,
              status: 'pending' as const
            }));
            const existingKeys = new Set(materials.map(m => `${m.name.toLowerCase().trim()}|${(m.vendor || '').toLowerCase().trim()}`));
            const filteredNewMaterials = newMaterials.filter(m => {
              const key = `${m.name.toLowerCase().trim()}|${(m.vendor || '').toLowerCase().trim()}`;
              return !existingKeys.has(key);
            });
            if (filteredNewMaterials.length > 0) {
              onUpdate({ materials: [...materials, ...filteredNewMaterials] });
            }
          }
        } catch (err) { console.error(err); alert(t.uploadFailed); }
        finally { setIsExtracting(false); if (pdfInputRef.current) pdfInputRef.current.value = ''; }
      };
      reader.readAsDataURL(file);
    } catch (err) { setIsExtracting(false); }
  };

  const materialsPhotoUrls = job.materialsPhotoUrls || (job.materialsPhotoUrl ? [job.materialsPhotoUrl] : []);
  const allProcessed = materials.length > 0 && materials.every(m => m.status !== 'pending');
  const hasDeliveryPhotos = materialsPhotoUrls.length > 0;
  const canVerifyCriteria = allProcessed && hasDeliveryPhotos;
  const currentVendorReport = selectedVendor ? (job.vendorReports?.[selectedVendor]) : undefined;

  const handleFullVerification = () => {
    const becomingVerified = !job.materialsVerified;
    onUpdate({ materialsVerified: becomingVerified });
    if (becomingVerified) {
      showNotification(
        `${job.name}: Materials Verified`, 
        `Materials list for ${job.address} has been marked as verified.`, 
        'materialsVerified'
      );
      setActiveTab('description'); 
    }
  };

  const handleJobCompletedToggle = () => {
    const becomingComplete = !job.descriptionVerified;
    onUpdate({ descriptionVerified: becomingComplete });
    if (becomingComplete) {
      showNotification(
        `${job.name}: Job Completed`, 
        `Work at ${job.address} has been marked as complete.`, 
        'jobCompleted'
      );
    }
  };

  const handleSalespersonYes = () => {
    setHasIssues(true);
    showNotification(
      `${job.name}: Site Issue Reported`, 
      `A site issue was reported. Salesman: ${job.salesman || 'N/A'}`, 
      'salespersonIssue'
    );
  };

  const getTabStyle = (tab: 'description' | 'materials' | 'salesperson') => {
    const isActive = activeTab === tab;
    let isVerified = false;
    if (tab === 'description') isVerified = !!job.descriptionVerified;
    if (tab === 'materials') isVerified = !!job.materialsVerified;
    if (tab === 'salesperson') isVerified = !!job.salespersonVerified;
    if (isVerified) return `bg-green-50 text-green-700 border-green-200 ${isActive ? 'opacity-100 border-b-green-600' : 'opacity-80 border-b-transparent'}`;
    if (isActive) return 'bg-red-50 text-[#C62828] border-b-2 border-b-[#C62828] opacity-100';
    return 'bg-red-50/40 text-red-400 border-b-2 border-b-transparent opacity-60';
  };

  const isNoCrew = job.assignedTo === t.noCrewAvailable;

  return (
    <div className="flex flex-col min-h-screen bg-white pb-12">
      {viewerUrl && (
        <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center p-4" onClick={() => setViewerUrl(null)}>
          <button onClick={() => setViewerUrl(null)} className="absolute top-6 right-6 text-white p-2"><X size={24} /></button>
          <img src={viewerUrl} className="max-w-full max-h-full object-contain rounded-md shadow-2xl" />
        </div>
      )}

      {renamingVendor && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/50 backdrop-blur-xs" onClick={() => setRenamingVendor(null)}>
          <div className="w-full max-w-[280px] bg-white rounded-2xl p-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-4">{t.renameSupplier}</h3>
            <input 
              type="text" value={renamedValue} onChange={(e) => setRenamedValue(e.target.value)} 
              className="w-full bg-gray-50 border border-gray-100 rounded-xl p-3 text-xs mb-4 focus:outline-none focus:border-blue-500 font-bold uppercase" 
              placeholder={t.enterCrewName} autoFocus
            />
            <div className="flex gap-2">
              <button onClick={() => setRenamingVendor(null)} className="flex-1 py-3 bg-gray-100 text-gray-400 text-[9px] font-black uppercase rounded-lg">{t.cancel}</button>
              <button onClick={handleRenameVendor} className="flex-1 py-3 bg-blue-600 text-white text-[9px] font-black uppercase rounded-lg shadow-md">{t.save}</button>
            </div>
          </div>
        </div>
      )}

      {showCrewMenu && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200" onClick={() => { setShowCrewMenu(false); setIsCustomMode(false); }}>
          <div className="w-full max-w-[280px] bg-white rounded-[2rem] p-5 shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-gray-900 text-[10px] uppercase tracking-widest">{t.assignCrew}</h3>
              <button onClick={() => { setShowCrewMenu(false); setIsCustomMode(false); }} className="p-1 text-gray-300 hover:text-red-500"><X size={18} /></button>
            </div>
            <div className="space-y-2">
              <div className="space-y-1 overflow-y-auto max-h-[250px] pr-1">
                <p className="text-[7px] font-black text-gray-400 uppercase tracking-widest px-1 mb-1">{t.recent}</p>
                {/* No Crew Available option */}
                <button
                  onClick={() => handleAssignCrew(t.noCrewAvailable)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-wide flex items-center justify-between transition-all mb-1 ${job.assignedTo === t.noCrewAvailable ? 'bg-[#C62828] text-white shadow-md' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                >
                  <div className="flex items-center gap-2">
                    <Ban size={10} />
                    {t.noCrewAvailable}
                  </div>
                  {job.assignedTo === t.noCrewAvailable && <Check size={10} />}
                </button>

                {recentCrews.length > 0 ? recentCrews.map((crew) => (
                  <button key={crew} onClick={() => handleAssignCrew(crew)} className={`w-full text-left px-3 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-wide flex items-center justify-between transition-all mb-1 ${job.assignedTo === crew ? 'bg-red-50 text-[#C62828] border border-red-100' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>
                    {crew} {job.assignedTo === crew && <Check size={10} />}
                  </button>
                )) : <p className="text-[8px] text-gray-300 font-bold uppercase tracking-widest text-center py-4">No recent crews</p>}
              </div>
              <div className="pt-2 border-t border-gray-100">
                {!isCustomMode ? <button onClick={() => setIsCustomMode(true)} className="w-full py-2.5 bg-gray-50 text-gray-400 text-[9px] font-black uppercase tracking-widest rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"><Plus size={12} />{t.custom}</button> : (
                  <form onSubmit={handleCustomCrewSubmit} className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                    <input type="text" value={customCrewName} onChange={(e) => setCustomCrewName(e.target.value)} placeholder={t.enterCrewName} autoFocus className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-[10px] font-black uppercase tracking-wide focus:outline-none focus:border-[#C62828] transition-all" />
                    <div className="flex gap-2"><button type="button" onClick={() => setIsCustomMode(false)} className="flex-1 py-2 text-[8px] font-black uppercase tracking-widest text-gray-400">{t.cancel}</button><button type="submit" className="flex-1 py-2 bg-[#C62828] text-white text-[8px] font-black uppercase tracking-widest rounded-lg shadow-sm">{t.save}</button></div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white px-4 py-3 border-b border-gray-100 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1 -ml-1 text-gray-400 hover:text-gray-600 transition-colors"><ChevronLeft size={22} /></button>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-black text-gray-900 leading-tight truncate">{job.name}</h2>
            <div className="flex items-center gap-1 text-gray-400 truncate">
              <MapPin size={8} /> <p className="text-[9px] font-bold uppercase tracking-tight truncate">{job.address}</p>
            </div>
          </div>
          {job.materialsVerified && <CheckCircle2 size={18} className="text-green-600 shrink-0" />}
        </div>
        <div className="flex gap-1 mt-3 w-full px-1">
          <button onClick={() => setActiveTab('description')} className={`flex-1 px-1 py-2 text-[9px] font-black uppercase tracking-tighter transition-all rounded-t-lg truncate text-center ${getTabStyle('description')}`}>{t.description}{job.descriptionVerified && <Check size={8} className="inline ml-1" />}</button>
          <button onClick={() => { setActiveTab('materials'); setSelectedVendor(null); }} className={`flex-1 px-1 py-2 text-[9px] font-black uppercase tracking-tighter transition-all rounded-t-lg relative truncate text-center ${getTabStyle('materials')}`}>{t.materials}{job.materialsVerified && <Check size={8} className="inline ml-1" />}</button>
          <button onClick={() => setActiveTab('salesperson')} className={`flex-1 px-1 py-2 text-[9px] font-black uppercase tracking-tighter transition-all rounded-t-lg truncate text-center ${getTabStyle('salesperson')}`}>{job.salesman || t.salesperson}{job.salespersonVerified && <Check size={8} className="inline ml-1" />}</button>
        </div>
      </div>

      <div className="flex-1 p-4">
        {activeTab === 'description' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {isAdmin && (
              <button onClick={() => setShowCrewMenu(true)} className={`w-full border rounded-xl px-4 py-3 flex items-center justify-between transition-all shadow-sm active:scale-[0.99] ${isNoCrew ? 'bg-[#C62828] border-[#C62828] text-white' : (job.assignedTo ? 'bg-green-50 border-green-100 text-green-700' : 'bg-red-50 border-red-100 text-[#C62828]')}`}>
                <div className="flex items-center gap-2">
                  {isNoCrew ? <Ban size={16} /> : <Users size={16} />}
                  <span className="flex items-center justify-center text-[10px] font-black uppercase tracking-widest min-h-[20px] text-center leading-none">{t.assignCrew}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center text-[10px] font-black uppercase min-h-[20px] text-center leading-none">{job.assignedTo || t.unassigned}</span>
                  <ChevronDown size={14} />
                </div>
              </button>
            )}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t.jobDesc}</h3>
                {isTranslating && (
                  <div className="flex items-center gap-1.5 animate-in fade-in">
                    <Loader2 size={10} className="animate-spin text-blue-500" />
                    <span className="text-[8px] font-black text-blue-500 uppercase tracking-widest">{t.translating}</span>
                  </div>
                )}
              </div>
              {isAdmin ? (
                <textarea ref={descTextAreaRef} value={localDescription} onChange={(e) => handleDescChange(e.target.value)} onInput={(e) => adjustHeight(e.currentTarget)} className="w-full bg-gray-50 border border-gray-100 rounded-xl p-3 text-[10px] font-normal min-h-[100px] outline-none whitespace-pre-wrap overflow-hidden resize-none leading-relaxed" placeholder="Paste instructions here..." />
              ) : <p className="text-[10px] font-normal text-gray-700 leading-relaxed bg-gray-50 rounded-xl p-3 whitespace-pre-wrap">{localDescription || "No instructions."}</p>}
              <div className="space-y-2 mt-2">
                {(job.extraInstructions || []).map((text, idx) => (
                  <div key={idx} className="relative group">
                    {isAdmin ? (
                      <div className="relative">
                        <textarea value={text} onChange={(e) => handleExtraInstructionChange(idx, e.target.value)} onInput={(e) => adjustHeight(e.currentTarget)} className="extra-instruction-textarea w-full bg-gray-50 border border-gray-100 rounded-xl p-3 text-[10px] font-normal min-h-[60px] outline-none resize-none leading-relaxed overflow-hidden" placeholder="Line item details..." />
                        <button onClick={() => handleRemoveExtraInstruction(idx)} className="absolute top-2 right-2 p-1 text-gray-300 hover:text-red-500"><X size={14} /></button>
                      </div>
                    ) : <p className="text-[10px] font-normal text-gray-700 leading-relaxed bg-gray-50 rounded-xl p-3 whitespace-pre-wrap">{text}</p>}
                  </div>
                ))}
                {isAdmin && <div className="flex justify-start"><button onClick={handleAddExtraInstruction} className="p-1.5 bg-gray-100 text-gray-400 hover:text-[#C62828] hover:bg-red-50 rounded-lg transition-all active:scale-95 flex items-center gap-1.5" title="Add line item"><Plus size={14} /><span className="text-[8px] font-black uppercase tracking-widest">Add line item</span></button></div>}
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t.jobPhotos}</h3>
              <div className="grid grid-cols-3 gap-2">
                {(job.descriptionPhotoUrls || []).map((url, idx) => (
                  <div key={idx} className="aspect-square rounded-lg overflow-hidden border border-gray-100 relative group"><img src={url} className="w-full h-full object-cover cursor-pointer" onClick={() => setViewerUrl(url)} />{isAdmin && <button onClick={() => onUpdate({ descriptionPhotoUrls: job.descriptionPhotoUrls?.filter((_, i) => i !== idx) })} className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-md opacity-0 group-hover:opacity-100"><Trash2 size={10}/></button>}</div>
                ))}
                {isAdmin && <button onClick={() => descPhotoInputRef.current?.click()} className="aspect-square rounded-lg border border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:text-[#C62828] transition-all"><Camera size={18}/><input type="file" ref={descPhotoInputRef} className="hidden" accept="image/*" capture="environment" onChange={(e) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => onUpdate({ descriptionPhotoUrls: [...(job.descriptionPhotoUrls || []), reader.result as string] }); reader.readAsDataURL(file); } }} /></button>}
              </div>
            </div>
            <div className="pt-4"><button onClick={handleJobCompletedToggle} className={`w-full py-4 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md ${job.descriptionVerified ? 'bg-green-600 text-white' : 'bg-red-50 text-[#C62828] border border-red-100 animate-pulse'}`}><CheckCircle2 size={16} />{job.descriptionVerified ? t.completed : t.jobCompleted}</button></div>
          </div>
        )}

        {activeTab === 'materials' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            {!selectedVendor ? (
              <div className="space-y-3">
                <div className="space-y-2">
                  {vendors.map(vendor => {
                    const items = materials.filter(m => (m.vendor || '').trim() === (vendor === t.noVendors ? '' : vendor));
                    const processed = items.filter(i => i.status !== 'pending').length;
                    const total = items.length;
                    const hasIssueInVendor = items.some(i => i.status === 'missing' || i.status === 'discrepancy');
                    const vendorReportStatus = job.vendorReports?.[vendor];
                    const isVendorNotDelivered = vendorReportStatus === 'not_delivered';
                    const isVendorDelivered = vendorReportStatus === 'delivered';

                    const isVendorVerified = (processed === total && total > 0) || isVendorNotDelivered || isVendorDelivered;
                    let btnColorClass = isVendorVerified ? 'bg-green-50 border-green-100' : 'bg-red-50/70 border-red-100';
                    let iconColorClass = 'text-gray-400';

                    if (isVendorNotDelivered) { iconColorClass = 'text-red-500'; }
                    else if (isVendorDelivered) { iconColorClass = hasIssueInVendor ? 'text-red-500' : 'text-green-500'; }
                    else if (job.materialsVerified) { btnColorClass = 'bg-green-50 border-green-100'; }

                    return (
                      <div key={vendor} className="flex gap-1.5 items-center">
                        <button onClick={() => setSelectedVendor(vendor)} className={`flex-1 rounded-xl border p-2 flex items-center justify-between group active:scale-[0.99] transition-all ${btnColorClass}`}>
                          <div className="flex items-center gap-2 min-w-0">
                            <div className={`p-1.5 rounded-lg bg-white/50 ${iconColorClass} shrink-0`}><Store size={12} /></div>
                            <div className="text-left min-w-0">
                              <h4 className="font-black text-gray-900 text-[9px] uppercase truncate max-w-[140px] leading-none">{vendor}</h4>
                              <p className="text-[6px] font-black text-gray-400 uppercase tracking-widest mt-1">{processed}/{total} {t.verified}</p>
                            </div>
                          </div>
                          <ArrowRight size={12} className="text-gray-300 shrink-0" />
                        </button>
                        {isAdmin && !job.materialsVerified && (
                          <div className="flex flex-col gap-1">
                            <button 
                              onClick={() => { setRenamingVendor(vendor); setRenamedValue(vendor === t.noVendors ? '' : vendor); }} 
                              className="p-1 bg-blue-50 text-blue-600 rounded transition-all active:scale-90 border border-blue-100" 
                              title={t.renameSupplier}
                            >
                              <Edit2 size={10} />
                            </button>
                            <button 
                              onClick={() => setVendorToDelete(vendor)} 
                              className="p-1 bg-red-50 text-red-600 rounded transition-all active:scale-90 border border-red-100" 
                              title={t.delete}
                            >
                              <Trash2 size={10} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 space-y-2">
                  <div className="flex items-center justify-between px-1"><h4 className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t.materialsVerificationPhoto}</h4>{hasDeliveryPhotos && <Check size={12} className="text-green-600" strokeWidth={3} />}</div>
                  <div className="grid grid-cols-4 gap-2 mb-2">
                    {materialsPhotoUrls.map((url, idx) => (
                      <div key={idx} className="aspect-square rounded-lg overflow-hidden border border-gray-200 relative group"><img src={url} className="w-full h-full object-cover cursor-pointer" onClick={() => setViewerUrl(url)} />{!job.materialsVerified && <button onClick={() => onUpdate({ materialsPhotoUrls: materialsPhotoUrls.filter((_, i) => i !== idx) })} className="absolute top-0.5 right-0.5 p-0.5 bg-black/60 text-white rounded opacity-0 group-hover:opacity-100"><X size={10} /></button>}</div>
                    ))}
                    {!job.materialsVerified && <button onClick={() => materialsPhotoInputRef.current?.click()} className="aspect-square rounded-lg border border-dashed border-gray-200 bg-gray-50 flex items-center justify-center text-gray-400 hover:text-[#C62828] transition-colors"><Camera size={18} /></button>}
                  </div>
                  <input type="file" ref={materialsPhotoInputRef} className="hidden" accept="image/*" capture="environment" onChange={(e) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => onUpdate({ materialsPhotoUrls: [...materialsPhotoUrls, reader.result as string] }); reader.readAsDataURL(file); } }} />
                </div>
                
                {isStrictAdmin && !job.materialsVerified && (
                  <div className="mb-2 flex justify-center pt-4 border-t border-gray-50">
                    <input type="file" ref={pdfInputRef} className="hidden" accept="application/pdf" onChange={handlePdfUpload} />
                    <button onClick={() => pdfInputRef.current?.click()} disabled={isExtracting} className="flex items-center justify-center gap-2 py-2.5 px-6 bg-[#D32F2F] text-white rounded-xl shadow-lg shadow-red-50 hover:scale-[1.01] active:scale-95 disabled:opacity-50 transition-all">{isExtracting ? <Loader2 className="animate-spin" size={14} /> : <FileText size={14} />}<span className="text-[10px] font-black uppercase tracking-widest">{isExtracting ? t.extracting : t.addMaterialList}</span></button>
                  </div>
                )}

                <div className="pt-4"><button onClick={handleFullVerification} disabled={!job.materialsVerified && !canVerifyCriteria} className={`w-full py-4 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md ${job.materialsVerified ? 'bg-green-600 text-white' : `bg-red-50 text-[#C62828] border border-red-100 ${canVerifyCriteria ? 'animate-pulse' : 'opacity-60 cursor-not-allowed'}`}`}><CheckCircle2 size={16} />{job.materialsVerified ? t.verifiedAction : t.markVerified}</button></div>
              </div>
            ) : (
              <div className="space-y-4 animate-in slide-in-from-right-4 duration-200">
                <div className="flex items-center justify-between"><button onClick={() => setSelectedVendor(null)} className="flex items-center gap-1 text-[#C62828] text-[9px] font-black uppercase"><ChevronLeft size={16} /> {t.back}</button></div>
                <h3 className="text-lg font-black text-gray-900 uppercase truncate">{selectedVendor}</h3>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 space-y-3">
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest text-center">
                    {(selectedVendor?.toLowerCase().includes('yard') || selectedVendor?.toLowerCase().includes('shop')) ? t.vendorStatusYard : t.vendorStatus}
                  </p>
                  <div className="flex gap-2"><button onClick={() => handleVendorReport('not_delivered')} disabled={job.materialsVerified} className={`flex-1 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${currentVendorReport === 'not_delivered' ? 'bg-[#C62828] text-white shadow-md' : 'bg-white border border-gray-200 text-gray-400'}`}>{t.markAllMissing}</button><button onClick={() => handleVendorReport('delivered')} disabled={job.materialsVerified} className={`flex-1 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${currentVendorReport === 'delivered' ? 'bg-green-600 text-white shadow-md' : 'bg-white border border-gray-200 text-gray-400'}`}>{t.markAllDelivered}</button></div>
                </div>
                <div className={`space-y-1.5 transition-opacity duration-300 ${currentVendorReport === 'delivered' ? 'opacity-100' : 'opacity-30 pointer-events-none'}`}>
                  {materials.filter(m => (m.vendor || '').trim() === (selectedVendor === t.noVendors ? '' : selectedVendor)).map(material => (
                    <div key={material.id} className={`border rounded-xl px-3 py-2 flex items-center justify-between gap-3 ${material.status === 'delivered' ? 'bg-green-50 border-green-100' : (material.status === 'missing' || material.status === 'discrepancy') ? 'bg-red-50 border-red-100' : 'bg-white border-gray-100'}`}>
                      <div className="min-w-0 flex-1"><h5 className="font-black text-[10px] leading-tight truncate text-gray-900">{material.name}</h5><p className="text-[7px] font-bold text-gray-400 uppercase">{t.expected}: {material.expectedQuantity}</p></div>
                      <div className="flex items-center gap-1"><button onClick={() => handleToggleMissing(material)} disabled={job.materialsVerified} className={`p-2 rounded-lg transition-all ${material.status === 'missing' || material.status === 'discrepancy' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-400'}`}><X size={16}/></button><button onClick={() => handleToggleCheck(material)} disabled={job.materialsVerified} className={`p-2 rounded-lg transition-all ${material.status === 'delivered' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-400'}`}><Check size={16} /></button></div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'salesperson' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 shadow-sm"><p className="text-[11px] font-black text-gray-900 leading-tight mb-4 text-center">{t.salespersonQuestion.replace('{name}', job.salesman || t.salesperson)}</p><div className="flex gap-3"><button onClick={() => { setHasIssues(false); onUpdate({ salespersonNotes: '', salespersonPhotoUrls: [] }); }} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm ${hasIssues === false ? 'bg-green-600 text-white' : `bg-red-50 text-[#C62828] border border-red-100 ${hasIssues === null ? 'animate-pulse' : ''}`}`}>{t.no}</button><button onClick={handleSalespersonYes} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm ${hasIssues === true ? 'bg-[#C62828] text-white' : `bg-red-50 text-[#C62828] border border-red-100 ${hasIssues === null ? 'animate-pulse' : ''}`}`}>{t.yes}</button></div></div>
            {hasIssues === true && (
              <div className="space-y-6 animate-in slide-in-from-top-4 duration-300">
                <div className="space-y-2"><h3 className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t.jobIssues}</h3><textarea ref={salesTextAreaRef} value={localSalesNotes} onChange={(e) => handleSalesNotesChange(e.target.value)} onInput={(e) => adjustHeight(e.currentTarget)} className="w-full bg-gray-50 border border-gray-100 rounded-xl p-3 text-[10px] font-normal min-h-[100px] outline-none whitespace-pre-wrap overflow-hidden resize-none leading-relaxed" placeholder="Describe any issues..." /></div>
                <div className="space-y-2"><h3 className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t.issuePhotos}</h3><div className="grid grid-cols-3 gap-2">{(job.salespersonPhotoUrls || []).map((url, idx) => (<div key={idx} className="aspect-square rounded-lg overflow-hidden border border-gray-100 relative group"><img src={url} className="w-full h-full object-cover cursor-pointer" onClick={() => setViewerUrl(url)} /><button onClick={() => onUpdate({ salespersonPhotoUrls: job.salespersonPhotoUrls?.filter((_, i) => i !== idx) })} className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-md opacity-0 group-hover:opacity-100"><Trash2 size={10}/></button></div>))}<button onClick={() => salesPhotoInputRef.current?.click()} className="aspect-square rounded-lg border border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:text-[#C62828] transition-all"><Camera size={18}/><input type="file" ref={salesPhotoInputRef} className="hidden" accept="image/*" capture="environment" onChange={(e) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => onUpdate({ salespersonPhotoUrls: [...(job.salespersonPhotoUrls || []), reader.result as string] }); reader.readAsDataURL(file); } }} /></button></div></div>
              </div>
            )}
            {hasIssues !== null && <div className="pt-4"><button onClick={() => onUpdate({ salespersonVerified: !job.salespersonVerified })} className={`w-full py-4 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md ${job.salespersonVerified ? 'bg-green-600 text-white' : `bg-red-50 text-[#C62828] border border-red-100 ${hasIssues === true && !job.salespersonVerified ? 'animate-pulse' : ''}`}`}><CheckCircle2 size={16} />{job.salespersonVerified ? t.completed : t.completed}</button></div>}
          </div>
        )}
      </div>

      {vendorToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/50 backdrop-blur-xs"><div className="w-full max-w-[280px] bg-white rounded-2xl p-6 shadow-2xl text-center"><AlertTriangle size={24} className="mx-auto mb-4 text-[#C62828]" /><h3 className="text-sm font-black uppercase text-gray-900 mb-2">{t.remove} {vendorToDelete}?</h3><div className="flex gap-2"><button onClick={() => setVendorToDelete(null)} className="flex-1 py-3 bg-gray-100 text-gray-400 text-[9px] font-black uppercase rounded-lg">{t.cancel}</button><button onClick={() => handleDeleteVendor(vendorToDelete)} className="flex-1 py-3 bg-[#C62828] text-white text-[9px] font-black uppercase rounded-lg shadow-md">{t.delete}</button></div></div></div>
      )}

      {reportingIssueId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-[280px] bg-white rounded-2xl p-4 shadow-2xl">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-red-600 mb-4">{t.reportIssue}</h3>
            <textarea value={discrepancyNote} onChange={(e) => setDiscrepancyNote(e.target.value)} className="w-full bg-gray-50 border border-gray-100 rounded-xl p-3 text-xs min-h-[80px] mb-4" placeholder="Briefly explain..." />
            
            <div className="grid grid-cols-3 gap-1.5 mb-6">
              {discrepancyPhotos.map((url, idx) => (
                <div key={idx} className="aspect-square relative rounded-lg overflow-hidden border border-gray-100 group">
                  <img src={url} className="w-full h-full object-cover" />
                  <button onClick={() => setDiscrepancyPhotos(prev => prev.filter((_, i) => i !== idx))} className="absolute top-0.5 right-0.5 p-0.5 bg-black/50 text-white rounded"><X size={10} /></button>
                </div>
              ))}
              <button onClick={() => discrepancyPhotoInputRef.current?.click()} className="aspect-square rounded-lg border border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center gap-1 text-gray-400">
                <Camera size={18} />
                <span className="text-[7px] font-black uppercase">Add Photo</span>
                <input type="file" ref={discrepancyPhotoInputRef} className="hidden" accept="image/*" capture="environment" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => setDiscrepancyPhotos(prev => [...prev, reader.result as string]);
                    reader.readAsDataURL(file);
                  }
                }} />
              </button>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setReportingIssueId(null)} className="flex-1 py-3 bg-gray-100 text-gray-400 text-[9px] font-black uppercase rounded-lg">Cancel</button>
              <button onClick={handleSaveIssue} className="flex-1 py-3 bg-[#C62828] text-white text-[9px] font-black uppercase rounded-lg">Report</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
