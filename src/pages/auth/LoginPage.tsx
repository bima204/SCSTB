import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  AlertCircle,
  Lock,
  Mail,
  KeyRound,
  Camera,
  CheckCircle2,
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
  // VIEW 1: HALAMAN LOGIN RESPONSIF (SPLIT CARD DESKTOP + 1 KOLOM MOBILE)
  // =======================================================================
  if (viewMode === 'login') {
    return (
      <div className="login-page-light relative min-h-screen bg-[#F3F6FA] text-slate-800 flex flex-col justify-center items-center px-4 py-6 sm:p-6 overflow-x-hidden font-sans">
        {/* Latar belakang dot-pattern halus & cahaya ambient samar */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            backgroundImage: 'radial-gradient(rgba(11, 19, 43, 0.09) 1.2px, transparent 1.2px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -top-28 -left-24 w-96 h-96 rounded-full bg-[#8CE000]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-[#0B132B]/15 blur-3xl"
        />

        <div className="relative z-10 w-full max-w-4xl">
          {/* Split Card Container */}
          <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-xl shadow-slate-900/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Panel Kiri: Branding Navy Gelap (#0B132B) */}
            <div className="lg:col-span-5 relative bg-[#0B132B] text-white p-6 sm:p-8 flex flex-col justify-between overflow-hidden">
              {/* Ambient glow dalam panel gelap */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#8CE000]/20 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-12 w-56 h-56 rounded-full bg-blue-500/10 blur-2xl"
              />

              <div className="relative z-10">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white p-1.5 shadow-md shrink-0 flex items-center justify-center">
                    <img
                      src="/app-logo.svg"
                      alt="Logo SCS Banjarnegara"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#8CE000]/15 border border-[#8CE000]/30 text-[#8CE000] text-[10px] font-bold uppercase tracking-wider mb-1">
                      Enterprise ERP
                    </span>
                    <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight">
                      SCS Banjarnegara
                    </h1>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 mt-4 leading-relaxed">
                  Sistem Informasi Manajemen Akuntansi &amp; Kasir
                </p>
              </div>

              {/* Poin ringkas di layar desktop */}
              <div className="relative z-10 hidden lg:block space-y-3 my-8 pt-6 border-t border-white/10">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-[#8CE000] mt-1.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Absensi Selfie Real-Time</div>
                    <div className="text-[11px] text-slate-400">Verifikasi kehadiran langsung dengan kamera</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-[#8CE000] mt-1.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Akuntansi Double-Entry</div>
                    <div className="text-[11px] text-slate-400">Jurnal, Laba Rugi, Neraca &amp; Arus Kas otomatis</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-[#8CE000] mt-1.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Gudang &amp; Distribusi Terpadu</div>
                    <div className="text-[11px] text-slate-400">Kontrol stok, faktur, dan surat jalan dalam satu sistem</div>
                  </div>
                </div>
              </div>

              <div className="relative z-10 hidden lg:flex items-center justify-between text-[11px] text-slate-400 pt-4 border-t border-white/10">
                <span>PT Surya Cerah Semesta</span>
                <span className="inline-flex items-center gap-1.5 text-[#8CE000] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8CE000]" />
                  Siap Digunakan
                </span>
              </div>
            </div>

            {/* Panel Kanan: Aksi Cepat Absensi & Form Masuk Akun */}
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-9 flex flex-col justify-center">
              {/* Tombol Aksi Cepat: Absensi Karyawan */}
              <button
                type="button"
                onClick={() => {
                  setViewMode('kiosk');
                  setKioskMessage(null);
                  setCapturedPhotoUrl('');
                  setPinVerifiedUser(null);
                }}
                className="w-full min-h-[56px] py-3.5 px-4 rounded-2xl bg-[#8CE000] hover:bg-[#7ecc00] text-[#0B132B] font-extrabold flex items-center justify-between shadow-sm transition-all cursor-pointer active:scale-[0.99]"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#0B132B] text-[#8CE000] flex items-center justify-center shrink-0">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <div className="font-extrabold text-sm text-[#0B132B] leading-snug">
                      Absensi Karyawan
                    </div>
                    <div className="text-xs text-[#0B132B]/80 font-semibold">
                      Klik untuk buka Kamera Selfie
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-[#0B132B] shrink-0" />
              </button>

              {/* Pemisah */}
              <div className="relative flex py-5 items-center">
                <div className="flex-grow border-t border-slate-200" />
                <span className="flex-shrink mx-3.5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                  ATAU MASUK AKUN
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              {loginError && (
                <div className="p-3.5 mb-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-medium flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{loginError}</span>
                </div>
              )}

              {/* Form Masuk Sistem */}
              <form onSubmit={handleSystemLogin} autoComplete="off" className="space-y-4">
                <div>
                  <label
                    htmlFor="simak_login_email"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Email Akun
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="simak_login_email"
                      type="email"
                      name="simak_login_email"
                      autoComplete="off"
                      readOnly
                      onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@simak.local"
                      className="w-full min-h-[48px] pl-11 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-[15px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B132B] focus:ring-2 focus:ring-[#0B132B]/10 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="simak_login_pin"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    PIN / Sandi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="simak_login_pin"
                      type={showPassword ? 'text' : 'password'}
                      name="simak_login_pin"
                      autoComplete="new-password"
                      readOnly
                      onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                      required
                      value={passwordOrPin}
                      onChange={(e) => setPasswordOrPin(e.target.value)}
                      placeholder="Masukkan PIN atau sandi"
                      className="w-full min-h-[48px] pl-11 pr-12 py-3 rounded-xl bg-slate-50 border border-slate-200 text-[15px] text-slate-900 placeholder:text-slate-400 font-mono tracking-wider focus:bg-white focus:outline-none focus:border-[#0B132B] focus:ring-2 focus:ring-[#0B132B]/10 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg text-slate-400 hover:text-[#0B132B] hover:bg-slate-200/60 flex items-center justify-center cursor-pointer transition-colors"
                      aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] py-3.5 px-5 rounded-xl bg-[#0B132B] hover:bg-[#152247] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors mt-2"
                >
                  <span>Masuk ke Sistem</span>
                  <ArrowRight className="w-4 h-4 text-[#8CE000]" />
                </button>
              </form>
            </div>
          </div>

          <div className="text-center text-xs text-slate-500 mt-5">
            &copy; 2026 SCS Banjarnegara &bull; Sistem Informasi Manajemen Akuntansi &amp; Kasir
          </div>
        </div>
      </div>
    );
  }

  // =======================================================================
  // VIEW 2: HALAMAN DEDIKASI PRESENSI KARYAWAN (SPLIT CARD SELARAS LOGIN)
  // =======================================================================
  return (
    <div className="login-page-light relative min-h-screen bg-[#F3F6FA] text-slate-800 flex flex-col justify-center items-center px-4 py-6 sm:p-6 overflow-x-hidden font-sans">
      {/* Latar belakang dot-pattern halus & cahaya ambient samar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(11, 19, 43, 0.09) 1.2px, transparent 1.2px)',
          backgroundSize: '22px 22px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -left-24 w-96 h-96 rounded-full bg-[#8CE000]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-[#0B132B]/15 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-4xl">
        <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-xl shadow-slate-900/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Panel Kiri: Branding & Panduan Presensi (#0B132B) */}
          <div className="lg:col-span-5 relative bg-[#0B132B] text-white p-6 sm:p-8 flex flex-col justify-between overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#8CE000]/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-12 w-56 h-56 rounded-full bg-blue-500/10 blur-2xl"
            />

            <div className="relative z-10">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white p-1.5 shadow-md shrink-0 flex items-center justify-center">
                  <img
                    src="/app-logo.svg"
                    alt="Logo SCS Banjarnegara"
                    className="w-full h-full object-contain rounded-xl"
                  />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#8CE000]/15 border border-[#8CE000]/30 text-[#8CE000] text-[10px] font-bold uppercase tracking-wider mb-1">
                    Presensi Live Selfie
                  </span>
                  <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight">
                    SCS Banjarnegara
                  </h1>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 mt-4 leading-relaxed">
                Verifikasi Kehadiran Karyawan Real-Time dengan Kamera
              </p>
            </div>

            <div className="relative z-10 hidden lg:block space-y-3.5 my-8 pt-6 border-t border-white/10">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#8CE000] text-[#0B132B] text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Verifikasi PIN Karyawan</div>
                  <div className="text-[11px] text-slate-400">Masukkan PIN pribadi untuk identifikasi akun</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#8CE000] text-[#0B132B] text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Ambil Foto Selfie Live</div>
                  <div className="text-[11px] text-slate-400">Kamera terbuka otomatis setelah PIN tervalidasi</div>
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-[11px] text-slate-300 space-y-1 mt-3">
                <div className="flex items-center gap-1.5 font-bold text-[#8CE000]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Alur Data Otomatis</span>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Foto selfie dapat ditinjau Owner &amp; rekap kehadiran langsung masuk ke modul Penggajian Akuntan.
                </p>
              </div>
            </div>

            <div className="relative z-10 hidden lg:flex items-center justify-between text-[11px] text-slate-400 pt-4 border-t border-white/10">
              <span>{defaultShift.shift_name}</span>
              <span className="inline-flex items-center gap-1.5 text-[#8CE000] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8CE000]" />
                Kiosk Aktif
              </span>
            </div>
          </div>

          {/* Panel Kanan: Form PIN & Kamera Selfie */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-5">
            {/* Header Kembali ke Login */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setViewMode('login');
                  setPinVerifiedUser(null);
                  setCapturedPhotoUrl('');
                  setKioskMessage(null);
                }}
                className="min-h-[40px] text-xs font-bold text-slate-600 hover:text-[#0B132B] flex items-center gap-1.5 px-3 py-2 -ml-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span className="sm:hidden">Kembali</span>
                <span className="hidden sm:inline">Kembali ke Halaman Masuk</span>
              </button>
              <div className="text-[10px] font-bold px-3 py-1 rounded-full bg-[#8CE000]/20 text-[#0B132B] border border-[#8CE000]/50 whitespace-nowrap shrink-0">
                Presensi Kehadiran
              </div>
            </div>

            {kioskMessage && (
              <div
                className={`p-3.5 rounded-2xl text-[13px] font-medium flex items-center gap-2.5 border ${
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
              <div className="space-y-5 py-2">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#8CE000]/20 border border-[#8CE000]/40 text-[#0B132B] flex items-center justify-center shrink-0">
                    <KeyRound className="w-6 h-6 text-[#0B132B]" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-[#0B132B]">
                      Masukkan PIN Karyawan
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ketik PIN Anda untuk mengaktifkan kamera foto selfie real-time.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleVerifyPinForCamera} className="space-y-4">
                  <div>
                    <label
                      htmlFor="simak_kiosk_pin"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      PIN Kehadiran Karyawan
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="simak_kiosk_pin"
                        type={showKioskPin ? 'text' : 'password'}
                        required
                        maxLength={32}
                        value={kioskPin}
                        onChange={(e) => setKioskPin(e.target.value.trim())}
                        placeholder="Masukkan PIN karyawan"
                        className="w-full min-h-[48px] pl-11 pr-12 py-3 rounded-xl bg-slate-50 border border-slate-200 text-center text-[15px] text-slate-900 placeholder:text-slate-400 font-mono tracking-widest focus:bg-white focus:outline-none focus:border-[#0B132B] focus:ring-2 focus:ring-[#0B132B]/10 transition-all"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowKioskPin(!showKioskPin)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg text-slate-400 hover:text-[#0B132B] hover:bg-slate-200/60 flex items-center justify-center cursor-pointer transition-colors"
                        aria-label={showKioskPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                      >
                        {showKioskPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[48px] py-3.5 px-5 rounded-xl bg-[#8CE000] hover:bg-[#7ecc00] text-[#0B132B] font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Verifikasi &amp; Buka Kamera Selfie</span>
                  </button>
                </form>
              </div>
            ) : (
              /* LANGKAH 2: SETELAH PIN TERVERIFIKASI, BUKA KAMERA & AMBIL SELFIE */
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-[#8CE000]/15 border border-[#8CE000]/40 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-[#0B132B]/70 uppercase tracking-wider block">
                      Karyawan Teridentifikasi
                    </span>
                    <div className="font-extrabold text-sm text-[#0B132B]">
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
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-[#0B132B] hover:bg-slate-50 cursor-pointer"
                  >
                    Ganti Akun
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#0B132B]" />
                    <span>Ambil Foto Wajah Selfie Live</span>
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
                  className="w-full min-h-[48px] py-3.5 px-5 rounded-xl bg-[#0B132B] hover:bg-[#152247] disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#8CE000]" />
                  <span>
                    {isSubmittingKiosk ? 'Menyimpan Absensi...' : 'Simpan Absensi Hadir (Clock-In)'}
                  </span>
                </button>
              </div>
            )}

            {/* Info singkat di mobile */}
            <div className="lg:hidden pt-3 border-t border-slate-100 text-[11px] text-slate-500">
              Foto selfie tersimpan untuk audit <strong>Owner</strong> &amp; rekap langsung diteruskan ke <strong>Akuntan</strong>.
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-500 mt-5">
          &copy; 2026 SCS Banjarnegara &bull; Sistem Informasi Manajemen Akuntansi &amp; Kasir
        </div>
      </div>
    </div>
  );
};
