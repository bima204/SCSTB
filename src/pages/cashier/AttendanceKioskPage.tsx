import React, { useState } from 'react';
import {
  Clock,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Camera,
  Calendar,
  Image as ImageIcon,
  Check,
  X,
  Search,
} from 'lucide-react';
import { User, Attendance } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RealtimeCameraCapture } from '../../components/camera/RealtimeCameraCapture';

interface AttendanceKioskPageProps {
  currentUser?: User;
}

export const AttendanceKioskPage: React.FC<AttendanceKioskPageProps> = ({ currentUser }) => {
  const users = mockDatabaseService.getUsers().filter((u) => u.role !== 'owner');
  const shifts = mockDatabaseService.getShifts();
  const [attendances, setAttendances] = useState<Attendance[]>(() =>
    mockDatabaseService.getAttendances()
  );

  const initialUserId =
    currentUser && currentUser.role !== 'owner'
      ? currentUser.id
      : users[0]?.id || '';

  const getSuggestedAction = (userId: string, list: Attendance[]): 'CLOCK_IN' | 'CLOCK_OUT' => {
    const today = new Date().toISOString().split('T')[0];
    const todayRec = list.find((a) => a.user_id === userId && a.date === today);
    return todayRec && !todayRec.clock_out_time ? 'CLOCK_OUT' : 'CLOCK_IN';
  };

  const [activeTab, setActiveTab] = useState<'record' | 'recap'>(
    currentUser && currentUser.role !== 'owner' ? 'record' : 'recap'
  );
  const [selectedUserId, setSelectedUserId] = useState<string>(initialUserId);
  const [capturedPhoto, setCapturedPhoto] = useState<string>('');
  const [actionType, setActionType] = useState<'CLOCK_IN' | 'CLOCK_OUT'>(() =>
    getSuggestedAction(initialUserId, attendances)
  );
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Photo preview modal state
  const [previewPhoto, setPreviewPhoto] = useState<{
    userName: string;
    photoUrl: string;
    time: string;
    date: string;
    status: string;
    type: 'Masuk (Clock-In)' | 'Pulang (Clock-Out)';
  } | null>(null);

  const [searchFilter, setSearchFilter] = useState('');

  const isPersonalMode = Boolean(currentUser && currentUser.role !== 'owner');
  const selectedUser = isPersonalMode
    ? currentUser!
    : users.find((u) => u.id === selectedUserId) || users[0];

  const visibleAttendances = isPersonalMode
    ? attendances.filter((a) => a.user_id === currentUser!.id)
    : attendances;

  const handleProcessAttendance = () => {
    if (!selectedUser) return;
    if (!capturedPhoto) {
      setNotification({
        type: 'error',
        message: 'Foto wajah selfie live wajib diambil terlebih dahulu.',
      });
      return;
    }

    const shift = shifts.find((s) => s.id === selectedUser.shift_id) || shifts[0];

    if (actionType === 'CLOCK_IN') {
      const record = mockDatabaseService.recordAttendanceClockIn({
        user: selectedUser,
        shift,
        photoUrl: capturedPhoto,
      });

      setNotification({
        type: 'success',
        message: `Absen Masuk Berhasil untuk ${selectedUser.name}! Waktu: ${record.clock_in_time} WIB, Status: ${record.status} (${
          record.status === 'LATE' ? `Terlambat ${record.late_minutes} menit` : 'Tepat Waktu'
        }). Hak Upah Hari Ini: Rp ${record.calculated_wage.toLocaleString('id-ID')}`,
      });
    } else {
      const today = new Date().toISOString().split('T')[0];
      const todayRecord = attendances.find((a) => a.user_id === selectedUser.id && a.date === today);
      if (!todayRecord) {
        setNotification({
          type: 'error',
          message: `${selectedUser.name} belum melakukan Absen Masuk untuk hari ini.`,
        });
        return;
      }

      mockDatabaseService.recordAttendanceClockOut(todayRecord.id, capturedPhoto);
      setNotification({
        type: 'success',
        message: `Absen Pulang Berhasil untuk ${selectedUser.name}! Jam kerja hari ini telah ditutup.`,
      });
    }

    setCapturedPhoto('');
    const updatedList = mockDatabaseService.getAttendances();
    setAttendances(updatedList);
    setActionType(getSuggestedAction(selectedUser.id, updatedList));
    setActiveTab('recap');
  };

  const filteredAttendances = visibleAttendances.filter((a) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      (a.user_name && a.user_name.toLowerCase().includes(q)) ||
      a.date.toLowerCase().includes(q) ||
      a.status.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 text-slate-800 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-lime-600" />
            Presensi Kehadiran Karyawan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Rekap foto verifikasi selfie wajah, detail jam masuk/pulang, dan catatan keterlambatan real-time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Tab Switcher */}
          <div className="flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('recap')}
              className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'recap'
                  ? 'bg-white text-slate-900 font-bold shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-lime-600" />
              <span>Rekap Foto &amp; Waktu ({visibleAttendances.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('record')}
              className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'record'
                  ? 'bg-lime-400 text-lime-950 font-bold shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>+ Ambil Absensi Baru</span>
            </button>
          </div>
        </div>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 shadow-xs ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 text-xs">
            <p className="font-bold">{notification.type === 'success' ? 'Berhasil' : 'Perhatian'}</p>
            <p className="mt-0.5">{notification.message}</p>
          </div>
          <button onClick={() => setNotification(null)} className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      {/* ===================================================================
          TAB 1: REKAP FOTO & DETAIL WAKTU ABSENSI
         =================================================================== */}
      {activeTab === 'recap' && (
        <div className="space-y-4">
          {/* Search bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama karyawan / tanggal / status..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-800"
              />
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Total Rekaman: <strong className="text-slate-800">{filteredAttendances.length}</strong> log kehadiran
            </div>
          </div>

          {filteredAttendances.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Belum Ada Rekap Presensi</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Belum ada data presensi yang tercatat. Silakan ambil absensi baru dengan verifikasi kamera selfie wajah.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('record')}
                className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs shadow-xs cursor-pointer inline-flex items-center gap-1.5"
              >
                <Camera className="w-4 h-4" />
                <span>Buka Kamera Absen</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAttendances.map((a) => {
                const isLate = a.status === 'LATE' || a.late_minutes > 0;
                return (
                  <div
                    key={a.id}
                    className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 flex flex-col justify-between space-y-3 hover:border-slate-300 transition-all"
                  >
                    <div>
                      {/* Top Header Card */}
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <div>
                          <div className="font-bold text-xs text-slate-900">
                            {a.user_name || 'Karyawan'}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3" />
                            <span>{a.date}</span>
                            <span>&bull;</span>
                            <span>{a.shift_name?.split(' ')[0] || 'Shift Pagi'}</span>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            isLate
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : 'bg-lime-100 text-lime-900 border border-lime-300'
                          }`}
                        >
                          {isLate ? `Terlambat ${a.late_minutes}m` : 'Tepat Waktu'}
                        </span>
                      </div>

                      {/* Photo Thumbnail & Time Details */}
                      <div className="grid grid-cols-12 gap-3 mt-3 items-center">
                        {/* Selfie Photo Thumbnail */}
                        <div className="col-span-4">
                          {a.photo_in_url ? (
                            <div
                              onClick={() =>
                                setPreviewPhoto({
                                  userName: a.user_name || 'Karyawan',
                                  photoUrl: a.photo_in_url,
                                  time: a.clock_in_time,
                                  date: a.date,
                                  status: a.status,
                                  type: 'Masuk (Clock-In)',
                                })
                              }
                              className="relative w-full aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer group shadow-2xs"
                              title="Klik untuk memperbesar foto selfie"
                            >
                              <img
                                src={a.photo_in_url}
                                alt="Selfie Absen Masuk"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold">
                                Perbesar
                              </div>
                            </div>
                          ) : (
                            <div className="w-full aspect-square rounded-2xl border border-dashed border-slate-200 flex items-center justify-center text-slate-300 text-[10px]">
                              Tanpa Foto
                            </div>
                          )}
                        </div>

                        {/* Waktu Masuk & Pulang Details */}
                        <div className="col-span-8 space-y-1.5 text-xs">
                          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-[10px] font-bold text-slate-400 block uppercase">
                              Jam Masuk (Clock-In):
                            </span>
                            <div className="font-mono font-bold text-slate-900 text-sm flex items-center gap-1.5">
                              <LogIn className="w-3.5 h-3.5 text-lime-600" />
                              <span>{a.clock_in_time} WIB</span>
                            </div>
                          </div>

                          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-[10px] font-bold text-slate-400 block uppercase">
                              Jam Pulang (Clock-Out):
                            </span>
                            <div className="font-mono font-bold text-slate-900 text-xs flex items-center gap-1.5">
                              <LogOut className="w-3.5 h-3.5 text-slate-400" />
                              <span>{a.clock_out_time ? `${a.clock_out_time} WIB` : 'Belum Pulang'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Status Wage & Payroll Reference */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Upah Tercatat:</span>
                        <span className="font-mono font-bold text-slate-900">
                          Rp {a.calculated_wage.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                          a.is_paid
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}
                      >
                        {a.is_paid ? 'Tergaji (Lunas)' : 'Menunggu Payroll'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          TAB 2: AMBIL ABSENSI BARU DENGAN KAMERA SELFIE
         =================================================================== */}
      {activeTab === 'record' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left Col: Pilih Karyawan & Mode Shift (5 cols) */}
          <div className="md:col-span-5 space-y-4">
            <div className="p-6 rounded-3xl border border-slate-200/90 bg-white shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  {isPersonalMode ? '1. Akun Presensi Pribadi' : '1. Pilih Karyawan'}
                </label>
                {isPersonalMode ? (
                  <div className="p-3.5 rounded-2xl border border-slate-900 bg-slate-900 text-white flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="font-bold text-xs truncate">{currentUser!.name}</div>
                      <div className="text-[11px] text-slate-300 capitalize">
                        {currentUser!.role} &bull;{' '}
                        {shifts.find((s) => s.id === currentUser!.shift_id)?.shift_name || 'Shift Pagi (08:00 - 16:00)'}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-lime-400 text-lime-950 uppercase shrink-0">
                      Privat
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {users.map((u) => {
                      const shift = shifts.find((s) => s.id === u.shift_id);
                      const isSelected = u.id === selectedUserId;
                      return (
                        <div
                          key={u.id}
                          onClick={() => {
                            setSelectedUserId(u.id);
                            setActionType(getSuggestedAction(u.id, attendances));
                            setCapturedPhoto('');
                          }}
                          className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                              : 'border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300 text-slate-800'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="font-semibold text-xs truncate">{u.name}</div>
                            <div className={`text-[11px] truncate capitalize ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                              {u.role} &bull; {shift?.shift_name || 'Shift Pagi'}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-medium ${
                              isSelected ? 'bg-slate-800 text-slate-200' : 'bg-white border border-slate-200 text-slate-600'
                            }`}>
                              Rp {u.daily_wage.toLocaleString('id-ID')}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  2. Tipe Presensi
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActionType('CLOCK_IN')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      actionType === 'CLOCK_IN'
                        ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <LogIn className="w-4 h-4" />
                    Clock-In (Masuk)
                  </button>

                  <button
                    type="button"
                    onClick={() => setActionType('CLOCK_OUT')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      actionType === 'CLOCK_OUT'
                        ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                    Clock-Out (Pulang)
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 leading-relaxed">
                <span className="font-semibold text-slate-700">Toleransi Shift Pagi: </span>
                Mulai 08:00 WIB (Grace period 15 menit). Masuk di atas 08:15 WIB otomatis dihitung penalti keterlambatan pada slip gaji.
              </div>
            </div>
          </div>

          {/* Right Col: Live Camera View & Submit (7 cols) */}
          <div className="md:col-span-7">
            <div className="p-6 rounded-3xl border border-slate-200/90 bg-white shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-slate-700" />
                  <span className="text-xs font-bold text-slate-900">
                    Presensi untuk: <span className="text-slate-900 underline">{selectedUser?.name}</span>
                  </span>
                </div>
                <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                  {actionType === 'CLOCK_IN' ? 'Masuk Shift' : 'Pulang Shift'}
                </span>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50">
                <RealtimeCameraCapture
                  label={`Foto Wajah Live (${actionType === 'CLOCK_IN' ? 'Clock-In' : 'Clock-Out'})`}
                  userName={selectedUser?.name || 'Karyawan'}
                  facingMode="user"
                  value={capturedPhoto}
                  onCapture={(dataUrl) => setCapturedPhoto(dataUrl)}
                />
              </div>

              <button
                type="button"
                onClick={handleProcessAttendance}
                disabled={!capturedPhoto}
                className="w-full py-3 rounded-xl font-bold text-xs bg-lime-400 hover:bg-lime-500 disabled:opacity-40 text-lime-950 shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Kirim &amp; Catat Absensi Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL DETAIL PERBESAR FOTO SELFIE PRESENSI
         =================================================================== */}
      {previewPhoto && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Foto Selfie Kehadiran Real-Time
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {previewPhoto.userName} &bull; {previewPhoto.date} &bull; {previewPhoto.time} WIB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="text-slate-400 hover:text-slate-700 text-base font-bold"
              >
                &times;
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 flex items-center justify-center">
              <img
                src={previewPhoto.photoUrl}
                alt="Foto Selfie Kehadiran"
                className="w-full h-auto max-h-72 object-cover"
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="px-2.5 py-1 rounded-full bg-lime-100 text-lime-900 font-bold border border-lime-300">
                {previewPhoto.status}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
