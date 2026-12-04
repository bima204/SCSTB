import React, { useMemo, useState } from 'react';
import {
  BadgeDollarSign,
  CalendarClock,
  CheckCircle2,
  Save,
  Search,
  Users,
  Wallet,
  AlertCircle,
} from 'lucide-react';
import { User } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';

interface SalaryDraft {
  daily_wage: number;
  late_penalty_hourly: number;
  shift_id: string;
}

export const SalarySettingsPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>(() => mockDatabaseService.getUsers());
  const shifts = useMemo(() => mockDatabaseService.getShifts(), []);
  const [disbursementDay, setDisbursementDay] = useState<number>(() =>
    mockDatabaseService.getPayrollDisbursementDay()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [drafts, setDrafts] = useState<Record<string, SalaryDraft>>(() => {
    const initial: Record<string, SalaryDraft> = {};
    for (const u of mockDatabaseService.getUsers()) {
      initial[u.id] = {
        daily_wage: u.daily_wage || 0,
        late_penalty_hourly: u.late_penalty_hourly || 0,
        shift_id: u.shift_id || 'shift-pagi',
      };
    }
    return initial;
  });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => {
      setSavedNotice((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery]);

  const stats = useMemo(() => {
    const staff = users.filter((u) => u.role !== 'owner' && u.is_active !== false);
    const totalDaily = staff.reduce((s, u) => s + (drafts[u.id]?.daily_wage ?? u.daily_wage ?? 0), 0);
    const avgDaily = staff.length > 0 ? Math.round(totalDaily / staff.length) : 0;
    const estMonthly = totalDaily * 25;
    return {
      activeStaffCount: staff.length,
      avgDaily,
      estMonthly,
    };
  }, [users, drafts]);

  const isRowDirty = (u: User): boolean => {
    const d = drafts[u.id];
    if (!d) return false;
    return (
      d.daily_wage !== (u.daily_wage || 0) ||
      d.late_penalty_hourly !== (u.late_penalty_hourly || 0) ||
      d.shift_id !== (u.shift_id || 'shift-pagi')
    );
  };

  const dirtyCount = useMemo(() => users.filter(isRowDirty).length, [users, drafts]);

  const handleDraftChange = (userId: string, patch: Partial<SalaryDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [userId]: {
        ...(prev[userId] || { daily_wage: 0, late_penalty_hourly: 0, shift_id: 'shift-pagi' }),
        ...patch,
      },
    }));
  };

  const handleSaveUserSalary = (user: User) => {
    const d = drafts[user.id];
    if (!d) return;
    mockDatabaseService.updateUser(user.id, {
      daily_wage: Math.max(0, Number(d.daily_wage) || 0),
      late_penalty_hourly: Math.max(0, Number(d.late_penalty_hourly) || 0),
      shift_id: d.shift_id || 'shift-pagi',
    });
    setUsers(mockDatabaseService.getUsers());
    showNotice(`Penetapan gaji ${user.name} berhasil disimpan ke MySQL.`);
  };

  const handleSaveAllDirty = () => {
    let updated = 0;
    for (const u of users) {
      if (isRowDirty(u)) {
        const d = drafts[u.id];
        mockDatabaseService.updateUser(u.id, {
          daily_wage: Math.max(0, Number(d.daily_wage) || 0),
          late_penalty_hourly: Math.max(0, Number(d.late_penalty_hourly) || 0),
          shift_id: d.shift_id || 'shift-pagi',
        });
        updated++;
      }
    }
    if (updated > 0) {
      setUsers(mockDatabaseService.getUsers());
      showNotice(`${updated} penetapan gaji karyawan berhasil disimpan ke MySQL.`);
    }
  };

  const handleSaveDisbursementDay = () => {
    const safeDay = Math.min(31, Math.max(1, Math.round(disbursementDay) || 25));
    setDisbursementDay(safeDay);
    mockDatabaseService.setPayrollDisbursementDay(safeDay);
    showNotice(`Tanggal cair gaji bulanan diatur ke setiap tanggal ${safeDay}.`);
  };

  const roleBadgeClass = (role: string) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300';
      case 'accountant':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300';
      case 'distribusi':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
      default:
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-lime-100 dark:bg-lime-950/50 text-lime-800 dark:text-lime-300 text-[11px] font-bold uppercase tracking-wider mb-2">
            <BadgeDollarSign className="w-3.5 h-3.5" />
            <span>Modul Khusus Owner</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-zinc-100">
            Penetapan Gaji & Kebijakan Upah
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Tetapkan tarif upah harian, denda keterlambatan per jam, shift kerja, dan tanggal pencairan gaji bulanan. Perubahan langsung tersinkron ke MySQL dan dipakai otomatis oleh Absensi & Akuntan.
          </p>
        </div>

        {dirtyCount > 0 && (
          <button
            type="button"
            onClick={handleSaveAllDirty}
            className="px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-lime-400 text-white dark:text-lime-950 font-bold text-xs inline-flex items-center gap-2 shadow-sm hover:opacity-90 transition-opacity cursor-pointer shrink-0"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Semua ({dirtyCount} Perubahan)</span>
          </button>
        )}
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Summary & Jadwal Cair Gaji */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400 text-xs font-semibold">
            <span>Karyawan Aktif (Non-Owner)</span>
            <Users className="w-4 h-4 text-slate-400 dark:text-zinc-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-zinc-100 mt-2 tabular-nums">
            {stats.activeStaffCount} Orang
          </div>
          <div className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
            Terdaftar dalam struktur penggajian
          </div>
        </div>

        <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400 text-xs font-semibold">
            <span>Rata-Rata Upah Harian</span>
            <BadgeDollarSign className="w-4 h-4 text-lime-600 dark:text-lime-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-zinc-100 mt-2 tabular-nums">
            Rp {stats.avgDaily.toLocaleString('id-ID')}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
            Per shift kehadiran penuh
          </div>
        </div>

        <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400 text-xs font-semibold">
            <span>Estimasi Beban Gaji / Bulan</span>
            <Wallet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-zinc-100 mt-2 tabular-nums">
            Rp {stats.estMonthly.toLocaleString('id-ID')}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
            Asumsi 25 hari kerja efektif
          </div>
        </div>

        <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400 text-xs font-semibold">
            <span>Tanggal Cair Gaji Bulanan</span>
            <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-zinc-300">Tgl</span>
            <input
              type="number"
              min={1}
              max={31}
              value={disbursementDay}
              onChange={(e) => setDisbursementDay(Number(e.target.value))}
              className="w-16 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-sm font-black text-center tabular-nums"
            />
            <button
              type="button"
              onClick={handleSaveDisbursementDay}
              className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-lime-400 text-white dark:text-lime-950 text-xs font-bold hover:opacity-90 cursor-pointer"
            >
              Tetapkan
            </button>
          </div>
          <div className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1.5">
            Acuan jadwal transfer gaji oleh Akuntan
          </div>
        </div>
      </div>

      {/* Daftar Karyawan & Penetapan Tarif */}
      <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              Daftar Tarif Upah & Denda Karyawan
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Ubah nominal upah harian atau denda keterlambatan per jam, lalu klik Simpan.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau role..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-lime-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <th className="p-3.5">Karyawan</th>
                <th className="p-3.5">Shift Kerja</th>
                <th className="p-3.5">Upah Harian (Rp)</th>
                <th className="p-3.5">Denda Telat / Jam (Rp)</th>
                <th className="p-3.5 text-right">Estimasi 25 Hari</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 dark:text-zinc-500">
                    Tidak ada karyawan yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const d = drafts[u.id] || {
                    daily_wage: u.daily_wage || 0,
                    late_penalty_hourly: u.late_penalty_hourly || 0,
                    shift_id: u.shift_id || 'shift-pagi',
                  };
                  const dirty = isRowDirty(u);
                  const est25 = (Number(d.daily_wage) || 0) * 25;

                  return (
                    <tr
                      key={u.id}
                      className={`transition-colors ${
                        dirty
                          ? 'bg-amber-50/40 dark:bg-amber-950/10'
                          : 'hover:bg-slate-50/70 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-zinc-100">
                            {u.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${roleBadgeClass(
                              u.role
                            )}`}
                          >
                            {u.role}
                          </span>
                          {u.is_active === false && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                              Nonaktif
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
                          {u.email}
                        </div>
                      </td>

                      <td className="p-3.5">
                        <select
                          value={d.shift_id}
                          onChange={(e) => handleDraftChange(u.id, { shift_id: e.target.value })}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-lime-400"
                        >
                          {shifts.map((sh) => (
                            <option key={sh.id} value={sh.id}>
                              {sh.shift_name} ({sh.start_time.slice(0, 5)}-{sh.end_time.slice(0, 5)})
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="p-3.5">
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={d.daily_wage}
                          onChange={(e) =>
                            handleDraftChange(u.id, { daily_wage: Number(e.target.value) })
                          }
                          className="w-36 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-lime-400"
                        />
                      </td>

                      <td className="p-3.5">
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={d.late_penalty_hourly}
                          onChange={(e) =>
                            handleDraftChange(u.id, { late_penalty_hourly: Number(e.target.value) })
                          }
                          className="w-32 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-lime-400"
                        />
                      </td>

                      <td className="p-3.5 text-right font-mono font-bold text-slate-800 dark:text-zinc-200 tabular-nums">
                        Rp {est25.toLocaleString('id-ID')}
                      </td>

                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSaveUserSalary(u)}
                          disabled={!dirty}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                            dirty
                              ? 'bg-slate-900 dark:bg-lime-400 text-white dark:text-lime-950 hover:opacity-90 cursor-pointer shadow-xs'
                              : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed'
                          }`}
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{dirty ? 'Simpan' : 'Tersimpan'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/40 border-t border-slate-100 dark:border-zinc-800 flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
          <AlertCircle className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
          <span>
            Tarif baru berlaku untuk perhitungan absensi berikutnya. Log absensi yang sudah tercatat tetap menggunakan perhitungan saat clock-in (kecuali direvisi Owner pada Persetujuan Slip Gaji).
          </span>
        </div>
      </div>
    </div>
  );
};
