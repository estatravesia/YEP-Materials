
import React, { useState, useMemo } from 'react';
import { Job, Language, UserRole } from '../types';
import { translations } from '../translations';
import { 
  LayoutGrid, 
  ListChecks, 
  AlertTriangle, 
  Calendar, 
  AlertCircle, 
  Camera, 
  X, 
  Ban, 
  Download, 
  CheckCircle,
  History,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Store,
  Clock,
  Filter,
  User,
  Check,
  MessageSquare
} from 'lucide-react';

interface AdminJobViewProps {
  onUpdateJob: (jobId: string, updates: Partial<Job>) => void;
  onDeleteJob: (jobId: string) => void;
  jobs: Job[];
  allJobs: Job[];
  language: Language;
  onUnverifiedClick?: () => void;
  userRole: UserRole;
}

const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatShortDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[1]}/${parts[2]}`;
};

export const AdminJobView: React.FC<AdminJobViewProps> = ({ allJobs, language, onUpdateJob, onUnverifiedClick, userRole }) => {
  const t = translations[language];
  const [activeTab, setActiveTab] = useState<'sync' | 'reports' | 'reconciled'>('sync');
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [reconcilingItem, setReconcilingItem] = useState<{jobId: string, materialId?: string, type: 'material' | 'salesperson'} | null>(null);
  const [reconciliationNote, setReconciliationNote] = useState('');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  
  const isActualAdmin = userRole === 'admin';

  const uniqueSalesmen = useMemo(() => {
    const set = new Set<string>();
    allJobs.forEach(j => { if (j.salesman) set.add(j.salesman); });
    return Array.from(set).sort();
  }, [allJobs]);

  const discrepancies = useMemo(() => {
    const reports: any[] = [];
    allJobs.forEach(job => {
      job.materials
        .filter(m => (m.status === 'discrepancy' || m.status === 'missing') && !m.reconciled)
        .forEach(m => {
          reports.push({
            ...m,
            reportType: 'material',
            reportId: `mat-${job.id}-${m.id}`,
            jobId: job.id,
            jobName: job.name,
            jobDate: job.date,
            jobAddress: job.address,
            salesman: job.salesman
          });
        });
      
      const hasSalesIssues = (job.salespersonNotes && job.salespersonNotes.trim() !== '') || (job.salespersonPhotoUrls && job.salespersonPhotoUrls.length > 0);
      if (job.salespersonVerified && hasSalesIssues && !job.salespersonReconciled) {
        reports.push({
          reportType: 'salesperson',
          reportId: `sales-${job.id}`,
          jobId: job.id,
          jobName: job.name,
          jobDate: job.date,
          jobAddress: job.address,
          salesman: job.salesman,
          note: job.salespersonNotes, // Original note
          photos: job.salespersonPhotoUrls,
          status: 'issue',
          name: 'Salesperson Reported Issue'
        });
      }
    });
    return reports;
  }, [allJobs]);

  // Updated Change: count total resolved report items across all time (or per your business logic, usually total for history)
  const resolvedTotalCount = useMemo(() => {
    let count = 0;
    allJobs.forEach(job => {
      const reconciledMaterialsCount = job.materials.filter(m => m.reconciled).length;
      const salespersonReconciledCount = job.salespersonReconciled ? 1 : 0;
      count += reconciledMaterialsCount + salespersonReconciledCount;
    });
    return count;
  }, [allJobs]);

  const [expandedReports, setExpandedReports] = useState<Set<string>>(
    new Set(discrepancies.map(d => d.reportId))
  );
  
  const [calendarViewDate, setCalendarViewDate] = useState(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(new Date());
  const [reconciledViewMode, setReconciledViewMode] = useState<'day' | 'week' | 'month'>('week');
  
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportFilters, setExportFilters] = useState<Set<'reconciled' | 'unreconciled' | 'salesman'>>(new Set(['reconciled']));
  const [exportSalesman, setExportSalesman] = useState<string>('');
  const [exportStartDate, setExportStartDate] = useState<string>(formatLocalDate(new Date()));
  const [exportEndDate, setExportEndDate] = useState<string>(formatLocalDate(new Date()));
  const [exportCalendarMonth, setExportCalendarMonth] = useState(new Date());

  const reconciliationCount = discrepancies.length;

  const getWeekRange = (date: Date) => {
    const start = new Date(date);
    start.setDate(date.getDate() - date.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start: formatLocalDate(start), end: formatLocalDate(end) };
  };

  const weekRange = getWeekRange(selectedCalendarDate);
  const selectedDayStr = formatLocalDate(selectedCalendarDate);

  const reconciledDiscrepanciesInWeek = useMemo(() => {
    const list: any[] = [];
    allJobs.forEach(job => {
      const dateMatch = job.date >= weekRange.start && job.date <= weekRange.end;
      if (!dateMatch) return;

      job.materials
        .filter(m => (m.status === 'discrepancy' || m.status === 'missing') && m.reconciled)
        .forEach(m => {
          list.push({ ...m, reportType: 'material', reportId: `mat-${job.id}-${m.id}`, jobId: job.id, jobName: job.name, jobDate: job.date, jobAddress: job.address, salesman: job.salesman });
        });

      if (job.salespersonReconciled) {
        list.push({ reportType: 'salesperson', reportId: `sales-${job.id}`, jobId: job.id, jobName: job.name, jobDate: job.date, jobAddress: job.address, salesman: job.salesman, name: 'Salesperson Reported Issue', note: job.salespersonNotes, photos: job.salespersonPhotoUrls, reconciled: true });
      }
    });
    return list.sort((a, b) => b.jobDate.localeCompare(a.jobDate));
  }, [allJobs, weekRange]);

  const unreconciledDiscrepanciesOnDay = discrepancies.filter(item => item.jobDate === selectedDayStr);

  const formatDateLine = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const weekday = date.toLocaleDateString(language === 'en' ? 'en-US' : 'es-ES', { weekday: 'long' });
    return `${weekday}, ${month}/${year}`;
  };

  const groupedReconciled = (reconciledViewMode === 'day' 
    ? reconciledDiscrepanciesInWeek.filter(i => i.jobDate === selectedDayStr)
    : reconciledDiscrepanciesInWeek
  ).reduce((acc, item) => {
    if (!acc[item.jobDate]) acc[item.jobDate] = [];
    acc[item.jobDate].push(item);
    return acc;
  }, {} as Record<string, typeof reconciledDiscrepanciesInWeek>);

  const toggleExpand = (id: string) => {
    const next = new Set(expandedItems);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedItems(next);
  };

  const toggleReport = (id: string) => {
    const next = new Set(expandedReports);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedReports(next);
  };

  const handleDayClick = (day: Date) => {
    setSelectedCalendarDate(day);
    if (reconciledViewMode === 'day') setCalendarViewDate(day);
    const dStr = formatLocalDate(day);
    setTimeout(() => {
      const element = document.getElementById(`reconciled-group-${dStr}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const moveCalendarDate = (offset: number) => {
    const next = new Date(calendarViewDate);
    if (reconciledViewMode === 'month') {
      next.setMonth(next.getMonth() + offset);
    } else if (reconciledViewMode === 'week') {
      next.setDate(next.getDate() + (offset * 7));
    } else {
      next.setDate(next.getDate() + offset);
      setSelectedCalendarDate(new Date(next));
    }
    setCalendarViewDate(next);
  };

  const handleStartReconcile = (jobId: string, type: 'material' | 'salesperson', materialId?: string) => {
    if (!isActualAdmin) return;
    setReconcilingItem({ jobId, materialId, type });
    setReconciliationNote('');
  };

  const handleFinishReconcile = () => {
    if (!reconcilingItem || !isActualAdmin) return;
    const { jobId, materialId, type } = reconcilingItem;
    const job = allJobs.find(j => j.id === jobId);
    if (!job) return;

    if (type === 'material' && materialId) {
      const updatedMaterials = job.materials.map(m => 
        m.id === materialId ? { ...m, reconciled: true, note: `${reconciliationNote || ''} (Original: ${m.note || 'None'})`.trim() } : m
      );
      onUpdateJob(jobId, { materials: updatedMaterials });
    } else if (type === 'salesperson') {
      // For salesperson issues, we save the reconciliation note specifically
      onUpdateJob(jobId, { 
        salespersonReconciled: true, 
        salespersonNotes: `RESOLUTION: ${reconciliationNote || 'None'}\n\nORIGINAL ISSUE: ${job.salespersonNotes || 'None'}`
      });
    }
    
    setReconcilingItem(null);
  };

  const handleUnreconcile = (jobId: string, type: 'material' | 'salesperson', materialId?: string) => {
    if (!isActualAdmin) return;
    const job = allJobs.find(j => j.id === jobId);
    if (!job) return;

    if (type === 'material' && materialId) {
      const updatedMaterials = job.materials.map(m => 
        m.id === materialId ? { ...m, reconciled: false } : m
      );
      onUpdateJob(jobId, { materials: updatedMaterials });
    } else if (type === 'salesperson') {
      onUpdateJob(jobId, { salespersonReconciled: false });
    }
  };

  const exportToCSV = () => {
    const dataToExport = allJobs.flatMap(job => {
      const reports: any[] = [];
      const dateMatch = job.date >= exportStartDate && job.date <= exportEndDate;
      const salesmanMatch = !exportSalesman || job.salesman === exportSalesman;
      if (!dateMatch || !salesmanMatch) return [];
      if (exportFilters.has('reconciled') || exportFilters.has('unreconciled')) {
        job.materials.forEach(m => {
          const isIssue = (m.status === 'discrepancy' || m.status === 'missing');
          if (!isIssue) return;
          if (exportFilters.has('reconciled') && m.reconciled) {
            reports.push({ ...m, jobName: job.name, jobDate: job.date, jobAddress: job.address, salesman: job.salesman, reportType: 'Material' });
          }
          if (exportFilters.has('unreconciled') && !m.reconciled) {
            reports.push({ ...m, jobName: job.name, jobDate: job.date, jobAddress: job.address, salesman: job.salesman, reportType: 'Material' });
          }
        });
      }
      const hasSalesIssues = (job.salespersonNotes && job.salespersonNotes.trim() !== '') || (job.salespersonPhotoUrls && job.salespersonPhotoUrls.length > 0);
      if (job.salespersonVerified && hasSalesIssues) {
         if (exportFilters.has('salesman')) {
           reports.push({ name: 'Salesperson Issue', status: 'issue', vendor: 'N/A', expectedQuantity: 0, note: job.salespersonNotes, jobName: job.name, jobDate: job.date, jobAddress: job.address, salesman: job.salesman, reportType: 'Salesperson', reconciled: job.salespersonReconciled });
         } else {
           if (exportFilters.has('reconciled') && job.salespersonReconciled) { reports.push({ name: 'Salesperson Issue', status: 'issue', vendor: 'N/A', expectedQuantity: 0, note: job.salespersonNotes, jobName: job.name, jobDate: job.date, jobAddress: job.address, salesman: job.salesman, reportType: 'Salesperson', reconciled: true }); }
           if (exportFilters.has('unreconciled') && !job.salespersonReconciled) { reports.push({ name: 'Salesperson Issue', status: 'issue', vendor: 'N/A', expectedQuantity: 0, note: job.salespersonNotes, jobName: job.name, jobDate: job.date, jobAddress: job.address, salesman: job.salesman, reportType: 'Salesperson', reconciled: false }); }
         }
      }
      return reports;
    });
    if (dataToExport.length === 0) { alert(`No issues matching your filters found in this range.`); return; }
    
    // Improved CSV logic with mandatory double-quotes for all string fields to support multi-line data
    const esc = (v: any) => {
      const str = String(v ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    
    const headers = ["Type", "Job Name", "Salesman", "Date", "Address", "Material/Issue", "Status", "Vendor", "Ordered/Expected", "Note", "Reconciled"];
    const rows = dataToExport.map(item => [
      esc(item.reportType), 
      esc(item.jobName), 
      esc(item.salesman || "N/A"), 
      esc(item.jobDate), 
      esc(item.jobAddress), 
      esc(item.name), 
      esc(item.status), 
      esc(item.vendor || "N/A"), 
      item.expectedQuantity, 
      esc(item.note), 
      item.reconciled ? "YES" : "NO"
    ]);
    
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url); 
    link.setAttribute("download", `YEP_Export_${exportStartDate}_to_${exportEndDate}.csv`); 
    link.style.visibility = 'hidden';
    document.body.appendChild(link); 
    link.click(); 
    document.body.removeChild(link); 
    setIsExportModalOpen(false);
  };

  const getCalendarDays = (viewDate: Date, mode: 'day' | 'week' | 'month') => {
    if (mode === 'day') return [new Date(viewDate)];
    if (mode === 'week') { const start = new Date(viewDate); start.setDate(viewDate.getDate() - viewDate.getDay()); return Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; }); }
    const daysArr = []; const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1); const startDay = firstDay.getDay();
    for (let i = 0; i < startDay; i++) { const d = new Date(firstDay); d.setDate(firstDay.getDate() - (startDay - i)); daysArr.push(d); }
    const date = new Date(firstDay); while (date.getMonth() === viewDate.getMonth()) { daysArr.push(new Date(date)); date.setDate(date.getDate() + 1); }
    while(daysArr.length < (daysArr.length > 35 ? 42 : 35)) { const d = new Date(date); daysArr.push(d); date.setDate(date.getDate() + 1); }
    return daysArr;
  };

  const calendarDays = getCalendarDays(calendarViewDate, reconciledViewMode);
  const exportDays = getCalendarDays(exportCalendarMonth, 'month');

  return (
    <div className="space-y-6 pb-6">
      {viewerUrl && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4" onClick={() => setViewerUrl(null)}>
          <button onClick={() => setViewerUrl(null)} className="absolute top-6 right-6 p-4 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors"><X size={24} /></button>
          <img src={viewerUrl} alt="Full size" className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl" onClick={e => e.stopPropagation()} />
        </div>
      )}

      {isExportModalOpen && isActualAdmin && (
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setIsExportModalOpen(false)}>
          <div className="w-full max-w-[280px] bg-white rounded-[1.5rem] p-4 shadow-2xl animate-in zoom-in-95 duration-200 overflow-y-auto max-h-[95vh]" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2"><div className="p-1.5 bg-gray-900 text-white rounded-lg"><Download size={14}/></div><h3 className="text-[10px] font-black text-gray-900 uppercase tracking-widest">{t.exportCsv}</h3></div>
              <button onClick={() => setIsExportModalOpen(false)} className="p-1 text-gray-300 hover:text-red-500 transition-colors"><X size={18}/></button>
            </div>
            <div className="space-y-3">
              <div className="flex bg-gray-100 p-0.5 rounded-lg">
                <button onClick={() => { const next = new Set(exportFilters); if (next.has('unreconciled')) next.delete('unreconciled'); else next.add('unreconciled'); setExportFilters(next); }} className={`flex-1 py-1.5 text-[8px] font-black uppercase tracking-widest rounded-md transition-all ${exportFilters.has('unreconciled') ? 'bg-[#C62828] text-white shadow-sm' : 'text-gray-400'}`}>Unrec</button>
                <button onClick={() => { const next = new Set(exportFilters); if (next.has('reconciled')) next.delete('reconciled'); else next.add('reconciled'); setExportFilters(next); }} className={`flex-1 py-1.5 text-[8px] font-black uppercase tracking-widest rounded-md transition-all ${exportFilters.has('reconciled') ? 'bg-green-600 text-white shadow-sm' : 'text-gray-400'}`}>Rec</button>
                <button onClick={() => { const next = new Set(exportFilters); if (next.has('salesman')) next.delete('salesman'); else { next.add('salesman'); } setExportFilters(next); }} className={`flex-1 py-1.5 text-[8px] font-black uppercase tracking-widest rounded-md transition-all ${exportFilters.has('salesman') ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400'}`}>Sales</button>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1 px-1"><User size={10} className="text-gray-400" /><h4 className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Salesman</h4></div>
                <div className="relative">
                  <select value={exportSalesman} onChange={(e) => setExportSalesman(e.target.value)} className="w-full appearance-none bg-gray-50 border border-gray-100 rounded-lg px-2 py-1.5 text-[9px] font-black uppercase tracking-wide text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#C62828] transition-all cursor-pointer"><option value="">ALL SALESMEN</option>{uniqueSalesmen.map(name => (<option key={name} value={name}>{name.toUpperCase()}</option>))}</select>
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400"><ChevronDown size={12} /></div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between"><h4 className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Date Range</h4><div className="flex items-center gap-1.5"><button onClick={() => setExportCalendarMonth(new Date(exportCalendarMonth.getFullYear(), exportCalendarMonth.getMonth() - 1))} className="p-1 hover:bg-gray-200 rounded text-gray-400"><ChevronLeft size={12}/></button><span className="text-[8px] font-black text-gray-900 uppercase">{exportCalendarMonth.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span><button onClick={() => setExportCalendarMonth(new Date(exportCalendarMonth.getFullYear(), exportCalendarMonth.getMonth() + 1))} className="p-1 hover:bg-gray-200 rounded text-gray-400"><ChevronRight size={12}/></button></div></div>
                <div className="grid grid-cols-7 gap-0.5">{['S','M','T','W','T','F','S'].map(d => <div key={d} className="text-center text-[6px] font-black text-gray-300 uppercase">{d}</div>)}{exportDays.map((day, idx) => { const dStr = formatLocalDate(day); const isSelected = dStr === exportStartDate || dStr === exportEndDate; const inRange = dStr > exportStartDate && dStr < exportEndDate; const isCurrentMonth = day.getMonth() === exportCalendarMonth.getMonth(); return (<button key={idx} onClick={() => { if (!exportStartDate || (exportStartDate && exportEndDate)) { setExportStartDate(dStr); setExportEndDate(""); } else if (dStr < exportStartDate) { setExportStartDate(dStr); } else { setExportEndDate(dStr); } }} className={`aspect-square flex items-center justify-center rounded-md text-[8px] font-bold transition-all ${!isCurrentMonth ? 'opacity-20' : ''} ${isSelected ? 'bg-gray-900 text-white' : inRange ? 'bg-gray-200 text-gray-900' : 'hover:bg-gray-100 text-gray-700'}`}>{day.getDate()}</button>); })}</div>
                <div className="flex justify-between items-center gap-1 mt-1 border-t border-gray-100 pt-1.5"><div className="text-[7px] font-black text-gray-400 uppercase">FROM: <span className="text-gray-900">{formatShortDate(exportStartDate)}</span></div><div className="text-[7px] font-black text-gray-400 uppercase">TO: <span className="text-gray-900">{exportEndDate ? formatShortDate(exportEndDate) : "..."}</span></div></div>
              </div>
              <button onClick={exportToCSV} disabled={!exportStartDate || !exportEndDate || exportFilters.size === 0} className="w-full py-3 bg-gray-900 text-white text-[9px] font-black uppercase tracking-widest rounded-xl shadow-lg shadow-gray-100 active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-30 disabled:grayscale"><Download size={12} />Generate CSV</button>
            </div>
          </div>
        </div>
      )}

      {reconcilingItem && (
        <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="w-full max-w-[280px] bg-white rounded-2xl p-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-3 px-1"><h3 className="text-[10px] font-black text-gray-900 uppercase tracking-widest">{t.reconciliationNotes}</h3><button onClick={() => setReconcilingItem(null)} className="p-1 text-gray-300 hover:text-red-500 transition-colors"><X size={18}/></button></div>
            <div className="space-y-3"><textarea value={reconciliationNote} onChange={(e) => setReconciliationNote(e.target.value)} className="w-full min-h-[60px] bg-gray-50 rounded-xl p-3 text-[11px] font-medium border border-gray-100 focus:border-green-500 focus:outline-none transition-all resize-none leading-relaxed" placeholder={t.enterNote} autoFocus/><div className="flex gap-2"><button onClick={() => setReconcilingItem(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-500 text-[9px] font-black uppercase tracking-widest rounded-xl">{t.cancel}</button><button onClick={handleFinishReconcile} className="flex-1 py-2.5 bg-green-600 text-white text-[9px] font-black uppercase tracking-widest rounded-xl shadow-md active:scale-95 transition-all">{t.reconcile}</button></div></div>
          </div>
        </div>
      )}

      <div className="flex bg-gray-100 p-1 rounded-2xl">
        <button onClick={() => setActiveTab('sync')} className={`flex-1 flex py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all items-center justify-center gap-1 ${activeTab === 'sync' ? 'bg-white text-[#C62828] shadow-sm' : 'text-gray-400'}`}><LayoutGrid size={14} /> {t.orgHealth}</button>
        <button onClick={() => setActiveTab('reports')} className={`flex-1 flex py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all items-center justify-center gap-1 ${activeTab === 'reports' ? 'bg-white text-[#C62828] shadow-sm' : 'text-gray-400'}`}><ListChecks size={14} /> {t.reports}{reconciliationCount > 0 && <span className="ml-1 w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>}</button>
        <button onClick={() => setActiveTab('reconciled')} className={`flex-1 flex py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all items-center justify-center gap-1 ${activeTab === 'reconciled' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-400'}`}><History size={14} /> {t.reconciled}</button>
      </div>

      {activeTab === 'sync' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="grid grid-cols-4 gap-1.5">
            <button onClick={() => onUnverifiedClick?.()} className="bg-white p-2.5 rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center text-center transition-transform active:scale-95 hover:border-[#C62828]"><span className="text-[#C62828] font-black text-lg leading-none">{allJobs.filter(j => !j.materialsVerified).length}</span><p className="text-gray-400 text-[6px] font-black uppercase tracking-wider mt-1">{t.unverified}</p></button>
            <button onClick={() => onUnverifiedClick?.()} className="bg-white p-2.5 rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center text-center transition-transform active:scale-95 hover:border-green-500"><span className="text-green-500 font-black text-lg leading-none">{allJobs.filter(j => j.materialsVerified).length}</span><p className="text-gray-400 text-[6px] font-black uppercase tracking-wider mt-1">{t.verified}</p></button>
            <button onClick={() => setActiveTab('reports')} className="bg-white p-2.5 rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center text-center transition-transform active:scale-95 hover:border-orange-500"><span className="text-orange-500 font-black text-lg leading-none">{reconciliationCount}</span><p className="text-gray-400 text-[6px] font-black uppercase tracking-wider mt-1">ISSUES</p></button>
            <button onClick={() => setActiveTab('reconciled')} className="bg-white p-2.5 rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center text-center transition-transform active:scale-95 hover:border-blue-500">
              <span className="text-blue-500 font-black text-lg leading-none">{resolvedTotalCount}</span>
              <p className="text-gray-400 text-[6px] font-black uppercase tracking-wider mt-1">RECONCILED</p>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="flex justify-between items-center px-1"><h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t.fieldDiscrepancies}</h3>{isActualAdmin && (<button onClick={() => { const next = new Set(['unreconciled'] as const); setExportFilters(next as any); setIsExportModalOpen(true); }} className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest shadow-md active:scale-95 transition-all"><Download size={12} /> {t.exportCsv}</button>)}</div>
          <div className="space-y-2">
            {discrepancies.length > 0 ? discrepancies.map((item, idx) => {
                const reportId = item.reportId;
                const isExpanded = expandedReports.has(reportId);
                const isSalesIssue = item.reportType === 'salesperson';
                return (
                  <div key={reportId} className={`bg-white rounded-xl border ${isSalesIssue ? 'border-orange-100' : 'border-red-100'} shadow-sm relative overflow-hidden transition-all`}>
                    <div className={`absolute top-0 left-0 w-1 h-full ${isSalesIssue ? 'bg-orange-500' : 'bg-red-600'}`}></div>
                    <div className="flex items-center justify-between p-2.5 cursor-pointer hover:bg-gray-50/50" onClick={() => toggleReport(reportId)}>
                      <div className="min-w-0 flex-1 pl-1.5"><div className="flex items-center gap-1.5">{isSalesIssue && <User size={10} className="text-orange-500" />}<h4 className="font-black text-gray-900 text-[13px] tracking-tight truncate pr-2 leading-tight">{item.jobName}</h4></div><div className="flex items-center gap-1.5 mt-0.5"><p className="flex items-center gap-1 text-[8px] font-bold text-gray-400 uppercase tracking-wide"><CalendarIcon size={8} /> {item.jobDate}</p>{item.salesman && (<span className="flex items-center gap-0.5 text-[8px] text-gray-400 font-bold uppercase tracking-wide truncate max-w-[100px]"> • <User size={8} className="inline mr-0.5" /> {item.salesman}</span>)}</div></div>
                      <div className="flex items-center gap-2"><div className={`px-1.5 py-0.5 rounded text-[7px] font-black uppercase tracking-widest flex items-center gap-1 ${isSalesIssue ? 'bg-orange-50 text-orange-600' : 'bg-red-50 text-red-600'}`}>{isSalesIssue ? 'Salesperson' : item.status === 'missing' ? t.notDelivered : t.issue}</div>{isExpanded ? <ChevronUp size={16} className="text-gray-300"/> : <ChevronDown size={16} className="text-gray-300"/>}</div>
                    </div>
                    {isExpanded && (
                      <div className="px-2.5 pb-2.5 animate-in slide-in-from-top-2 duration-200">
                        <div className="bg-gray-50/50 rounded-lg p-2 mb-2 ml-1.5 border border-gray-100"><p className="font-black text-gray-800 text-[11px] mb-0.5 truncate leading-tight">{item.name}</p><div className="flex items-center gap-2 mt-1">{!isSalesIssue && <span className="text-[8px] text-gray-500 font-bold uppercase tracking-wider">{t.expected}: {item.expectedQuantity}</span>}{item.vendor && !isSalesIssue && <span className="text-[8px] text-gray-400 font-bold uppercase tracking-wider truncate max-w-[100px]">• {item.vendor}</span>}{isSalesIssue && <span className="text-[8px] text-orange-500 font-bold uppercase tracking-wider">Reported by Worker</span>}</div></div>
                        <div className="ml-1.5 flex flex-col gap-3">
                          {item.note && (<div className={`flex flex-col gap-1 ${isSalesIssue ? 'bg-orange-50/30' : 'bg-gray-50/30'} p-2.5 rounded-lg border border-gray-100/50`}><div className="flex items-center gap-1.5"><AlertCircle size={10} className="text-gray-400 shrink-0" /><span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Worker Notes</span></div><p className="text-[10px] text-gray-700 font-medium leading-relaxed italic">"{item.note}"</p></div>)}
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5"><Camera size={10} className="text-gray-400" /><span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Evidence Attachments</span></div>
                            <div className="flex gap-2 flex-wrap">
                              {/* Support multiple material discrepancy photos */}
                              {!isSalesIssue && item.discrepancyPhotoUrls && item.discrepancyPhotoUrls.length > 0 && item.discrepancyPhotoUrls.map((url: string, pIdx: number) => (
                                <button key={pIdx} onClick={() => setViewerUrl(url)} className="shrink-0 relative rounded-lg overflow-hidden h-14 w-14 border border-gray-200 shadow-sm bg-white hover:border-[#C62828] transition-colors"><img src={url} alt="Evidence" className="w-full h-full object-cover" /></button>
                              ))}
                              {!isSalesIssue && item.discrepancyPhotoUrl && !item.discrepancyPhotoUrls && (
                                <button onClick={() => setViewerUrl(item.discrepancyPhotoUrl!)} className="shrink-0 relative rounded-lg overflow-hidden h-14 w-14 border border-gray-200 shadow-sm bg-white hover:border-[#C62828] transition-colors"><img src={item.discrepancyPhotoUrl} alt="Evidence" className="w-full h-full object-cover" /></button>
                              )}
                              {isSalesIssue && item.photos && item.photos.length > 0 && item.photos.map((url: string, pIdx: number) => (
                                <button key={pIdx} onClick={() => setViewerUrl(url)} className="shrink-0 relative rounded-lg overflow-hidden h-14 w-14 border border-gray-200 shadow-sm bg-white hover:border-orange-500 transition-colors"><img src={url} alt="Sales Evidence" className="w-full h-full object-cover" /></button>
                              ))}
                              {(!isSalesIssue && !item.discrepancyPhotoUrl && (!item.discrepancyPhotoUrls || item.discrepancyPhotoUrls.length === 0)) && (isSalesIssue && (!item.photos || item.photos.length === 0)) && (<p className="text-[8px] font-bold text-gray-300 uppercase italic">No photos attached</p>)}
                            </div>
                          </div>
                          <div className="flex justify-end pt-1">{isActualAdmin && (<button onClick={(e) => { e.stopPropagation(); handleStartReconcile(item.jobId, isSalesIssue ? 'salesperson' : 'material', item.id); }} className="px-4 py-2 bg-green-50 text-green-600 hover:bg-green-600 hover:text-white rounded-lg transition-all active:scale-95 shadow-sm text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5"><CheckCircle size={14} />Resolve</button>)}</div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }) : (<div className="bg-white rounded-[2rem] p-10 border border-gray-100 shadow-sm text-center space-y-4"><AlertTriangle size={48} className="mx-auto text-gray-200" strokeWidth={1} /><div><h4 className="font-black text-gray-900 uppercase text-xs tracking-widest">{t.operationalHarmony}</h4><p className="text-[10px] text-gray-400 font-bold mt-1">{t.noIssues}</p></div></div>)}
          </div>
        </div>
      )}

      {activeTab === 'reconciled' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white rounded-[1.5rem] p-3 border border-gray-100 shadow-sm max-w-[320px] mx-auto">
             <div className="flex bg-gray-50 p-0.5 rounded-lg mb-3">
               <button onClick={() => { setReconciledViewMode('day'); setCalendarViewDate(new Date()); setSelectedCalendarDate(new Date()); }} className={`flex-1 py-1 text-[8px] font-black uppercase tracking-widest rounded-md transition-all ${reconciledViewMode === 'day' ? 'bg-white text-green-600 shadow-xs' : 'text-gray-400'}`}>{t.today}</button>
               <button onClick={() => setReconciledViewMode('week')} className={`flex-1 py-1 text-[8px] font-black uppercase tracking-widest rounded-md transition-all ${reconciledViewMode === 'week' ? 'bg-white text-green-600 shadow-xs' : 'text-gray-400'}`}>{t.week}</button>
               <button onClick={() => setReconciledViewMode('month')} className={`flex-1 py-1 text-[8px] font-black uppercase tracking-widest rounded-md transition-all ${reconciledViewMode === 'month' ? 'bg-white text-green-600 shadow-xs' : 'text-gray-400'}`}>{t.month}</button>
             </div>
             <div className="flex items-center justify-between mb-2 px-1"><div className="flex items-center gap-1.5"><div className="p-1 bg-green-50 text-green-600 rounded-lg"><CalendarIcon size={14} /></div><h3 className="text-[9px] font-black text-gray-900 uppercase tracking-widest leading-none">{reconciledViewMode === 'day' ? calendarViewDate.toLocaleDateString(language === 'en' ? 'en-US' : 'es-ES', { weekday: 'short', month: 'short', day: 'numeric' }) : calendarViewDate.toLocaleDateString(language === 'en' ? 'en-US' : 'es-ES', { month: 'long', year: 'numeric' })}</h3></div><div className="flex items-center gap-1"><button onClick={() => moveCalendarDate(-1)} className="p-1 hover:bg-gray-100 rounded text-gray-400 transition-colors"><ChevronLeft size={14} /></button><button onClick={() => moveCalendarDate(1)} className="p-1 hover:bg-gray-100 rounded text-gray-400 transition-colors"><ChevronRight size={14} /></button></div></div>
             <div className="grid grid-cols-7 gap-0.5">{reconciledViewMode !== 'day' && ['S','M','T','W','T','F','S'].map(d => (<div key={d} className="text-center text-[7px] font-black text-gray-300 py-0.5 uppercase">{d}</div>))}{calendarDays.map((day, idx) => { const dStr = formatLocalDate(day); const isSelected = formatLocalDate(selectedCalendarDate) === dStr; const isToday = formatLocalDate(new Date()) === dStr; const isCurrentMonth = day.getMonth() === calendarViewDate.getMonth(); const hasUnreconciled = allJobs.some(j => j.date === dStr && (j.materials.some(m => (m.status === 'discrepancy' || m.status === 'missing') && !m.reconciled) || (j.salespersonVerified && ((j.salespersonNotes && j.salespersonNotes.trim() !== '') || (j.salespersonPhotoUrls && j.salespersonPhotoUrls.length > 0)) && !j.salespersonReconciled))); const hasReconciled = allJobs.some(j => j.date === dStr && (j.materials.some(m => m.reconciled) || j.salespersonReconciled)); return (<button key={idx} onClick={() => handleDayClick(day)} className={`aspect-square flex flex-col items-center justify-center rounded text-[8px] font-bold transition-all relative ${isSelected ? 'bg-green-100 text-green-900 shadow-sm border border-green-300' : isToday ? 'bg-green-50 text-green-600 border border-green-200' : 'hover:bg-gray-50 text-gray-700'} ${reconciledViewMode === 'month' && !isCurrentMonth ? 'opacity-20' : ''} ${reconciledViewMode === 'day' ? 'col-start-4 w-full h-full' : ''}`}>{day.getDate()}<div className="absolute bottom-0.5 flex gap-1">{hasUnreconciled && (<div className="w-1.5 h-1.5 rounded-full bg-red-600 shadow-sm ring-1 ring-white"></div>)}{hasReconciled && !hasUnreconciled && (<div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-sm ring-1 ring-white"></div>)}</div></button>); })}</div>
          </div>
          <div className="space-y-4">
            {reconciledViewMode === 'day' && unreconciledDiscrepanciesOnDay.length > 0 && (
              <div className="space-y-3 animate-in slide-in-from-top-2 duration-300"><h3 className="px-2 text-[10px] font-black text-red-600 uppercase tracking-widest flex items-center gap-2"><Clock size={12} /> Issues to Reconcile ({selectedDayStr})</h3>{unreconciledDiscrepanciesOnDay.map((item, idx) => (<div key={`${item.reportId}-${idx}`} className="bg-white rounded-xl border border-red-100 shadow-sm p-3 flex items-center justify-between"><div className="min-w-0 flex-1"><p className="font-black text-gray-900 text-[12px] truncate leading-tight">{item.name}</p><p className="text-[8px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">{item.jobName}</p></div>{isActualAdmin && (<button onClick={() => handleStartReconcile(item.jobId, item.reportType, item.id)} className="p-1.5 bg-green-50 text-green-600 hover:bg-green-600 hover:text-white rounded-lg transition-all active:scale-95 shadow-sm"><CheckCircle size={16} /></button>)}</div>))}</div>
            )}
            <div className="flex items-center justify-between px-2"><h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{reconciledViewMode === 'day' ? `Reconciled History (${selectedDayStr})` : `Week of ${formatShortDate(weekRange.start)}-${formatShortDate(weekRange.end)}`}</h3>{isActualAdmin && (<button onClick={() => { const next = new Set(['reconciled'] as const); setExportFilters(next as any); setIsExportModalOpen(true); }} className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest shadow-md active:scale-95 transition-all"><Download size={12} /> {t.exportCsv}</button>)}</div>
            <div className="space-y-4">
              {Object.keys(groupedReconciled).length > 0 ? Object.keys(groupedReconciled).sort((a, b) => b.localeCompare(a)).map(date => (
                  <div key={date} id={`reconciled-group-${date}`} className="space-y-2 scroll-mt-32"><div className="flex items-center gap-3 px-2"><div className="h-[1px] flex-1 bg-gray-100"></div><span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">{formatDateLine(date)}</span><div className="h-[1px] flex-1 bg-gray-100"></div></div>{groupedReconciled[date].map((item) => {
                      const reportId = item.reportId; const isExpanded = expandedItems.has(reportId); const isSalesIssue = item.reportType === 'salesperson';
                      
                      // For salesperson reports, we split the note if it was formatted during resolution
                      const hasSplitNote = isSalesIssue && item.note && item.note.includes('RESOLUTION:');
                      let resolutionNote = item.note;
                      let originalComment = "";
                      
                      if (hasSplitNote) {
                        const parts = item.note.split('ORIGINAL ISSUE:');
                        resolutionNote = parts[0].replace('RESOLUTION:', '').trim();
                        originalComment = parts[1]?.trim() || "";
                      }

                      return (
                        <div key={reportId} className={`bg-white rounded-xl border ${isSalesIssue ? 'border-orange-100' : 'border-green-100'} shadow-sm overflow-hidden transition-all`}>
                          <div onClick={() => toggleExpand(reportId)} className="p-2.5 flex items-center justify-between cursor-pointer hover:bg-gray-50/50 transition-colors"><div className="flex items-center gap-3 min-w-0"><div className={`p-1.5 ${isSalesIssue ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'} rounded-lg shrink-0`}>{isSalesIssue ? <User size={16} /> : <CheckCircle size={16} />}</div><div className="min-w-0 flex-1"><p className="font-black text-gray-900 text-[13px] truncate leading-tight">{item.name}</p><div className="flex items-center gap-1.5 mt-0.5"><p className="text-[9px] font-bold text-gray-400 uppercase truncate leading-tight">{item.jobName}</p>{item.salesman && (<span className={`flex items-center gap-0.5 text-[8px] ${isSalesIssue ? 'text-orange-700 bg-orange-50' : 'text-green-700 bg-green-50'} px-1 rounded font-black uppercase tracking-tighter`}><User size={8} /> {item.salesman}</span>)}</div></div></div><div className="flex items-center gap-2">{isActualAdmin && (<button onClick={(e) => { e.stopPropagation(); handleUnreconcile(item.jobId, item.reportType, item.id); }} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" title="Return to Reports"><RotateCcw size={16} /></button>)}{isExpanded ? <ChevronUp size={18} className="text-gray-300" /> : <ChevronDown size={18} className="text-gray-300" />}</div></div>
                          {isExpanded && (<div className="px-3 pb-3 pt-0 animate-in slide-in-from-top-2 duration-200"><div className={`${isSalesIssue ? 'bg-orange-50/20' : 'bg-gray-50'} rounded-lg p-2.5 space-y-3 border border-gray-100`}><div className="grid grid-cols-2 gap-2">{!isSalesIssue && (<div><p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">{t.expected}</p><p className="text-[11px] font-black text-gray-800">{item.expectedQuantity}</p></div>)}{item.vendor && !isSalesIssue && (<div><p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">{t.vendors}</p><p className="text-[11px] font-black text-gray-800 truncate">{item.vendor}</p></div>)}{isSalesIssue && (<div className="col-span-2"><p className="text-[8px] font-black text-orange-400 uppercase tracking-widest mb-1">Issue Type</p><p className="text-[11px] font-black text-gray-800">Worker-Reported Sales/Site Discrepancy</p></div>)}</div>
                            
                            {isSalesIssue && originalComment && (
                              <div className="pt-2 border-t border-orange-100/50">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <MessageSquare size={10} className="text-orange-400" />
                                  <p className="text-[8px] font-black text-orange-400 uppercase tracking-widest">Worker's Reported Issue</p>
                                </div>
                                <p className="text-[10px] text-gray-600 font-medium italic">"{originalComment}"</p>
                              </div>
                            )}

                            {resolutionNote && (
                              <div className={`pt-2 border-t ${isSalesIssue ? 'border-orange-100/50' : 'border-gray-100'}`}>
                                <div className="flex items-center gap-1.5 mb-1">
                                  <CheckCircle size={10} className="text-green-600" />
                                  <p className="text-[8px] font-black text-green-600 uppercase tracking-widest">Admin Resolution Notes</p>
                                </div>
                                <p className="text-[10px] text-gray-800 font-bold leading-relaxed">{resolutionNote}</p>
                              </div>
                            )}

                            <div className="flex gap-1.5 mt-2 flex-wrap">
                                  {isSalesIssue && item.photos && item.photos.length > 0 && item.photos.map((url: string, pIdx: number) => (<button key={pIdx} onClick={() => setViewerUrl(url)} className="relative rounded-lg overflow-hidden h-12 w-12 border border-gray-200 shadow-sm bg-white"><img src={url} alt="Evidence" className="w-full h-full object-cover" /></button>))}
                                  {!isSalesIssue && item.discrepancyPhotoUrls && item.discrepancyPhotoUrls.length > 0 && item.discrepancyPhotoUrls.map((url: string, pIdx: number) => (<button key={pIdx} onClick={() => setViewerUrl(url)} className="relative rounded-lg overflow-hidden h-14 w-14 border border-gray-200 shadow-sm bg-white"><img src={url} alt="Evidence" className="w-full h-full object-cover" /></button>))}
                                  {!isSalesIssue && item.discrepancyPhotoUrl && !item.discrepancyPhotoUrls && (<button onClick={() => setViewerUrl(item.discrepancyPhotoUrl!)} className="relative rounded-lg overflow-hidden h-12 w-12 border border-gray-200 shadow-sm bg-white"><img src={item.discrepancyPhotoUrl} alt="Evidence" className="w-full h-full object-cover" /></button>)}
                            </div></div></div>)}
                        </div>
                      );
                    })}</div>
                )) : (<div className="bg-white rounded-[2rem] p-10 border border-gray-100 shadow-sm text-center space-y-4"><History size={48} className="mx-auto text-gray-100" strokeWidth={1} /><div><h4 className="font-black text-gray-900 uppercase text-xs tracking-widest">{t.noReconciled}</h4></div></div>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
