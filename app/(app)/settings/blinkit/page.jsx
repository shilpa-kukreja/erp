'use client';
import { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  UploadCloud, FileSpreadsheet, Filter, Download,
  BarChart3, RefreshCw, X, ChevronLeft, ChevronRight, Files, Zap, CheckCircle2,
  ChevronDown, Check, Search, Database, MapPin, Package, Layers, Trash2, AlertTriangle, Calendar
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { blinkitApi } from '@/lib/api';
import { useToast } from '@/app/components/providers/ToastProvider';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';

const COLORS = ['#4f46e5', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4'];

function parseFilterList(raw) {
  if (!raw) return [];
  return String(raw).split('||').map((v) => v.trim()).filter(Boolean);
}

function joinFilterList(values) {
  return [...new Set(values.filter(Boolean))].join('||');
}

function formatCount(n) {
  return Number(n || 0).toLocaleString();
}

function facetIcon(kind) {
  if (kind === 'state') return MapPin;
  if (kind === 'product') return Package;
  return Layers;
}

function formatWhen(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function BlinkitAdvancedPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [file, setFile] = useState(null);
  const [page, setPage] = useState(1);

  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [selectedSheetName, setSelectedSheetName] = useState('');

  const [activeFilters, setActiveFilters] = useState({});
  const [filterColumn, setFilterColumn] = useState('');
  const [pendingValues, setPendingValues] = useState([]);
  const [isColumnOpen, setIsColumnOpen] = useState(false);
  const [isValueOpen, setIsValueOpen] = useState(false);
  const [columnSearch, setColumnSearch] = useState('');
  const [valueSearch, setValueSearch] = useState('');
  const filterBarRef = useRef(null);

  const [summaryGroupBy, setSummaryGroupBy] = useState('');
  const [summarySum, setSummarySum] = useState('');
  const [showSummary, setShowSummary] = useState(false);
  const [fileSearch, setFileSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const uploadsQ = useQuery({ queryKey: ['blinkit-uploads'], queryFn: blinkitApi.getUploads });
  const uploads = uploadsQ.data?.data || [];

  useEffect(() => {
    if (uploads.length > 0 && !selectedBatchId) {
      const latest = uploads[0];
      setSelectedBatchId(latest.uploadBatchId);
      if (latest.sheets && latest.sheets.length > 0) {
        setSelectedSheetName(latest.sheets[0].sheetName);
      }
    }
  }, [uploads, selectedBatchId]);

  const currentUpload = uploads.find(u => u.uploadBatchId === selectedBatchId);
  const currentSheet = currentUpload?.sheets?.find(s => s.sheetName === selectedSheetName);
  const availableColumns = currentSheet?.columns || [];

  const distinctValuesQ = useQuery({
    queryKey: ['blinkit-distinct', selectedBatchId, selectedSheetName, filterColumn, activeFilters],
    queryFn: () => blinkitApi.getDistinctValues(selectedBatchId, selectedSheetName, filterColumn, activeFilters),
    enabled: !!filterColumn && !!selectedBatchId && !!selectedSheetName,
  });

  const distinctPayload = distinctValuesQ.data || {};
  const distinctItems = useMemo(() => {
    const raw = distinctPayload.data || [];
    return raw.map((item) => (typeof item === 'string' ? { value: item, count: null } : item));
  }, [distinctPayload]);
  const uniqueCount = distinctPayload.uniqueCount ?? distinctItems.length;

  const facetsQ = useQuery({
    queryKey: ['blinkit-facets', selectedBatchId, selectedSheetName, activeFilters],
    queryFn: () => blinkitApi.getFacets(selectedBatchId, selectedSheetName, activeFilters),
    enabled: !!selectedBatchId && !!selectedSheetName,
  });
  const facets = facetsQ.data?.data || [];

  const reportsQ = useQuery({
    queryKey: ['blinkit-reports', { page, selectedBatchId, selectedSheetName, ...activeFilters }],
    queryFn: () => blinkitApi.getReports({ page, limit: 30, uploadBatchId: selectedBatchId, sheetName: selectedSheetName, ...activeFilters }),
    enabled: !!selectedBatchId && !!selectedSheetName,
  });

  const summaryQ = useQuery({
    queryKey: ['blinkit-summary', summaryGroupBy, summarySum, selectedBatchId, selectedSheetName, activeFilters],
    queryFn: () => blinkitApi.getSummary(summaryGroupBy, summarySum, selectedBatchId, selectedSheetName, activeFilters),
    enabled: !!summaryGroupBy && showSummary && !!selectedBatchId && !!selectedSheetName,
  });

  const uploadMut = useMutation({
    mutationFn: (file) => blinkitApi.upload(file),
    onSuccess: (res) => {
      toast(`Imported ${res.message}`, 'success');
      setFile(null);
      resetState();
      qc.invalidateQueries({ queryKey: ['blinkit-uploads'] });
      setSelectedBatchId(res.uploadBatchId);
      if (res.sheets && res.sheets.length > 0) {
        setSelectedSheetName(res.sheets[0].sheetName);
      }
    },
    onError: (e) => toast(e.message || 'Upload failed', 'error'),
  });

  const deleteMut = useMutation({
    mutationFn: (uploadBatchId) => blinkitApi.deleteUpload(uploadBatchId),
    onSuccess: (res, uploadBatchId) => {
      toast(res.message || 'File deleted', 'success');
      const remaining = uploads.filter((u) => u.uploadBatchId !== uploadBatchId);
      resetState();
      if (remaining[0]) {
        setSelectedBatchId(remaining[0].uploadBatchId);
        setSelectedSheetName(remaining[0].sheets?.[0]?.sheetName || '');
      } else {
        setSelectedBatchId('');
        setSelectedSheetName('');
      }
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ['blinkit-uploads'] });
      qc.removeQueries({ queryKey: ['blinkit-reports'] });
      qc.removeQueries({ queryKey: ['blinkit-distinct'] });
      qc.removeQueries({ queryKey: ['blinkit-facets'] });
      qc.removeQueries({ queryKey: ['blinkit-summary'] });
    },
    onError: (e) => toast(e.message || 'Delete failed', 'error'),
  });

  useEffect(() => {
    function handleClickOutside(event) {
      if (filterBarRef.current && !filterBarRef.current.contains(event.target)) {
        setIsColumnOpen(false);
        setIsValueOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!filterColumn) {
      setPendingValues([]);
      setIsValueOpen(false);
      return;
    }
    setValueSearch('');
    setIsValueOpen(true);
    setIsColumnOpen(false);
  }, [filterColumn]);

  useEffect(() => {
    if (filterColumn) setPendingValues(parseFilterList(activeFilters[filterColumn]));
  }, [filterColumn, activeFilters]);

  const selectUpload = (batchId) => {
    if (!batchId || batchId === selectedBatchId) return;
    setSelectedBatchId(batchId);
    const newUpload = uploads.find(u => u.uploadBatchId === batchId);
    if (newUpload?.sheets?.length > 0) setSelectedSheetName(newUpload.sheets[0].sheetName);
    resetState();
  };

  const handleFileChange = (e) => selectUpload(e.target.value);

  const handleSheetChange = (sheetName) => {
    setSelectedSheetName(sheetName);
    resetState();
  };

  const resetState = () => {
    setActiveFilters({});
    setFilterColumn('');
    setPendingValues([]);
    setSummaryGroupBy('');
    setSummarySum('');
    setShowSummary(false);
    setPage(1);
    setColumnSearch('');
    setValueSearch('');
  };

  const applyColumnValues = (col, values) => {
    const next = { ...activeFilters };
    const joined = joinFilterList(values);
    if (!joined) delete next[col];
    else next[col] = joined;
    setActiveFilters(next);
    setPage(1);
  };

  const togglePendingValue = (val) => {
    const exists = pendingValues.includes(val);
    const next = exists ? pendingValues.filter((v) => v !== val) : [...pendingValues, val];
    setPendingValues(next);
    applyColumnValues(filterColumn, next);
  };

  const selectSingleValue = (val) => {
    setPendingValues([val]);
    applyColumnValues(filterColumn, [val]);
    setIsValueOpen(false);
    setValueSearch('');
  };

  const applyTypedValue = () => {
    const typed = valueSearch.trim();
    if (!filterColumn || !typed) return;
    const next = pendingValues.includes(typed) ? pendingValues : [...pendingValues, typed];
    setPendingValues(next);
    applyColumnValues(filterColumn, next);
    setValueSearch('');
    setIsValueOpen(false);
  };

  const removeFilter = (col) => {
    const next = { ...activeFilters };
    delete next[col];
    setActiveFilters(next);
    if (filterColumn === col) setPendingValues([]);
    setPage(1);
  };

  const startFilterOnColumn = (col) => {
    setFilterColumn(col);
    setColumnSearch('');
    setIsColumnOpen(false);
  };

  const reports = reportsQ.data?.data?.items || [];
  const pagination = reportsQ.data?.data?.pagination;
  const summaryData = summaryQ.data?.data || [];

  const topGroup = summaryData.length > 0 ? summaryData[0] : null;
  const totalGroupCount = summaryData.reduce((sum, item) => sum + item.totalRows, 0);

  const filteredColumns = availableColumns.filter((col) =>
    col.toLowerCase().includes(columnSearch.toLowerCase())
  );

  const filteredDistinctValues = distinctItems.filter((item) =>
    String(item.value).toLowerCase().includes(valueSearch.toLowerCase())
  );

  const valueLabel = pendingValues.length === 0
    ? `Select ${filterColumn || 'value'}...`
    : pendingValues.length === 1
      ? pendingValues[0]
      : `${pendingValues.length} selected`;

  const filteredUploads = uploads.filter((u) =>
    String(u.fileName || '').toLowerCase().includes(fileSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-6 pb-10">

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">Blinkit Data Engine</h1>
            <p className="text-sm font-medium text-zinc-500 mt-1">Pick a column, then pick real values from that column — with counts, search, and related filters.</p>
          </div>

          {uploads.length > 0 && currentUpload && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm max-w-[420px]">
                <FileSpreadsheet className="h-4 w-4 text-indigo-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 truncate">{currentUpload.fileName}</p>
                  <p className="text-[11px] text-zinc-500">{formatCount(currentUpload.totalRows)} rows · {currentUpload.sheets?.length || 0} tabs</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-red-500 hover:bg-red-50 hover:text-red-700 shrink-0"
                  onClick={() => setDeleteTarget(currentUpload)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
              <UploadCloud className="h-5 w-5 text-indigo-500" /> Files
            </h2>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]); }}
              className="relative border-2 border-dashed border-zinc-300 rounded-xl bg-zinc-50 p-6 flex flex-col items-center justify-center text-center hover:bg-zinc-100 transition-colors"
            >
              <FileSpreadsheet className="h-8 w-8 text-zinc-400 mb-2" />
              <p className="text-sm font-medium text-zinc-700">Drop a new Excel file</p>
              <p className="text-xs text-zinc-500 mt-1">.xlsx or .xls · this file only is stored separately</p>
              <input type="file" id="file-upload" className="hidden" accept=".xlsx, .xls" onChange={(e) => setFile(e.target.files[0])} />
              <label htmlFor="file-upload" className="absolute inset-0 cursor-pointer" />
            </div>
            {file && (
              <div className="mt-3 p-3 bg-indigo-50 rounded-lg border border-indigo-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-700 truncate max-w-[150px]">{file.name}</span>
                <Button size="sm" onClick={() => uploadMut.mutate(file)} disabled={uploadMut.isPending} className="h-7 text-xs bg-indigo-600 hover:bg-indigo-700">
                  {uploadMut.isPending ? 'Processing...' : 'Upload'}
                </Button>
              </div>
            )}

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Uploaded files</p>
                <span className="text-[11px] font-semibold text-zinc-400">{uploads.length}</span>
              </div>
              {uploads.length > 4 && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                  <Input
                    value={fileSearch}
                    onChange={(e) => setFileSearch(e.target.value)}
                    placeholder="Search files..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>
              )}
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {filteredUploads.length === 0 && (
                  <p className="text-xs text-zinc-500 py-4 text-center">No files uploaded yet.</p>
                )}
                {filteredUploads.map((u) => {
                  const active = u.uploadBatchId === selectedBatchId;
                  return (
                    <div
                      key={u.uploadBatchId}
                      className={`group rounded-lg border px-3 py-2 flex items-start gap-2 ${active ? 'border-indigo-200 bg-indigo-50' : 'border-zinc-200 bg-white hover:border-zinc-300'}`}
                    >
                      <button type="button" onClick={() => selectUpload(u.uploadBatchId)} className="min-w-0 flex-1 text-left">
                        <p className={`text-xs font-semibold truncate ${active ? 'text-indigo-800' : 'text-zinc-800'}`}>{u.fileName}</p>
                        <p className="text-[10px] text-zinc-500 mt-0.5 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatWhen(u.createdAt) || 'Unknown date'}
                        </p>
                        <p className="text-[10px] text-zinc-400">{formatCount(u.totalRows)} rows · {u.sheets?.length || 0} tabs</p>
                      </button>
                      <button
                        type="button"
                        title="Delete this file only"
                        onClick={() => setDeleteTarget(u)}
                        className="h-7 w-7 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-indigo-500" /> Smart Summary
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setShowSummary(false)} className="h-8 text-xs text-zinc-500">
                <RefreshCw className="h-3 w-3 mr-1" /> Reset
              </Button>
            </div>

            <div className="flex flex-wrap md:flex-nowrap items-end gap-3 mb-4">
              <div className="flex-1 min-w-[150px] space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-500">Group By</label>
                <select className="w-full h-10 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm relative z-20" value={summaryGroupBy} onChange={(e) => { setSummaryGroupBy(e.target.value); setShowSummary(false); }}>
                  <option value="">Select Column...</option>
                  {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
                </select>
              </div>
              <div className="flex-1 min-w-[150px] space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-500">Sum Column (Optional)</label>
                <select className="w-full h-10 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm relative z-20" value={summarySum} onChange={(e) => { setSummarySum(e.target.value); setShowSummary(false); }}>
                  <option value="">Count Rows Only</option>
                  {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
                </select>
              </div>
              <Button onClick={() => setShowSummary(true)} disabled={!summaryGroupBy} className="bg-indigo-600 hover:bg-indigo-700 h-10 px-6">
                Analyze
              </Button>
            </div>

            {showSummary && summaryData.length > 0 && (
              <div className="flex-1 flex flex-col">
                <div className="h-[200px] w-full border rounded-xl p-4 bg-zinc-50/50 mb-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summaryData.slice(0, 10)} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
                      <XAxis dataKey="group" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a' }} />
                      <Tooltip cursor={{ fill: '#f4f4f5' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="totalRows" name="Orders Count" radius={[4, 4, 0, 0]} barSize={35}>
                        {summaryData.slice(0, 10).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                      {summarySum && summaryData.some(d => d.totalQuantity > 0) && (
                        <Bar dataKey="totalQuantity" name={`Total ${summarySum}`} fill="#10b981" radius={[4, 4, 0, 0]} barSize={35} />
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex items-center gap-4 text-xs font-medium text-zinc-600 bg-indigo-50/50 p-3 rounded-lg border border-indigo-100">
                  <div className="flex items-center gap-1.5"><Zap className="h-4 w-4 text-amber-500" /> Top {summaryGroupBy}: <span className="font-bold text-indigo-700">{topGroup?.group}</span> ({topGroup?.totalRows} orders)</div>
                  <div className="w-px h-4 bg-indigo-200" />
                  <div className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Total Checked: <span className="font-bold text-zinc-900">{totalGroupCount}</span> orders</div>
                </div>
              </div>
            )}

            {showSummary && summaryData.length === 0 && (
              <div className="flex-1 border rounded-xl flex items-center justify-center bg-zinc-50 text-zinc-500 text-sm">
                No data available for this grouping.
              </div>
            )}
          </div>
        </div>

        {currentUpload?.sheets?.length > 0 && (
          <div className="flex border-b border-zinc-200 overflow-x-auto">
            {currentUpload.sheets.map(sheet => (
              <button
                key={sheet.sheetName}
                onClick={() => handleSheetChange(sheet.sheetName)}
                className={`px-6 py-3 text-sm font-semibold whitespace-nowrap transition-colors border-b-2 ${
                  selectedSheetName === sheet.sheetName
                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50'
                    : 'border-transparent text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50'
                }`}
              >
                {sheet.sheetName} <span className="ml-2 text-xs bg-zinc-200 text-zinc-700 px-2 py-0.5 rounded-full">{sheet.rowCount}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 text-sm bg-white p-4 rounded-xl border border-zinc-200 shadow-sm">
          <div className="flex items-center gap-2 text-zinc-600"><Database className="h-4 w-4 text-indigo-500" /> Matching rows: <span className="font-bold text-zinc-900">{formatCount(pagination?.total)}</span></div>
          <div className="w-px h-4 bg-zinc-200" />
          <div className="flex items-center gap-2 text-zinc-600"><Filter className="h-4 w-4 text-emerald-500" /> Filters: <span className="font-bold text-zinc-900">{Object.keys(activeFilters).length}</span></div>
          <div className="w-px h-4 bg-zinc-200" />
          <div className="flex items-center gap-2 text-zinc-600"><Files className="h-4 w-4 text-amber-500" /> Columns: <span className="font-bold text-zinc-900">{availableColumns.length}</span></div>
          {filterColumn && (
            <>
              <div className="w-px h-4 bg-zinc-200" />
              <div className="flex items-center gap-2 text-zinc-600">
                Unique {filterColumn}: <span className="font-bold text-indigo-700">{distinctValuesQ.isLoading ? '…' : formatCount(uniqueCount)}</span>
              </div>
            </>
          )}
        </div>

        {!filterColumn && facets.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {facets.map((facet) => {
              const Icon = facetIcon(facet.kind);
              return (
                <div key={facet.column} className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
                  <button
                    onClick={() => startFilterOnColumn(facet.column)}
                    className="w-full px-4 py-3 border-b border-zinc-100 flex items-center justify-between hover:bg-zinc-50 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-indigo-500" />
                      <span className="text-sm font-bold text-zinc-900">{facet.column}</span>
                    </div>
                    <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                      {formatCount(facet.uniqueCount)} unique
                    </span>
                  </button>
                  <div className="max-h-52 overflow-y-auto">
                    {facet.values.slice(0, 12).map((item) => (
                      <button
                        key={item.value}
                        onClick={() => {
                          startFilterOnColumn(facet.column);
                          applyColumnValues(facet.column, [item.value]);
                          setPendingValues([item.value]);
                        }}
                        className="w-full px-4 py-2 text-sm flex items-center justify-between hover:bg-indigo-50 text-left"
                      >
                        <span className="truncate pr-3 text-zinc-700">{item.value}</span>
                        <span className="text-[11px] font-semibold text-zinc-400 shrink-0">{formatCount(item.count)}</span>
                      </button>
                    ))}
                    {facet.uniqueCount > 12 && (
                      <button
                        onClick={() => startFilterOnColumn(facet.column)}
                        className="w-full px-4 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                      >
                        View all {formatCount(facet.uniqueCount)} {facet.kind === 'product' ? 'products' : 'values'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-visible">
          <div className="p-4 border-b border-zinc-200 bg-zinc-50/50 space-y-4">
            <div className="flex flex-wrap items-center gap-2" ref={filterBarRef}>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => { setIsColumnOpen((o) => !o); setIsValueOpen(false); }}
                  className="h-10 w-56 rounded-lg border border-zinc-200 bg-white px-3 text-sm flex items-center justify-between hover:border-indigo-300"
                >
                  <span className={filterColumn ? 'text-zinc-900 font-medium truncate' : 'text-zinc-400'}>
                    {filterColumn || 'Select column...'}
                  </span>
                  <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" />
                </button>
                {isColumnOpen && (
                  <div className="absolute z-50 top-12 left-0 w-72 bg-white border border-zinc-200 rounded-lg shadow-xl overflow-hidden">
                    <div className="p-2 border-b border-zinc-100 bg-zinc-50 relative flex items-center">
                      <Search className="absolute left-4 h-4 w-4 text-zinc-400" />
                      <Input
                        placeholder="Search columns..."
                        value={columnSearch}
                        onChange={(e) => setColumnSearch(e.target.value)}
                        className="h-8 text-sm bg-white pl-8 border-zinc-200"
                        autoFocus
                      />
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {filteredColumns.length === 0 ? (
                        <div className="p-3 text-sm text-zinc-500 text-center">No matching columns</div>
                      ) : filteredColumns.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => startFilterOnColumn(col)}
                          className={`w-full px-3 py-2 text-sm text-left flex items-center justify-between hover:bg-indigo-50 ${filterColumn === col ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-zinc-700'}`}
                        >
                          <span className="truncate pr-2">{col}</span>
                          {filterColumn === col && <Check className="h-4 w-4 text-indigo-600" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {filterColumn && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => { setIsValueOpen((o) => !o); setIsColumnOpen(false); }}
                    className="h-10 min-w-[280px] max-w-[420px] rounded-lg border border-indigo-200 bg-white px-3 text-sm flex items-center justify-between hover:border-indigo-400 ring-1 ring-indigo-50"
                  >
                    <span className={pendingValues.length ? 'text-zinc-900 font-medium truncate' : 'text-zinc-400 truncate'}>
                      {valueLabel}
                    </span>
                    <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-indigo-500 shrink-0">
                      {distinctValuesQ.isLoading ? 'loading' : `${formatCount(uniqueCount)} options`}
                    </span>
                    <ChevronDown className="h-4 w-4 text-zinc-400 ml-2 shrink-0" />
                  </button>

                  {isValueOpen && (
                    <div className="absolute z-50 top-12 left-0 w-[380px] bg-white border border-zinc-200 rounded-lg shadow-xl overflow-hidden flex flex-col">
                      <div className="px-3 py-2 bg-indigo-50 border-b border-indigo-100 text-xs text-indigo-800 font-medium">
                        Showing values from <span className="font-bold">{filterColumn}</span>
                        {Object.keys(activeFilters).filter((k) => k !== filterColumn).length > 0 && (
                          <span className="text-indigo-600"> · related to current filters</span>
                        )}
                      </div>
                      <div className="p-2 border-b border-zinc-100 bg-zinc-50 relative flex items-center">
                        <Search className="absolute left-4 h-4 w-4 text-zinc-400" />
                        <Input
                          placeholder={`Search ${filterColumn}...`}
                          value={valueSearch}
                          onChange={(e) => setValueSearch(e.target.value)}
                          className="h-8 text-sm bg-white pl-8 border-zinc-200"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && valueSearch.trim()) applyTypedValue();
                          }}
                        />
                      </div>
                      <div className="max-h-72 overflow-y-auto">
                        {distinctValuesQ.isLoading ? (
                          <div className="p-4 text-sm text-zinc-500 text-center animate-pulse">Loading unique values…</div>
                        ) : filteredDistinctValues.length === 0 && valueSearch ? (
                          <button
                            type="button"
                            onClick={applyTypedValue}
                            className="w-full px-3 py-2 text-sm text-left hover:bg-indigo-50 text-indigo-700 font-medium"
                          >
                            Use “{valueSearch}”
                          </button>
                        ) : filteredDistinctValues.length === 0 ? (
                          <div className="p-3 text-sm text-zinc-500 text-center">No values found in this column.</div>
                        ) : (
                          filteredDistinctValues.map((item) => {
                            const selected = pendingValues.includes(item.value);
                            return (
                              <div
                                key={item.value}
                                className={`px-3 py-2 text-sm flex items-center gap-2 hover:bg-indigo-50 ${selected ? 'bg-indigo-50' : ''}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => togglePendingValue(item.value)}
                                  className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 ${selected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-zinc-300 bg-white'}`}
                                >
                                  {selected && <Check className="h-3 w-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => selectSingleValue(item.value)}
                                  className={`flex-1 text-left truncate ${selected ? 'font-medium text-indigo-700' : 'text-zinc-700'}`}
                                  title={item.value}
                                >
                                  {item.value}
                                </button>
                                {item.count != null && (
                                  <span className="text-[11px] font-semibold text-zinc-400 tabular-nums">{formatCount(item.count)}</span>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                      {pendingValues.length > 0 && (
                        <div className="p-2 border-t border-zinc-100 bg-zinc-50 flex items-center justify-between">
                          <span className="text-xs text-zinc-500">{pendingValues.length} selected</span>
                          <button
                            type="button"
                            onClick={() => { setPendingValues([]); applyColumnValues(filterColumn, []); }}
                            className="text-xs font-semibold text-red-500 hover:text-red-700"
                          >
                            Clear this column
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {filterColumn && (
                <Button variant="ghost" onClick={() => { setFilterColumn(''); setPendingValues([]); setValueSearch(''); }} className="h-10 text-zinc-500">
                  <X className="h-4 w-4 mr-1" /> Close picker
                </Button>
              )}

              <div className="flex-1" />

              <Button
                variant="outline"
                onClick={() => window.open(blinkitApi.getExportUrl({ ...activeFilters, uploadBatchId: selectedBatchId, sheetName: selectedSheetName }), '_blank')}
                className="h-10 bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-50"
              >
                <Download className="h-4 w-4 mr-1" /> Export Data
              </Button>
            </div>

            {Object.keys(activeFilters).length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-xs font-semibold text-zinc-500 mr-1">Active Filters:</span>
                {Object.entries(activeFilters).map(([col, val]) => (
                  <span key={col} className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold border border-indigo-100">
                    <button type="button" className="text-indigo-400 hover:text-indigo-700" onClick={() => startFilterOnColumn(col)}>{col}:</button>
                    <span className="max-w-[220px] truncate">{parseFilterList(val).join(', ')}</span>
                    <button onClick={() => removeFilter(col)} className="ml-1 text-indigo-400 hover:text-indigo-700 rounded-full p-0.5"><X className="h-3 w-3" /></button>
                  </span>
                ))}
                <Button variant="ghost" size="sm" onClick={() => { setActiveFilters({}); setPendingValues([]); }} className="h-7 text-[10px] text-red-500 hover:bg-red-50">Clear All</Button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-sm text-left relative">
              <thead className="bg-zinc-100 border-b border-zinc-200 text-xs uppercase text-zinc-500 sticky top-0 z-10 shadow-sm">
                <tr>
                  {availableColumns.map(col => (
                    <th key={col} className="px-5 py-4 font-bold whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startFilterOnColumn(col)}
                        className={`inline-flex items-center gap-1 hover:text-indigo-700 ${filterColumn === col || activeFilters[col] ? 'text-indigo-700' : ''}`}
                        title={`Filter ${col}`}
                      >
                        {col}
                        <Filter className="h-3 w-3 opacity-50" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {reportsQ.isLoading && <tr><td colSpan={availableColumns.length || 1} className="p-8 text-center text-zinc-500">Loading...</td></tr>}
                {!reportsQ.isLoading && reports.length === 0 && <tr><td colSpan={availableColumns.length || 1} className="p-8 text-center text-zinc-500">No data found. Try changing filters.</td></tr>}
                {reports.map((row) => (
                  <tr key={row._id} className="hover:bg-indigo-50/30 transition-colors">
                    {availableColumns.map(col => (
                      <td key={col} className="px-5 py-3 whitespace-nowrap text-zinc-800 font-medium">
                        {row.data[col] !== undefined && row.data[col] !== null
                          ? (row.data[col] instanceof Date ? row.data[col].toLocaleDateString() : String(row.data[col]))
                          : <span className="text-zinc-300">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && (
            <div className="p-4 border-t border-zinc-200 flex items-center justify-between text-sm bg-white">
              <div className="text-zinc-500 font-medium">Page {pagination.page} of {pagination.totalPages} · {formatCount(pagination.total)} rows</div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="h-8"><ChevronLeft className="h-4 w-4" /> Prev</Button>
                <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)} className="h-8">Next <ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
