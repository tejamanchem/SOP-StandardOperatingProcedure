import React, { useState, useEffect } from 'react';
import { Store } from '../types';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Building2,
  Users,
  Store as StoreIcon,
  MapPin,
  Clock,
  Phone,
  Mail,
  Shield,
  Layers,
  CheckCircle2,
  AlertCircle,
  Search,
} from 'lucide-react';

export const StoresTeamsView: React.FC = () => {
  const { user } = useAuth();
  const { t, tr } = useLanguage();
  const [stores, setStores] = useState<Store[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [storeDetails, setStoreDetails] = useState<any | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [storesRes, staffRes] = await Promise.all([
        api.getStores(),
        api.getAssignableStaff(),
      ]);

      if (storesRes.success && storesRes.stores.length > 0) {
        setStores(storesRes.stores);
        const primary = storesRes.stores[0];
        setSelectedStore(primary);
        const detailsRes = await api.getStoreDetails(primary._id);
        if (detailsRes.success) {
          setStoreDetails(detailsRes);
        }
      }
      if (staffRes.success) {
        setStaff(staffRes.staff);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectStore = async (s: Store) => {
    setSelectedStore(s);
    try {
      const detailsRes = await api.getStoreDetails(s._id);
      if (detailsRes.success) {
        setStoreDetails(detailsRes);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredStaff = staff.filter((u) => {
    const term = search.toLowerCase();
    return (
      u.fullName.toLowerCase().includes(term) ||
      u.role.toLowerCase().includes(term) ||
      u.employeeId.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Showroom Branches & Operational Teams</h2>
          <p className="text-xs text-slate-500">
            Store location profiles, retail departments, floor supervisors, and associate shifts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700">
            Total Staff: {staff.length} Active Personnel
          </span>
        </div>
      </div>

      {/* Store Branch Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stores.map((s) => {
          const isSelected = selectedStore?._id === s._id;
          return (
            <div
              key={s._id}
              onClick={() => handleSelectStore(s)}
              className={`p-5 rounded-2xl border cursor-pointer transition-all shadow-xs ${
                isSelected
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                    isSelected ? 'bg-white/10 text-amber-300' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {s.storeCode}
                </span>
                <span className="text-[11px] font-medium opacity-80">Active Showroom</span>
              </div>

              <h3 className="font-bold text-base">{tr(s.name)}</h3>

              <div className="text-xs opacity-75 mt-2 space-y-1">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tr(s.address?.street)}, {tr(s.address?.city)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{s.operatingHours?.openTime} - {s.operatingHours?.closeTime}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Showroom Departments in Selected Store */}
      {storeDetails?.departments && (
        <div className="space-y-3">
          <h3 className="font-bold text-slate-900 text-sm">
            Showroom Floor Departments ({storeDetails.departments.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
            {storeDetails.departments.map((dept: any) => (
              <div key={dept._id} className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                    {dept.code}
                  </span>
                  <span className="text-[11px] text-slate-400">Floor {dept.floorNumber}</span>
                </div>
                <div className="font-bold text-xs text-slate-900 truncate">{tr(dept.name)}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Supervisor: <strong className="text-slate-700">{dept.supervisorId?.fullName || 'Assigned'}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Staff Roster Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Store Personnel & Staff Roster</h3>
            <p className="text-xs text-slate-500">Authorized personnel eligible for standard procedure assignments.</p>
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Filter staff by name, role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-slate-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-100">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Shift Status</th>
                <th className="py-3 px-4">Contact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 italic">
                    No staff members found matching filter.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((u) => {
                  const onShift = u.currentShift?.isClockedIn;
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-slate-900 text-amber-300 font-bold flex items-center justify-center text-[10px] shrink-0">
                            {u.fullName?.charAt(0) || 'U'}
                          </div>
                          <span className="font-semibold text-slate-900">{u.fullName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-600">
                        {u.employeeId}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 font-mono">
                          {t(`role.${u.role}`, u.role)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {tr(u.departmentId?.name || 'Showroom Floor')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            onShift
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              onShift ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {onShift ? 'On Shift' : 'Off Shift'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">
                        {u.email}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
