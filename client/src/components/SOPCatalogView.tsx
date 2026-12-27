import React, { useState, useEffect } from 'react';
import { SOPDefinition } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Plus, X, Lock, CheckSquare, Clock, BookOpen, FileText } from 'lucide-react';

export const SOPCatalogView: React.FC = () => {
  const { user } = useAuth();
  const [sops, setSops] = useState<SOPDefinition[]>([]);
  const [selectedSop, setSelectedSop] = useState<SOPDefinition | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const canCreateSOP = user?.role === 'SUPER_ADMIN' || user?.role === 'OWNER_COO';

  // Form states for creating SOP
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [category, setCategory] = useState<any>('DAILY_OPS');
  const [priority, setPriority] = useState<any>('MEDIUM');
  const [checklistText, setChecklistText] = useState('Inspect rack display symmetry\nClear dust from shelf lighting\nConfirm barcode stickers intact');
  const [ackDeadline, setAckDeadline] = useState(10);
  const [compDeadline, setCompDeadline] = useState(30);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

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
      setError(err.message || 'Creation failed');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#0B1715] border border-[#1B3630] p-6 rounded-2xl shadow-xl">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37] font-mono">
            Standard Operating Procedures Library
          </span>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-white mt-0.5">SOP Governance & Catalog</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Institutional operating templates for showroom opening, daily floor readiness, trials, and closing reconciliation.
          </p>
        </div>
        {canCreateSOP ? (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#C59B27] hover:from-[#E6C275] hover:to-[#B8860B] text-black font-bold text-xs flex items-center gap-2 shadow-lg shadow-[#D4AF37]/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New SOP Definition</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#07110F] border border-[#1B3630] text-xs text-slate-400">
            <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Authoring reserved for Super Admin</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* SOP Catalog List */}
        <div className="space-y-2.5">
          {sops.map((sop) => (
            <div
              key={sop._id}
              onClick={() => setSelectedSop(sop)}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                selectedSop?._id === sop._id
                  ? 'bg-[#122421] border-[#D4AF37] shadow-lg'
                  : 'bg-[#0B1715] border-[#1B3630] hover:border-[#2A4D45]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#07110F] text-[#D4AF37] border border-[#1B3630]">
                  {sop.code}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#07110F] text-slate-400 font-mono border border-[#1B3630]">
                  v{sop.currentVersion}
                </span>
              </div>
              <h3 className="font-bold text-white text-sm hover:text-[#F3E5AB] transition-colors">{sop.title}</h3>
              <p className="text-xs text-slate-400 line-clamp-1 mt-1">{sop.description}</p>
              <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500">
                <span>{sop.category}</span> • <span>Priority: {sop.priority}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Selected SOP Detail Inspector */}
        <div className="md:col-span-2">
          {selectedSop ? (
            <div className="bg-[#0B1715] border border-[#1B3630] rounded-2xl p-6 space-y-6 shadow-xl">
              <div className="border-b border-[#1B3630] pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[#D4AF37] font-semibold">{selectedSop.code}</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#07110F] text-[#F3E5AB] border border-[#D4AF37]/50 font-mono">
                    Active Version {selectedSop.currentVersion}
                  </span>
                </div>
                <h2 className="text-xl font-serif font-bold text-white mt-1.5">{selectedSop.title}</h2>
                <p className="text-xs text-slate-400 mt-1">{selectedSop.description}</p>
              </div>

              {/* Version Details */}
              {selectedSop.versions && selectedSop.versions.length > 0 && (
                <div className="space-y-5 text-xs">
                  {/* Instructions */}
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Operational Instructions</span>
                    </h4>
                    <p className="p-3.5 rounded-xl bg-[#07110F] border border-[#1B3630] text-slate-200 leading-relaxed">
                      {selectedSop.versions[0].instructions || 'Standard showroom procedure. Follow checklist items carefully.'}
                    </p>
                  </div>

                  {/* Checklist Items */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <CheckSquare className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Standard Checklist Items ({selectedSop.versions[0].checklistItems.length})</span>
                    </h4>
                    <div className="space-y-1.5">
                      {selectedSop.versions[0].checklistItems.map((item, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-[#07110F] border border-[#1B3630] flex items-center justify-between">
                          <span className="text-slate-200">{item.text}</span>
                          <span className="text-[10px] text-amber-400 font-mono px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                            Required Check
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Timing & SLA */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="p-3.5 rounded-xl bg-[#07110F] border border-[#1B3630]">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Acknowledgment Window</span>
                      <span className="font-mono font-bold text-white text-base mt-0.5 block">
                        {selectedSop.versions[0].timing?.ackDeadlineMinutes || 10} Mins
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#07110F] border border-[#1B3630]">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Completion Deadline</span>
                      <span className="font-mono font-bold text-white text-base mt-0.5 block">
                        {selectedSop.versions[0].timing?.completionDeadlineMinutes || 30} Mins
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center bg-[#0B1715] border border-[#1B3630] rounded-2xl text-slate-400 text-sm">
              Select an SOP template to inspect its details.
            </div>
          )}
        </div>
      </div>

      {/* Create SOP Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-[#0B1715] border border-[#1B3630] rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-[#1B3630] flex items-center justify-between bg-[#07110F]">
              <h3 className="font-serif font-bold text-white text-base">Author Standard Operating Procedure</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSOP} className="p-5 sm:p-6 space-y-4 text-xs overflow-y-auto">
              {error && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">{error}</div>}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">SOP Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SOP-OPEN-01"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full bg-[#07110F] border border-[#1B3630] rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-[#D4AF37] font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#07110F] border border-[#1B3630] rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                  >
                    <option value="OPENING">Store Opening</option>
                    <option value="DAILY_OPS">Daily Floor Operations</option>
                    <option value="CLOSING">Store Closing</option>
                    <option value="RANDOM_INSPECTION">Random Inspection</option>
                    <option value="URGENT">Urgent Escalation</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Procedure Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Women's Ethnic Rack Presentation & Ironing Verification"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#07110F] border border-[#1B3630] rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Description</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Provide a brief summary of what this standard procedure accomplishes..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#07110F] border border-[#1B3630] rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-[#D4AF37] resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Checklist Items (One per line)</label>
                <textarea
                  rows={3}
                  required
                  value={checklistText}
                  onChange={(e) => setChecklistText(e.target.value)}
                  className="w-full bg-[#07110F] border border-[#1B3630] rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-[#D4AF37] font-mono text-[11px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Ack Window (Minutes)</label>
                  <input
                    type="number"
                    min={5}
                    value={ackDeadline}
                    onChange={(e) => setAckDeadline(Number(e.target.value))}
                    className="w-full bg-[#07110F] border border-[#1B3630] rounded-xl p-2.5 text-slate-200 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Completion Window (Minutes)</label>
                  <input
                    type="number"
                    min={10}
                    value={compDeadline}
                    onChange={(e) => setCompDeadline(Number(e.target.value))}
                    className="w-full bg-[#07110F] border border-[#1B3630] rounded-xl p-2.5 text-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#1B3630] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#1B3630] text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#C59B27] hover:from-[#E6C275] hover:to-[#B8860B] text-black font-bold shadow-md disabled:opacity-50"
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
