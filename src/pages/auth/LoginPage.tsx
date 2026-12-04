import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  AlertCircle,
  Lock,
  Mail,
  KeyRound,
  Camera,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Eye,
  EyeOff,
} from 'lucide-react';
import { User } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RealtimeCameraCapture } from '../../components/camera/RealtimeCameraCapture';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  // Mode: 'login' (Halaman login biasa) atau 'kiosk' (Pindah halaman absensi selfie)
  const [viewMode, setViewMode] = useState<'login' | 'kiosk'>('login');

  // Login State (selalu kosong di awal)
  const [authMode] = useState<'email' | 'pin'>('email');
  const [email, setEmail] = useState('');
  const [passwordOrPin, setPasswordOrPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showKioskPin, setShowKioskPin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Kiosk Absensi State
  const [users, setUsers] = useState<User[]>(() => mockDatabaseService.getUsers());

  useEffect(() => {
    mockDatabaseService.syncWithDatabase().then((ok) => {
      if (ok) {
        setUsers(mockDatabaseService.getUsers());
      }
    });
  }, []);
  const shifts = mockDatabaseService.getShifts();
  const defaultShift = shifts[0] || {
    id: 'shift-pagi',
    shift_name: 'Shift Pagi (08:00 - 16:00)',
    start_time: '08:00:00',
    end_time: '16:00:00',
    grace_period_minutes: 15,
  };

  const [kioskPin, setKioskPin] = useState<string>('');
  const [pinVerifiedUser, setPinVerifiedUser] = useState<User | null>(null);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string>('');
  const [kioskMessage, setKioskMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmittingKiosk, setIsSubmittingKiosk] = useState(false);

  const handleSystemLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const synced = await mockDatabaseService.syncWithDatabase();
    const activeUsers = mockDatabaseService.getUsers();
    if (synced) {
      setUsers(activeUsers);
    } else if (activeUsers.length === 0) {
      setLoginError('Server database belum aktif (port 3001). Jalankan "npm run server" terlebih dahulu.');
      return;
    }

    if (authMode === 'pin') {
      const found = activeUsers.find((u) => u.pin_code === passwordOrPin);
      if (!found) {
        setLoginError('PIN autentikasi tidak valid.');
        return;
      }
      onLoginSuccess(found);
    } else {
      const found = activeUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!found) {
        setLoginError('Alamat email tidak terdaftar.');
        return;
      }
      if (found.pin_code !== passwordOrPin) {
        setLoginError('Kata sandi / PIN salah.');
        return;
      }
      onLoginSuccess(found);
    }
  };

  // Verifikasi PIN Karyawan untuk membuka kamera selfie
  const handleVerifyPinForCamera = async (e: React.FormEvent) => {
    e.preventDefault();
    setKioskMessage(null);

    if (!kioskPin.trim()) {
      setKioskMessage({ type: 'error', text: 'Masukkan PIN Karyawan terlebih dahulu.' });
      return;
    }

    const synced = await mockDatabaseService.syncWithDatabase();
    const activeUsers = mockDatabaseService.getUsers();
    if (synced) {
      setUsers(activeUsers);
    } else if (activeUsers.length === 0) {
      setKioskMessage({
        type: 'error',
        text: 'Server database belum aktif (port 3001). Jalankan "npm run server" terlebih dahulu.',
      });
      return;
    }

    const matched = activeUsers.find((u) => u.pin_code === kioskPin);
    if (matched) {
      setPinVerifiedUser(matched);
      setKioskMessage({ type: 'success', text: `PIN Terverifikasi: ${matched.name}. Kamera selfie terbuka.` });
    } else {
      setKioskMessage({
        type: 'error',
        text: 'PIN tidak ditemukan. Pastikan PIN karyawan Anda sudah benar.',
      });
    }
  };

  // Kirim Absensi Selfie
  const handleSubmitSelfieAttendance = () => {
    if (!pinVerifiedUser) return;
    if (!capturedPhotoUrl) {
      setKioskMessage({ type: 'error', text: 'Wajib ambil foto wajah selfie sebelum menyimpan absensi.' });
      return;
    }

    setIsSubmittingKiosk(true);
    try {
      mockDatabaseService.recordAttendanceClockIn({
        user: pinVerifiedUser,
        shift: defaultShift,
        photoUrl: capturedPhotoUrl,
      });

      setKioskMessage({
        type: 'success',
        text: `Absensi hadir berhasil disimpan untuk ${pinVerifiedUser.name}! Data diteruskan ke Akuntan (Penggajian) & Foto dapat ditinjau oleh Owner.`,
      });

      // Reset setelah 2.5 detik kembali siap untuk karyawan berikutnya
      setTimeout(() => {
        setKioskPin('');
        setPinVerifiedUser(null);
        setCapturedPhotoUrl('');
      }, 2500);
    } catch {
      setKioskMessage({ type: 'error', text: 'Gagal merekam absensi.' });
    } finally {
      setIsSubmittingKiosk(false);
    }
  };

  // =======================================================================
  // VIEW 1: HALAMAN LOGIN BIASA (DENGAN BUTTON PINDAH KE ABSENSI)
  // =======================================================================
  if (viewMode === 'login') {
    return (
      <div className="login-page-light min-h-screen bg-[#F0F2F5] text-slate-800 flex flex-col justify-center items-center p-4 font-sans">
        <div className="w-full max-w-md">
          {/* Card Login Utama */}
          <div className="bg-white rounded-[28px] border border-slate-200/80 p-7 sm:p-8 shadow-sm">
            {/* Header Brand */}
            <div className="flex flex-col items-center text-center pb-6 border-b border-slate-100">
              <img
                src="/app-logo.svg"
                alt="Logo SCS Banjarnegara"
                className="w-14 h-14 rounded-2xl shadow-sm mb-3"
              />
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                SCS Banjarnegara
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Sistem Informasi Manajemen Akuntansi &amp; Kasir
              </p>
            </div>

            {/* Tombol Khusus Pindah ke Halaman Presensi Selfie */}
            <div className="my-5">
              <button
                type="button"
                onClick={() => {
                  setViewMode('kiosk');
                  setKioskMessage(null);
                  setCapturedPhotoUrl('');
                  setPinVerifiedUser(null);
                }}
                className="w-full py-3.5 px-4 rounded-2xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-extrabold text-xs flex items-center justify-between shadow-xs transition-all cursor-pointer active:scale-[0.99]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-lime-950 text-lime-400 flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="font-bold text-xs text-lime-950">Absensi Karyawan</div>
                    <div className="text-[10px] text-lime-900 font-semibold">Klik untuk buka Kamera Selfie</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-lime-950" />
              </button>
            </div>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                atau Masuk Akun
              </span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {loginError && (
              <div className="p-3 my-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{loginError}</span>
              </div>
            )}

            {/* Form Login Biasa */}
            <form onSubmit={handleSystemLogin} autoComplete="off" className="space-y-3.5 mt-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Akun:
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    name="simak_login_email"
                    autoComplete="off"
                    readOnly
                    onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder=""
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PIN / Sandi:
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="simak_login_pin"
                    autoComplete="new-password"
                    readOnly
                    onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                    required
                    value={passwordOrPin}
                    onChange={(e) => setPasswordOrPin(e.target.value)}
                    placeholder=""
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono tracking-widest focus:bg-white focus:outline-none focus:border-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors mt-2"
              >
                <span>Masuk ke Sistem</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          <div className="text-center text-[11px] text-slate-400 mt-5">
            &copy; 2026 SCS Banjarnegara &bull; Sistem Informasi Akuntansi &amp; Kasir
          </div>
        </div>
      </div>
    );
  }

  // =======================================================================
  // VIEW 2: HALAMAN DEDIKASI PRESENSI KARYAWAN (ISI PIN DULU BARU BUKA KAMERA)
  // =======================================================================
  return (
    <div className="login-page-light min-h-screen bg-[#F0F2F5] text-slate-800 flex flex-col justify-center items-center p-3 sm:p-4 font-sans">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl sm:rounded-[28px] border border-slate-200/80 p-5 sm:p-7 shadow-sm space-y-5">
          {/* Header Presensi & Tombol Kembali ke Login */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <button
              type="button"
              onClick={() => {
                setViewMode('login');
                setPinVerifiedUser(null);
                setCapturedPhotoUrl('');
              }}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 px-2 py-1.5 -ml-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Kembali</span>
              <span className="hidden sm:inline">Kembali ke Halaman Masuk</span>
            </button>
            <div className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-lime-100 text-lime-900 border border-lime-300 whitespace-nowrap shrink-0">
              Presensi Kehadiran
            </div>
          </div>

          {kioskMessage && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                kioskMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {kioskMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{kioskMessage.text}</span>
            </div>
          )}

          {/* LANGKAH 1: ISI PIN DAHULU */}
          {!pinVerifiedUser ? (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-2xl bg-lime-100 text-lime-800 flex items-center justify-center mx-auto mb-2">
                  <KeyRound className="w-6 h-6 text-lime-700" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  Masukkan PIN Karyawan
                </h2>
                <p className="text-xs text-slate-500">
                  Ketik PIN Anda untuk mengaktifkan kamera foto selfie real-time.
                </p>
              </div>

              <form onSubmit={handleVerifyPinForCamera} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    PIN Kehadiran Karyawan:
                  </label>
                  <div className="relative">
                    <input
                      type={showKioskPin ? 'text' : 'password'}
                      required
                      maxLength={32}
                      value={kioskPin}
                      onChange={(e) => setKioskPin(e.target.value.trim())}
                      placeholder="Masukkan PIN"
                      className="w-full px-10 py-3 rounded-xl bg-slate-50 border border-slate-200 text-center text-base text-slate-900 font-mono tracking-widest focus:bg-white focus:outline-none focus:border-lime-500"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowKioskPin(!showKioskPin)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showKioskPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                    >
                      {showKioskPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Verifikasi &amp; Buka Kamera Selfie</span>
                </button>
              </form>
            </div>
          ) : (
            /* LANGKAH 2: SETELAH PIN TERVERIFIKASI, BUKA KAMERA & AMBIL SELFIE */
            <div className="space-y-4">
              <div className="p-3 rounded-2xl bg-lime-50 border border-lime-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-lime-800 uppercase tracking-wider block">
                    Karyawan Teridentifikasi:
                  </span>
                  <div className="font-bold text-xs text-slate-900">
                    {pinVerifiedUser.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPinVerifiedUser(null);
                    setCapturedPhotoUrl('');
                    setKioskPin('');
                  }}
                  className="text-[10px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Ganti Akun
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-lime-600" />
                  <span>Ambil Foto Wajah Selfie Live:</span>
                </label>

                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 p-2">
                  <RealtimeCameraCapture
                    label="Ambil Foto Kehadiran"
                    userName={pinVerifiedUser.name}
                    facingMode="user"
                    value={capturedPhotoUrl}
                    onCapture={(url) => setCapturedPhotoUrl(url)}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmitSelfieAttendance}
                disabled={isSubmittingKiosk || !capturedPhotoUrl}
                className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-all disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isSubmittingKiosk ? 'Menyimpan Absensi...' : 'Simpan Absensi Hadir (Clock-In)'}
                </span>
              </button>
            </div>
          )}

          {/* Privacy Note: Masuk ke Owner & Akuntan */}
          <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-500 space-y-1">
            <div className="flex items-center gap-1 text-slate-700 font-semibold">
              <Lock className="w-3 h-3 text-amber-500" />
              <span>Alur Data Otomatis:</span>
            </div>
            <p className="leading-relaxed">
              &bull; <strong>Foto Selfie:</strong> Tersimpan aman dan dapat ditinjau oleh <strong>Owner</strong>.<br />
              &bull; <strong>Rekap Kehadiran:</strong> Diteruskan langsung ke <strong>Akuntan</strong> untuk pemrosesan gaji bulanan (Payroll).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
