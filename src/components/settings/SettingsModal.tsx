import React, { useState } from 'react';
import {
  KeyRound,
  X,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Users,
  UserPlus,
  Trash2,
  Edit,
  ArrowRightLeft,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { User, UserRole } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RupiahInput } from '../common/RupiahInput';

interface SettingsModalProps {
  currentUser: User;
  isOpen: boolean;
  onClose: () => void;
  onUserUpdated?: (updatedUser: User) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  currentUser,
  isOpen,
  onClose,
  onUserUpdated,
}) => {
  // Tabs: 'pin' (Ganti PIN), 'switch' (Owner Switch Account), 'admin-users' (Admin Role & User Management)
  const [activeTab, setActiveTab] = useState<'pin' | 'switch' | 'admin-users'>(
    currentUser.role === 'owner' ? 'switch' : currentUser.role === 'admin' ? 'admin-users' : 'pin'
  );

  // Users state
  const [allUsers, setAllUsers] = useState<User[]>(() => mockDatabaseService.getUsers());

  // PIN Form State
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Admin Add/Edit User Form State
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('admin');
  const [formPin, setFormPin] = useState('123456');
  const [formWage, setFormWage] = useState<number>(100000);

  // Owner Rename State
  const [renamingUserId, setRenamingUserId] = useState<string | null>(null);
  const [renamedName, setRenamedName] = useState<string>('');

  if (!isOpen) return null;

  // 1. PIN Submit
  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!currentPin) {
      setFeedback({ type: 'error', message: 'Masukkan PIN lama Anda.' });
      return;
    }

    if (newPin.trim().length < 4 || newPin.trim().length > 32) {
      setFeedback({ type: 'error', message: 'PIN baru harus terdiri dari 4–32 karakter.' });
      return;
    }

    if (newPin !== confirmPin) {
      setFeedback({ type: 'error', message: 'Konfirmasi PIN baru tidak cocok.' });
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const res = mockDatabaseService.updateUserPin(currentUser.id, currentPin, newPin);
      setLoading(false);
      if (res.success) {
        setFeedback({ type: 'success', message: res.message });
        const updated = { ...currentUser, pin_code: newPin };
        if (onUserUpdated) onUserUpdated(updated);
        setCurrentPin('');
        setNewPin('');
        setConfirmPin('');
      } else {
        setFeedback({ type: 'error', message: res.message });
      }
    }, 400);
  };

  // 2. Owner Switch Account
  const handleSwitchAccount = (targetUser: User) => {
    mockDatabaseService.setCurrentUser(targetUser);
    if (onUserUpdated) {
      onUserUpdated(targetUser);
    }
    setFeedback({
      type: 'success',
      message: `Berhasil beralih akun ke: ${targetUser.name} (${targetUser.role.toUpperCase()})`,
    });
    setTimeout(() => {
      onClose();
    }, 800);
  };

  // 2b. Owner Rename Any User
  const handleOwnerSaveName = (userId: string) => {
    if (!renamedName.trim()) {
      setFeedback({ type: 'error', message: 'Nama tidak boleh kosong.' });
      return;
    }
    const updated = mockDatabaseService.updateUser(userId, { name: renamedName.trim() });
    if (updated) {
      setAllUsers(mockDatabaseService.getUsers());
      if (currentUser.id === userId && onUserUpdated) {
        onUserUpdated(updated);
      }
      setFeedback({
        type: 'success',
        message: `Nama akun berhasil diperbarui menjadi: "${updated.name}"`,
      });
      setRenamingUserId(null);
      setRenamedName('');
    }
  };

  // 3. Admin Add or Update User
  const handleSaveUserByAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!formName.trim() || !formEmail.trim() || !formPin.trim()) {
      setFeedback({ type: 'error', message: 'Nama, Email, dan PIN wajib diisi.' });
      return;
    }

    if (editingUserId) {
      // Edit User
      const updatedUser = mockDatabaseService.updateUser(editingUserId, {
        name: formName,
        email: formEmail,
        role: formRole,
        pin_code: formPin,
        daily_wage: Number(formWage) || 0,
      });
      if (updatedUser && editingUserId === currentUser.id) {
        onUserUpdated?.(updatedUser);
      }
      setFeedback({ type: 'success', message: `Data ${formName} berhasil diperbarui.` });
    } else {
      // Add User
      mockDatabaseService.addUser({
        name: formName,
        email: formEmail,
        role: formRole,
        pin_code: formPin,
        daily_wage: Number(formWage) || 0,
        late_penalty_hourly: 20000,
        is_active: true,
      });
      setFeedback({ type: 'success', message: `Pengguna baru ${formName} berhasil ditambahkan!` });
    }

    setAllUsers(mockDatabaseService.getUsers());
    setIsAddingUser(false);
    setEditingUserId(null);
    setFormName('');
    setFormEmail('');
    setFormPin('123456');
  };

  const handleStartEditUser = (u: User) => {
    setEditingUserId(u.id);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormRole(u.role);
    setFormPin(u.pin_code);
    setFormWage(u.daily_wage || 100000);
    setIsAddingUser(true);
  };

  const handleDeleteUserByAdmin = (u: User) => {
    if (!window.confirm(`Yakin ingin menghapus akun ${u.name}?`)) return;
    const res = mockDatabaseService.deleteUser(u.id);
    if (res.success) {
      setAllUsers(mockDatabaseService.getUsers());
      setFeedback({ type: 'success', message: res.message });
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden text-slate-800 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-lime-400 text-lime-950 font-bold flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Pusat Kontrol Akun &amp; Pengaturan
              </h3>
              <p className="text-xs text-slate-500">
                Pengguna Aktif: <strong className="text-slate-800">{currentUser.name}</strong> ({currentUser.role.toUpperCase()})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-5 pt-3 border-b border-slate-100 flex gap-2 shrink-0 text-xs font-semibold">
          {/* Owner Tab: Switch Account Bebas */}
          {currentUser.role === 'owner' && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('switch');
                setFeedback(null);
              }}
              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'switch'
                  ? 'border-lime-500 text-slate-900 font-bold'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-lime-600" />
              <span>Ganti Akun (Owner Switch)</span>
            </button>
          )}

          {/* Owner & Admin Tab: Privilege Role & User Management (Full CRUD) */}
          {(currentUser.role === 'owner' || currentUser.role === 'admin') && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin-users');
                setFeedback(null);
              }}
              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'admin-users'
                  ? 'border-lime-500 text-slate-900 font-bold'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-lime-600" />
              <span>Kelola Akun &amp; PIN (CRUD)</span>
            </button>
          )}

          {/* Tab Ganti PIN */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('pin');
              setFeedback(null);
            }}
            className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pin'
                ? 'border-lime-500 text-slate-900 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-500" />
            <span>Ganti PIN Keamanan</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {feedback && (
            <div
              className={`p-3 rounded-2xl text-xs flex items-center gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* ========================================================
              TAB 1: OWNER SWITCH ACCOUNT & GANTI NAMA SEMUA USER
             ======================================================== */}
          {activeTab === 'switch' && currentUser.role === 'owner' && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-lime-50 border border-lime-200 text-xs text-lime-950">
                <span className="font-bold block mb-0.5">Wewenang Penuh Pemilik (Owner):</span>
                Pemilik dapat <strong>mengganti nama pengguna untuk semua akun</strong> secara langsung, serta beralih akun secara instan tanpa perlu memasukkan kata sandi.
              </div>

              <div className="space-y-2">
                {allUsers.map((u) => {
                  const isCurrent = u.id === currentUser.id;
                  const isEditingThis = renamingUserId === u.id;

                  return (
                    <div
                      key={u.id}
                      className={`p-3 rounded-2xl border transition-all ${
                        isCurrent
                          ? 'bg-slate-100 border-slate-300'
                          : 'bg-slate-50 hover:bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 mr-3">
                          {isEditingThis ? (
                            <div className="flex items-center gap-1.5 mt-1">
                              <input
                                type="text"
                                value={renamedName}
                                onChange={(e) => setRenamedName(e.target.value)}
                                placeholder="Ketik nama baru..."
                                className="px-2.5 py-1 text-xs rounded-xl bg-white border border-lime-500 font-bold text-slate-900 focus:outline-none flex-1"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleOwnerSaveName(u.id)}
                                className="px-2.5 py-1 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 text-xs font-bold cursor-pointer"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingUserId(null)}
                                className="px-2 py-1 text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900">{u.name}</span>
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-white border border-slate-200 text-slate-700">
                                {u.role}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingUserId(u.id);
                                  setRenamedName(u.name);
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
                                title="Ganti Nama Pengguna"
                              >
                                <Edit className="w-3 h-3 text-lime-700" />
                              </button>
                            </div>
                          )}

                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {u.email}
                          </div>
                        </div>

                        {!isEditingThis && (
                          <div>
                            {isCurrent ? (
                              <span className="px-2.5 py-1 rounded-xl bg-lime-400 text-lime-950 text-[10px] font-bold">
                                Sedang Aktif
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSwitchAccount(u)}
                                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5 text-lime-400" />
                                <span>Masuk</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 2: OWNER & ADMIN FULL CRUD (TAMBAH, HAPUS, UBAH USER, PIN & ROLE)
             ======================================================== */}
          {activeTab === 'admin-users' && (currentUser.role === 'owner' || currentUser.role === 'admin') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Daftar Pengguna, PIN &amp; Hak Akses Role
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Tambah akun baru, ubah PIN / nama / role, atau hapus akun yang sudah tidak aktif.
                  </p>
                </div>
                {!isAddingUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingUser(true);
                      setEditingUserId(null);
                      setFormName('');
                      setFormEmail('');
                      setFormRole('admin');
                      setFormPin('123456');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Tambah Akun</span>
                  </button>
                )}
              </div>

              {/* Form Tambah/Ubah User */}
              {isAddingUser && (
                <form onSubmit={handleSaveUserByAdmin} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                  <div className="font-bold text-slate-900 flex items-center justify-between border-b border-slate-200 pb-2">
                    <span>{editingUserId ? 'Ubah Data Akun' : 'Tambah Akun Karyawan Baru'}</span>
                    <button
                      type="button"
                      onClick={() => setIsAddingUser(false)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Nama Karyawan:</label>
                      <input
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Nama lengkap..."
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Email Akun:</label>
                      <input
                        type="email"
                        required
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="nama@simak.local"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Hak Akses Role:</label>
                      <select
                        value={formRole}
                        onChange={(e) => setFormRole(e.target.value as UserRole)}
                        className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 font-semibold focus:outline-none"
                      >
                        <option value="admin">Admin Gudang / Distribusi</option>
                        <option value="accountant">Akuntan</option>
                        <option value="owner">Pemilik (Owner)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">PIN Akses:</label>
                      <input
                        type="text"
                        maxLength={32}
                        required
                        value={formPin}
                        onChange={(e) => setFormPin(e.target.value.trim())}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-mono text-center font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Upah Harian (Rp):</label>
                      <RupiahInput
                        value={formWage}
                        onChange={setFormWage}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 font-mono text-right"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingUser(false)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold"
                    >
                      Simpan Akun
                    </button>
                  </div>
                </form>
              )}

              {/* List Akun */}
              <div className="space-y-2">
                {allUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900 flex items-center gap-2">
                        <span>{u.name}</span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-lime-100 text-lime-900 border border-lime-300">
                          {u.role}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {u.email} &bull; PIN: {u.pin_code} &bull; Upah: Rp {(u.daily_wage || 0).toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartEditUser(u)}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                        title="Ubah Data / Role"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      {u.role !== 'owner' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUserByAdmin(u)}
                          className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          title="Hapus Pengguna"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 3: GANTI PIN KEAMANAN PRIBADI
             ======================================================== */}
          {activeTab === 'pin' && (
            <form onSubmit={handlePinSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PIN Saat Ini (Lama):
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPin ? 'text' : 'password'}
                    maxLength={32}
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value.trim())}
                    placeholder="PIN Lama"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono tracking-widest text-slate-900 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPin(!showCurrentPin)}
                    className="absolute right-3 top-2 text-slate-400"
                  >
                    {showCurrentPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PIN Baru (4–32 Karakter):
                </label>
                <div className="relative">
                  <input
                    type={showNewPin ? 'text' : 'password'}
                    maxLength={32}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.trim())}
                    placeholder="PIN Baru"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono tracking-widest text-slate-900 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPin(!showNewPin)}
                    className="absolute right-3 top-2 text-slate-400"
                  >
                    {showNewPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konfirmasi PIN Baru:
                </label>
                <input
                  type="password"
                  maxLength={32}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.trim())}
                  placeholder="Ulangi PIN Baru"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono tracking-widest text-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                >
                  {loading ? 'Menyimpan...' : 'Simpan PIN'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
