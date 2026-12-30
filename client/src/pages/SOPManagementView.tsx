import React, { useState, useEffect } from 'react';
import { SOPDefinition } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  CheckSquare,
  Clock,
  Eye,
  X,
  Lock,
  Layers,
  CheckCircle2,
  AlertCircle,
  Camera,
  FileText,
  Tag,
  Copy,
} from 'lucide-react';

const CATEGORIES = [
  'ALL',
  'OPENING',
  'CLOSING',
  'DAILY_OPS',
  'RANDOM_AUDIT',
  'FACILITY',
  'URGENT',
];

export const SOPManagementView: React.FC = () => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const [sops, setSops] = useState<SOPDefinition[]>([]);
  const [selectedSop, setSelectedSop] = useState<SOPDefinition | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form states for creating SOP
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [category, setCategory] = useState<any>('DAILY_OPS');
  const [priority, setPriority] = useState<any>('MEDIUM');
  const [checklistText, setChecklistText] = useState(
    'Inspect saree display symmetry & hanging angle\nCheck lighting illumination on rack\nEnsure price & barcode tags facing forward\nConfirm aisle free of garment packaging'
  );
  const [ackDeadline, setAckDeadline] = useState(15);
  const [compDeadline, setCompDeadline] = useState(30);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const canCreate = user?.role === 'SUPER_ADMIN' || user?.role === 'OWNER_COO';

  const loadSOPs = async () => {
    setLoading(true);
    try {
      const res = await api.getSOPs();
      if (res.success) {
        setSops(res.sops);
        if (res.sops.length > 0 && !selectedSop) {
          setSelectedSop(res.sops[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSOPs();
  }, []);

  const filteredSops = sops.filter((sop) => {
    const matchesSearch =
      sop.title.toLowerCase().includes(search.toLowerCase()) ||
      sop.code.toLowerCase().includes(search.toLowerCase()) ||
      sop.description.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      categoryFilter === 'ALL' || sop.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const handleCreateSOP = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');

    const items = checklistText
      .split('\n')
      .filter((l) => l.trim().length > 0)
      .map((text, idx) => ({
        id: `c_${idx + 1}`,
        text: text.trim(),
        isRequired: true,
        requiresPhoto: true,
      }));

    try {
      const res = await api.createSOP({
        code,
        title,
        description,
        category,
        priority,
        triggerType: 'FIXED_SCHEDULE',
        checklistItems: items,
        aiVerificationEnabled: false,
        timing: {
          ackDeadlineMinutes: ackDeadline,
          completionDeadlineMinutes: compDeadline,
        },
      });

      if (res.success) {
        setShowCreateModal(false);
        setCode('');
        setTitle('');
        setDescription('');
        setInstructions('');
        await loadSOPs();
        setSelectedSop(res.sop);
      }
    } catch (err: any) {
      setError(err.message || 'SOP creation failed');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">{t('sop.catalogTitle')}</h2>
          <p className="text-xs text-slate-500">
            {t('sop.catalogSub')}
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 md:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder={t('sop.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 focus:bg-white"
            />
          </div>

          {canCreate ? (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-sm transition-all shrink-0"
            >
              <Plus className="w-4 h-4 text-[#D4AF37]" />
              <span>{t('sop.create')}</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 shrink-0">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>{t('sop.adminOnly')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              categoryFilter === cat
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat === 'ALL' ? t('sop.allProcedures') : tr(cat)}
          </button>
        ))}
      </div>

      {/* Two Column Layout: Table + Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* SOP List Table (2 Columns) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              {t('sop.definitions')} ({filteredSops.length})
            </span>
            <span className="text-xs text-slate-500 font-medium">{t('sop.clickInspect')}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-100">
                  <th className="py-3 px-4">{t('sop.code')}</th>
                  <th className="py-3 px-4">{t('sop.titleScope')}</th>
                  <th className="py-3 px-4">{t('sop.category')}</th>
                  <th className="py-3 px-4">{t('sop.priority')}</th>
                  <th className="py-3 px-4">{t('sop.checklist')}</th>
                  <th className="py-3 px-4 text-right">{t('sop.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredSops.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 italic">
                      {t('sop.empty')}
                    </td>
                  </tr>
                ) : (
                  filteredSops.map((sop) => {
                    const isSelected = selectedSop?._id === sop._id;
                    const version = sop.versions?.[0];

                    return (
                      <tr
                        key={sop._id}
                        onClick={() => setSelectedSop(sop)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-amber-50/40 hover:bg-amber-50/60' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {sop.code}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-semibold text-slate-900 truncate">{tr(sop.title)}</div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">{tr(sop.description)}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 font-mono">
                            {tr(sop.category)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              sop.priority === 'CRITICAL'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : sop.priority === 'HIGH'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {tr(sop.priority)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-medium">
                          {version?.checklistItems?.length || 0} {t('sop.checks')}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSop(sop);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                            title="Inspect SOP"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected SOP Detail Inspector Drawer */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 space-y-5 sticky top-20">
          {selectedSop ? (
            <>
              <div className="border-b border-slate-100 pb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                    {selectedSop.code}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    Version v{selectedSop.currentVersion}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-base mt-1">{tr(selectedSop.title)}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{tr(selectedSop.description)}</p>
              </div>

              {/* Version Specifics */}
              {selectedSop.versions && selectedSop.versions.length > 0 && (
                <div className="space-y-4 text-xs">
                  {/* Instructions */}
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-slate-700 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span>{t('sop.guidelines')}</span>
                    </h4>
                    <p className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 leading-relaxed text-xs">
                      {tr(selectedSop.versions[0].instructions) ||
                        tr('Conduct full floor inspection 30 minutes before store doors open to customers.')}
                    </p>
                  </div>

                  {/* Checklist Items */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-slate-700 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <CheckSquare className="w-3.5 h-3.5 text-slate-400" />
                      <span>{t('sop.mandatoryItems')} ({selectedSop.versions[0].checklistItems.length})</span>
                    </h4>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {selectedSop.versions[0].checklistItems.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-slate-800 font-medium">{tr(item.text)}</span>
                          <span className="text-[10px] text-amber-700 font-semibold px-2 py-0.5 rounded bg-amber-50 border border-amber-200 shrink-0">
                            {t('required')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Timing & Deadlines */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">{t('sop.ackWindow')}</span>
                      <span className="text-sm font-bold font-mono text-slate-900 mt-0.5 block">
                        {selectedSop.versions[0].timing?.ackDeadlineMinutes || 15} {t('sop.mins')}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">{t('sop.completionWindow')}</span>
                      <span className="text-sm font-bold font-mono text-slate-900 mt-0.5 block">
                        {selectedSop.versions[0].timing?.completionDeadlineMinutes || 30} {t('sop.mins')}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs italic">
              Select an SOP template from the table to view full details.
            </div>
          )}
        </div>
      </div>

      {/* Multi-Step Create SOP Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Author New Standard Operating Procedure</h3>
                <p className="text-xs text-slate-500">Configure new operational checklist and standards for floor staff</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSOP} className="p-6 space-y-4 text-xs overflow-y-auto">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">SOP Identifier Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SOP-OPEN-05"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono text-xs focus:bg-white focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 text-xs focus:bg-white focus:outline-none focus:border-slate-400"
                  >
                    <option value="OPENING">Store Opening</option>
                    <option value="DAILY_OPS">Daily Floor Operations</option>
                    <option value="CLOSING">Store Closing</option>
                    <option value="RANDOM_AUDIT">Random Inspection</option>
                    <option value="FACILITY">Facility & Break Room</option>
                    <option value="URGENT">Urgent Intervention</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">SOP Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bridal Lehengas Hanger Alignment & Lighting Check"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 text-xs focus:bg-white focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Summary Description</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Briefly describe what this operational standard ensures..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 text-xs focus:bg-white focus:outline-none focus:border-slate-400 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Checklist Items (One per line)</label>
                <textarea
                  rows={4}
                  required
                  value={checklistText}
                  onChange={(e) => setChecklistText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 text-xs font-mono focus:bg-white focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Acknowledgment SLA (Minutes)</label>
                  <input
                    type="number"
                    min={5}
                    value={ackDeadline}
                    onChange={(e) => setAckDeadline(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono text-xs focus:bg-white focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Completion SLA (Minutes)</label>
                  <input
                    type="number"
                    min={10}
                    value={compDeadline}
                    onChange={(e) => setCompDeadline(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono text-xs focus:bg-white focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-sm transition-all disabled:opacity-50"
                >
                  {creating ? 'Saving...' : 'Publish SOP Definition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
