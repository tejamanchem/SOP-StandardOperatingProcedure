import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCw,
  Copy,
  Check,
  Globe,
  Key,
  ShieldCheck,
  Zap,
  Layers,
  ArrowRight,
} from 'lucide-react';

interface IntegrationEvent {
  id: string;
  erpEvent: string;
  targetSop: string;
  store: string;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  timestamp: string;
}

export const IntegrationsView: React.FC = () => {
  const { tr } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [testingTrigger, setTestingTrigger] = useState(false);
  const [testSuccess, setTestSuccess] = useState<string | null>(null);

  const [events, setEvents] = useState<IntegrationEvent[]>([
    {
      id: 'EVT-1092',
      erpEvent: 'INVENTORY.GRN_CREATED',
      targetSop: 'Stock Inward & Quality Inspection SOP',
      store: 'AVANI Showroom - Palakollu',
      status: 'SUCCESS',
      timestamp: '2026-10-26 11:20 AM',
    },
    {
      id: 'EVT-1091',
      erpEvent: 'POS.DAY_END_CLOSE',
      targetSop: 'Cash Counter & Register Reconciliation',
      store: 'AVANI Showroom - Palakollu',
      status: 'SUCCESS',
      timestamp: '2026-10-25 09:45 PM',
    },
    {
      id: 'EVT-1090',
      erpEvent: 'STOCK.DISCREPANCY_FLAGGED',
      targetSop: 'Bridal Couture High-Value Discrepancy Check',
      store: 'AVANI Showroom - Palakollu',
      status: 'SUCCESS',
      timestamp: '2026-10-25 04:15 PM',
    },
  ]);

  const webhookUrl = 'https://api.avani-retail.com/api/v1/integrations/erp-webhook';

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateGrn = () => {
    setTestingTrigger(true);
    setTestSuccess(null);
    setTimeout(() => {
      const newEvt: IntegrationEvent = {
        id: `EVT-${Math.floor(1000 + Math.random() * 9000)}`,
        erpEvent: 'INVENTORY.GRN_CREATED',
        targetSop: 'Stock Inward & Quality Inspection SOP',
        store: 'AVANI Showroom - Palakollu',
        status: 'SUCCESS',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setEvents((prev) => [newEvt, ...prev]);
      setTestingTrigger(false);
      setTestSuccess('ERP Event Received: Dispatched "Stock Inward & Quality Inspection SOP" to store floor.');
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Cloud ERP Integration Engine</h2>
          <p className="text-xs text-slate-500">
            Real-time API & webhook bridge connecting SAP/NetSuite/Odoo events directly into SOP triggers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            ERP Webhook Gateway Active
          </span>
        </div>
      </div>

      {/* Gateway Configuration & Webhook Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Endpoint Configuration */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-slate-400" />
            <h3 className="font-bold text-slate-900 text-sm">ERP Webhook Receiver Endpoint</h3>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Inbound HTTP POST Target</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={webhookUrl}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800"
              />
              <button
                onClick={handleCopyWebhook}
                className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 shrink-0"
                title="Copy Webhook URL"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Configure this destination endpoint in your ERP System (e.g. SAP Event Mesh or NetSuite SuiteScript).
            </p>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-slate-400" />
              <span>HMAC Secret Signature Token</span>
            </label>
            <input
              type="password"
              readOnly
              value="avn_sec_live_9837a6b1049c8f"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800"
            />
          </div>
        </div>

        {/* Live Simulator & Event Mappings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#D4AF37]" />
              <h3 className="font-bold text-slate-900 text-sm">Automated Event-to-SOP Workflow</h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              When the cloud ERP emits a retail warehouse event, the SOP platform automatically dispatches the corresponding verification task.
            </p>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2 mt-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-slate-600">INVENTORY.GRN_CREATED</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-900">Stock Inward Inspection SOP</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-slate-600">POS.DAY_END_CLOSE</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-900">Cash Register Reconciliation</span>
              </div>
            </div>
          </div>

          <div>
            {testSuccess && (
              <div className="mb-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{testSuccess}</span>
              </div>
            )}

            <button
              onClick={handleSimulateGrn}
              disabled={testingTrigger}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${testingTrigger ? 'animate-spin' : ''}`} />
              <span>{testingTrigger ? 'Triggering ERP Webhook...' : 'Simulate ERP Event (GRN Created)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Integration Inbound Log Feed */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Inbound ERP Webhook Event Log ({events.length})
          </span>
          <span className="text-xs text-slate-400">Automatic retry & audit trail active</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-100">
                <th className="py-3 px-4">Event ID</th>
                <th className="py-3 px-4">ERP Event Type</th>
                <th className="py-3 px-4">Triggered SOP Task</th>
                <th className="py-3 px-4">Store Branch</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{evt.id}</td>
                  <td className="py-3.5 px-4 font-mono text-purple-700 font-semibold">{evt.erpEvent}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">{tr(evt.targetSop)}</td>
                  <td className="py-3.5 px-4 text-slate-600">{tr(evt.store)}</td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      DISPATCHED
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 font-mono">{evt.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
