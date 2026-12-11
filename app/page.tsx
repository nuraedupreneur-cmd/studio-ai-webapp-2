'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Sparkles,
  Folder,
  FileText,
  Link as LinkIcon,
  BookOpen,
  ShieldCheck,
  History,
  Settings,
  Users,
  LogOut,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';

export default function WebAppStudio() {
  // State Otentikasi & Profil
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [authMsg, setAuthMsg] = useState('');
  const [loading, setLoading] = useState(true);

  // State Data Aplikasi
  const [settings, setSettings] = useState<any>({
    app_title: 'Studio AI & Materi Pembelajaran',
    app_description: 'Memuat...',
    avatar_url: '',
  });
  const [activeTab, setActiveTab] = useState('studio');
  const [prompts, setPrompts] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  // State Studio Generator Prompt
  const [selectedAI, setSelectedAI] = useState('Semua');
  const [selectedPrompt, setSelectedPrompt] = useState<any>(null);
  const [promptVars, setPromptVars] = useState({
    topik: '',
    target: '',
    gaya: '',
    tambahan: '',
  });
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [copied, setCopied] = useState(false);

  // State Arsip Lokal (Tersimpan otomatis di perangkat pengunjung masing-masing)
  const [localArchive, setLocalArchive] = useState<any[]>([]);

  // State Form Editor
  const [editSettings, setEditSettings] = useState<any>({
    app_title: '',
    app_description: '',
    avatar_url: '',
  });
  const [newPrompt, setNewPrompt] = useState({
    ai_platform: 'ChatGPT',
    title: '',
    description: '',
    template_text:
      'Buatkan [topik] untuk [target] dengan gaya bahasa [gaya]. Detail tambahan: [tambahan]',
  });
  const [newRes, setNewRes] = useState({
    category: 'materi',
    folder_name: 'Umum',
    title: '',
    description: '',
    link_url: '',
    file_url: '',
  });
  const [uploading, setUploading] = useState(false);

  // 1. Muat Arsip Lokal dari Perangkat Pengunjung
  useEffect(() => {
    const saved = localStorage.getItem('studio_ai_prompt_archive');
    if (saved) setLocalArchive(JSON.parse(saved));
  }, []);

  // 2. Cek Sesi Login & Pengaturan Awal
  useEffect(() => {
    fetchSettings();
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchSettings = async () => {
    const { data } = await supabase
      .from('app_settings')
      .select('*')
      .eq('id', 1)
      .single();
    if (data) {
      setSettings(data);
      setEditSettings(data);
    }
  };

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    setProfile(data);
    if (data && (data.is_approved || data.role === 'editor')) {
      fetchAppData(data.role === 'editor');
    }
    setLoading(false);
  };

  const fetchAppData = async (isEditor: boolean) => {
    const { data: pData } = await supabase
      .from('prompt_templates')
      .select('*')
      .order('created_at', { ascending: false });
    if (pData) {
      setPrompts(pData);
      if (pData.length > 0 && !selectedPrompt) setSelectedPrompt(pData[0]);
    }
    const { data: rData } = await supabase
      .from('resources')
      .select('*')
      .order('created_at', { ascending: false });
    if (rData) setResources(rData);

    if (isEditor) {
      const { data: uData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (uData) setAllUsers(uData);
    }
  };

  // Fungsi Login / Daftar
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg('');
    if (isRegister) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setAuthMsg('Gagal daftar: ' + error.message);
      else
        setAuthMsg(
          'Pendaftaran berhasil! Akun email Anda sedang menunggu persetujuan Editor.'
        );
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setAuthMsg('Login gagal: ' + error.message);
    }
  };

  // Fungsi Rangkai & Simpan Otomatis ke Arsip Perangkat
  const handleGeneratePrompt = () => {
    if (!selectedPrompt) return;
    const result = selectedPrompt.template_text
      .replace(/\[topik\]/gi, promptVars.topik || '(Topik belum diisi)')
      .replace(/\[target\]/gi, promptVars.target || '(Target umum)')
      .replace(/\[gaya\]/gi, promptVars.gaya || '(Profesional)')
      .replace(/\[tambahan\]/gi, promptVars.tambahan || '-');

    setGeneratedPrompt(result);

    const newEntry = {
      id: Date.now(),
      date: new Date().toLocaleString('id-ID'),
      platform: selectedPrompt.ai_platform,
      title: selectedPrompt.title,
      prompt: result,
    };
    const updatedArchive = [newEntry, ...localArchive];
    setLocalArchive(updatedArchive);
    localStorage.setItem(
      'studio_ai_prompt_archive',
      JSON.stringify(updatedArchive)
    );
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Fungsi Khusus Editor
  const handleUploadFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    targetType: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fileName = `${Date.now()}_${file.name}`;
    const { error } = await supabase.storage
      .from('media')
      .upload(fileName, file);
    if (!error) {
      const { data: urlData } = supabase.storage
        .from('media')
        .getPublicUrl(fileName);
      if (targetType === 'avatar') {
        setEditSettings({ ...editSettings, avatar_url: urlData.publicUrl });
      } else {
        setNewRes({ ...newRes, file_url: urlData.publicUrl });
      }
      alert('File berhasil diunggah!');
    } else {
      alert('Gagal unggah: ' + error.message);
    }
    setUploading(false);
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from('app_settings').update(editSettings).eq('id', 1);
    fetchSettings();
    alert('Tampilan & Profil berhasil diperbarui!');
  };

  const addPromptTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from('prompt_templates').insert([newPrompt]);
    setNewPrompt({
      ai_platform: 'ChatGPT',
      title: '',
      description: '',
      template_text:
        'Buatkan [topik] untuk [target] dengan gaya bahasa [gaya]. Detail tambahan: [tambahan]',
    });
    fetchAppData(true);
    alert('Master Prompt ditambahkan!');
  };

  const addResource = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from('resources').insert([newRes]);
    setNewRes({
      category: 'materi',
      folder_name: 'Umum',
      title: '',
      description: '',
      link_url: '',
      file_url: '',
    });
    fetchAppData(true);
    alert('Materi/Link berhasil ditambahkan!');
  };

  const toggleUserApproval = async (userId: string, currentStatus: boolean) => {
    await supabase
      .from('profiles')
      .update({ is_approved: !currentStatus })
      .eq('id', userId);
    fetchAppData(true);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        Memuat Aplikasi...
      </div>
    );

  // HALAMAN LOGIN / PENDAFTARAN PENGUNJUNG
  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
          <div className="text-center mb-6">
            {settings.avatar_url ? (
              <img
                src={settings.avatar_url}
                alt="Profil"
                className="w-20 h-20 rounded-full mx-auto object-cover border-4 border-indigo-100 mb-3"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-indigo-600 text-white flex items-center justify-center mx-auto mb-3 text-2xl font-bold">
                AI
              </div>
            )}
            <h1 className="text-2xl font-bold text-slate-800">
              {settings.app_title}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {settings.app_description}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Alamat Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="nama@email.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="Minimal 6 karakter"
              />
            </div>
            {authMsg && (
              <div className="p-3 rounded-lg bg-amber-50 text-amber-800 text-sm border border-amber-200">
                {authMsg}
              </div>
            )}
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg transition"
            >
              {isRegister ? 'Daftarkan Akun Pengunjung' : 'Masuk ke Web App'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setAuthMsg('');
              }}
              className="text-sm text-indigo-600 hover:underline font-medium"
            >
              {isRegister
                ? 'Sudah punya akun? Masuk di sini'
                : 'Pengunjung baru? Daftar akun email di sini'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // HALAMAN TUNGGU PERSETUJUAN EDITOR
  if (profile && !profile.is_approved && profile.role !== 'editor') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center border">
          <ShieldCheck className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800">
            Menunggu Persetujuan Editor
          </h2>
          <p className="text-slate-600 text-sm mt-2 leading-relaxed">
            Email <strong>{profile.email}</strong> telah terdaftar. Demi
            keamanan akses materi & studio AI, Editor harus menyetujui akun Anda
            terlebih dahulu sebelum dapat masuk.
          </p>
          <button
            onClick={() => supabase.auth.signOut()}
            className="mt-6 px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-sm font-medium"
          >
            Keluar / Ganti Akun
          </button>
        </div>
      </div>
    );
  }

  // Kelompokkan Resource berdasarkan Folder
  const filteredResources = resources.filter((r) => r.category === activeTab);
  const folders = Array.from(
    new Set(filteredResources.map((r) => r.folder_name || 'Umum'))
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* HEADER PROFIL & BRANDING */}
      <header className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {settings.avatar_url ? (
              <img
                src={settings.avatar_url}
                alt="Profil"
                className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-lg">
                AI
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg text-slate-900">
                  {settings.app_title}
                </h1>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    profile?.role === 'editor'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {profile?.role === 'editor'
                    ? 'Editor'
                    : 'Pengunjung Terdaftar'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {settings.app_description}
              </p>
            </div>
          </div>

          <button
            onClick={() => supabase.auth.signOut()}
            className="flex items-center gap-1.5 text-sm text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200"
          >
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>

        {/* MENU NAVIGASI UTAMA */}
        <nav className="max-w-6xl mx-auto px-4 flex gap-2 overflow-x-auto pb-3 pt-1">
          {[
            { id: 'studio', label: 'Studio Master Prompt', icon: Sparkles },
            { id: 'materi', label: 'Materi Kelas', icon: Folder },
            { id: 'template', label: 'Bonus Template', icon: FileText },
            { id: 'games', label: 'Games Edukasi', icon: LinkIcon },
            { id: 'sibi', label: 'Buku Resmi (SIBI)', icon: BookOpen },
            { id: 'dokumen', label: 'Dokumen Resmi', icon: ShieldCheck },
            {
              id: 'arsip',
              label: `Arsip Prompt Saya (${localArchive.length})`,
              icon: History,
            },
            ...(profile?.role === 'editor'
              ? [
                  {
                    id: 'editor',
                    label: 'Panel Kendali Editor',
                    icon: Settings,
                  },
                ]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* KONTEN UTAMA */}
      <main className="max-w-6xl mx-auto p-4 md:p-6">
        {/* 1. TAB STUDIO GENERATOR MASTER PROMPT */}
        {activeTab === 'studio' && (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-xl border shadow-sm space-y-4">
              <h2 className="font-bold text-slate-800 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" /> Pilih Platform
                & Master Prompt
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {['Semua', 'ChatGPT', 'Gemini', 'Claude', 'Dola', 'Flow'].map(
                  (ai) => (
                    <button
                      key={ai}
                      onClick={() => setSelectedAI(ai)}
                      className={`text-xs px-2.5 py-1 rounded-md font-medium ${
                        selectedAI === ai
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {ai}
                    </button>
                  )
                )}
              </div>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {prompts
                  .filter(
                    (p) =>
                      selectedAI === 'Semua' ||
                      p.ai_platform.toLowerCase() === selectedAI.toLowerCase()
                  )
                  .map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPrompt(p)}
                      className={`p-3 rounded-lg border cursor-pointer transition ${
                        selectedPrompt?.id === p.id
                          ? 'border-indigo-600 bg-indigo-50'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded">
                        {p.ai_platform}
                      </span>
                      <h3 className="font-semibold text-sm mt-1">{p.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {p.description}
                      </p>
                    </div>
                  ))}
                {prompts.length === 0 && (
                  <p className="text-xs text-slate-400">
                    Belum ada template prompt dari Editor.
                  </p>
                )}
              </div>
            </div>

            <div className="md:col-span-2 bg-white p-6 rounded-xl border shadow-sm space-y-4">
              {selectedPrompt ? (
                <>
                  <div>
                    <span className="text-xs font-bold text-indigo-600 uppercase">
                      {selectedPrompt.ai_platform}
                    </span>
                    <h2 className="text-xl font-bold">
                      {selectedPrompt.title}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {selectedPrompt.description}
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Topik / Materi Utama
                      </label>
                      <input
                        type="text"
                        value={promptVars.topik}
                        onChange={(e) =>
                          setPromptVars({
                            ...promptVars,
                            topik: e.target.value,
                          })
                        }
                        className="w-full p-2 border rounded-lg text-sm"
                        placeholder="Contoh: Modul Ajar IPAS Kelas 4"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Target Audiens / Siswa
                      </label>
                      <input
                        type="text"
                        value={promptVars.target}
                        onChange={(e) =>
                          setPromptVars({
                            ...promptVars,
                            target: e.target.value,
                          })
                        }
                        className="w-full p-2 border rounded-lg text-sm"
                        placeholder="Contoh: Siswa SD Fase B"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Gaya Bahasa / Output
                      </label>
                      <input
                        type="text"
                        value={promptVars.gaya}
                        onChange={(e) =>
                          setPromptVars({ ...promptVars, gaya: e.target.value })
                        }
                        className="w-full p-2 border rounded-lg text-sm"
                        placeholder="Contoh: Interaktif, tabel, mudah dipahami"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Instruksi Tambahan
                      </label>
                      <input
                        type="text"
                        value={promptVars.tambahan}
                        onChange={(e) =>
                          setPromptVars({
                            ...promptVars,
                            tambahan: e.target.value,
                          })
                        }
                        className="w-full p-2 border rounded-lg text-sm"
                        placeholder="Contoh: Sertakan 5 soal kuis"
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleGeneratePrompt}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" /> Rangkai Master Prompt &
                    Simpan ke Arsip
                  </button>

                  {generatedPrompt && (
                    <div className="mt-4 p-4 bg-slate-900 text-slate-100 rounded-xl relative">
                      <button
                        onClick={() => copyToClipboard(generatedPrompt)}
                        className="absolute top-3 right-3 bg-white/10 hover:bg-white/20 px-3 py-1 rounded text-xs flex items-center gap-1"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />{' '}
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Salin Prompt
                          </>
                        )}
                      </button>
                      <p className="text-xs text-emerald-400 mb-2">
                        ✓ Otomatis tersimpan ke Arsip Perangkat Anda
                      </p>
                      <pre className="whitespace-pre-wrap text-sm font-sans leading-relaxed">
                        {generatedPrompt}
                      </pre>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  Pilih salah satu Master Prompt di samping untuk mulai
                  merangkai.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. TAB MATERI, TEMPLATE, GAMES, SIBI, & DOKUMEN RESMI */}
        {['materi', 'template', 'games', 'sibi', 'dokumen'].includes(
          activeTab
        ) && (
          <div className="space-y-6">
            {activeTab === 'sibi' && (
              <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-blue-900">
                    Terintegrasi dengan Sistem Informasi Perbukuan Indonesia
                    (SIBI)
                  </h3>
                  <p className="text-xs text-blue-700">
                    Akses langsung katalog buku teks pelajaran resmi
                    Kemendikbudristek di bawah atau buka portal pusat.
                  </p>
                </div>
                <a
                  href="https://kemdikbud.go.id"
                  target="_blank"
                  rel="noreferrer"
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  Buka Portal SIBI Pusat{' '}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {activeTab === 'dokumen' && (
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-emerald-900">
                    Terintegrasi dengan Portal Dokumen & Regulasi Resmi
                  </h3>
                  <p className="text-xs text-emerald-700">
                    Kumpulan dokumen kurikulum, regulasi pendidikan, dan tautan
                    langsung ke portal JDIH resmi.
                  </p>
                </div>
                <a
                  href="https://kemdikbud.go.id"
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  Buka Website Dokumen Resmi{' '}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {folders.length === 0 ? (
              <div className="bg-white p-10 rounded-xl border text-center text-slate-400">
                Belum ada item yang ditambahkan Editor pada kategori ini.
              </div>
            ) : (
              folders.map((folder) => (
                <div
                  key={folder}
                  className="bg-white p-5 rounded-xl border shadow-sm"
                >
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-4 pb-2 border-b">
                    <Folder className="w-5 h-5 text-amber-500" /> Folder:{' '}
                    {folder}
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredResources
                      .filter((r) => (r.folder_name || 'Umum') === folder)
                      .map((item) => (
                        <div
                          key={item.id}
                          className="p-4 rounded-lg border bg-slate-50 flex flex-col justify-between"
                        >
                          <div>
                            <h4 className="font-bold text-sm text-slate-900">
                              {item.title}
                            </h4>
                            <p className="text-xs text-slate-600 mt-1">
                              {item.description}
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t flex gap-2">
                            {item.link_url && (
                              <a
                                href={item.link_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded flex items-center gap-1"
                              >
                                Buka Tautan <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {item.file_url && (
                              <a
                                href={item.file_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs bg-emerald-600 text-white px-3 py-1.5 rounded flex items-center gap-1"
                              >
                                Unduh File <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 3. TAB ARSIP PROMPT OTOMATIS DI PERANGKAT PENGUNJUNG */}
        {activeTab === 'arsip' && (
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-lg">
                  Arsip Prompt Pribadi (Tersimpan di Perangkat Anda)
                </h2>
                <p className="text-xs text-slate-500">
                  Riwayat ini tersimpan otomatis di browser perangkat Anda dan
                  tetap aman meskipun Editor memperbarui sistem.
                </p>
              </div>
              {localArchive.length > 0 && (
                <button
                  onClick={() => {
                    localStorage.removeItem('studio_ai_prompt_archive');
                    setLocalArchive([]);
                  }}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Bersihkan Riwayat Perangkat
                </button>
              )}
            </div>
            <div className="space-y-3">
              {localArchive.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">
                  Belum ada riwayat prompt di perangkat ini.
                </p>
              ) : (
                localArchive.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-lg border bg-slate-50"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-indigo-600">
                        {item.platform} — {item.title}
                      </span>
                      <span className="text-xs text-slate-400">
                        {item.date}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">
                      {item.prompt}
                    </p>
                    <button
                      onClick={() => copyToClipboard(item.prompt)}
                      className="mt-2 text-xs text-indigo-600 font-semibold flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Salin Ulang
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 4. PANEL KENDALI PENUH EDITOR */}
        {activeTab === 'editor' && profile?.role === 'editor' && (
          <div className="space-y-8">
            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <h2 className="font-bold text-lg flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-indigo-600" /> Kelola & Setujui
                Pendaftaran Pengunjung
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="p-3">Email Terdaftar</th>
                      <th className="p-3">Peran</th>
                      <th className="p-3">Status Akses</th>
                      <th className="p-3">Tindakan Editor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map((u) => (
                      <tr key={u.id} className="border-b">
                        <td className="p-3 font-medium">{u.email}</td>
                        <td className="p-3 uppercase text-xs font-bold">
                          {u.role}
                        </td>
                        <td className="p-3">
                          {u.role === 'editor' || u.is_approved ? (
                            <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs font-semibold">
                              Disetujui
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded text-xs font-semibold">
                              Menunggu Persetujuan
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          {u.role !== 'editor' && (
                            <button
                              onClick={() =>
                                toggleUserApproval(u.id, u.is_approved)
                              }
                              className={`px-3 py-1 rounded text-xs font-semibold text-white ${
                                u.is_approved ? 'bg-rose-500' : 'bg-emerald-600'
                              }`}
                            >
                              {u.is_approved ? 'Cabut Akses' : 'Setujui Akses'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <form
              onSubmit={saveSettings}
              className="bg-white p-6 rounded-xl border shadow-sm space-y-4"
            >
              <h2 className="font-bold text-lg">
                Pengaturan Tampilan & Foto Profil Web App
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Judul Web App
                  </label>
                  <input
                    type="text"
                    value={editSettings.app_title}
                    onChange={(e) =>
                      setEditSettings({
                        ...editSettings,
                        app_title: e.target.value,
                      })
                    }
                    className="w-full p-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Unggah Foto Profil Baru
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadFile(e, 'avatar')}
                    className="w-full text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Keterangan / Deskripsi Web App
                </label>
                <textarea
                  value={editSettings.app_description}
                  onChange={(e) =>
                    setEditSettings({
                      ...editSettings,
                      app_description: e.target.value,
                    })
                  }
                  className="w-full p-2 border rounded-lg text-sm"
                  rows={2}
                />
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Simpan Perubahan Tampilan
              </button>
            </form>

            <form
              onSubmit={addPromptTemplate}
              className="bg-white p-6 rounded-xl border shadow-sm space-y-4"
            >
              <h2 className="font-bold text-lg">
                Tambah Master Prompt ke Studio AI
              </h2>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Platform AI
                  </label>
                  <select
                    value={newPrompt.ai_platform}
                    onChange={(e) =>
                      setNewPrompt({
                        ...newPrompt,
                        ai_platform: e.target.value,
                      })
                    }
                    className="w-full p-2 border rounded-lg text-sm"
                  >
                    <option>ChatGPT</option>
                    <option>Gemini</option>
                    <option>Claude</option>
                    <option>Dola</option>
                    <option>Flow</option>
                    <option>Lainnya</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Judul Prompt
                  </label>
                  <input
                    type="text"
                    required
                    value={newPrompt.title}
                    onChange={(e) =>
                      setNewPrompt({ ...newPrompt, title: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg text-sm"
                    placeholder="Contoh: Pembuat RPP / Modul Ajar Otomatis"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Keterangan / Deskripsi Prompt
                </label>
                <input
                  type="text"
                  value={newPrompt.description}
                  onChange={(e) =>
                    setNewPrompt({ ...newPrompt, description: e.target.value })
                  }
                  className="w-full p-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Struktur Master Prompt (Gunakan variabel: [topik], [target],
                  [gaya], [tambahan])
                </label>
                <textarea
                  required
                  value={newPrompt.template_text}
                  onChange={(e) =>
                    setNewPrompt({
                      ...newPrompt,
                      template_text: e.target.value,
                    })
                  }
                  className="w-full p-2 border rounded-lg text-sm font-mono"
                  rows={3}
                />
              </div>
              <button
                type="submit"
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Publikasikan Master Prompt
              </button>
            </form>

            <form
              onSubmit={addResource}
              className="bg-white p-6 rounded-xl border shadow-sm space-y-4"
            >
              <h2 className="font-bold text-lg">
                Tambah Materi, Folder, Bonus, Games, Buku SIBI, atau Dokumen
                Resmi
              </h2>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Kategori
                  </label>
                  <select
                    value={newRes.category}
                    onChange={(e) =>
                      setNewRes({ ...newRes, category: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg text-sm"
                  >
                    <option value="materi">Materi Kelas</option>
                    <option value="template">Bonus Template</option>
                    <option value="games">Games Edukasi</option>
                    <option value="sibi">Buku Resmi (SIBI)</option>
                    <option value="dokumen">Dokumen Resmi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nama Folder Pengelompokan
                  </label>
                  <input
                    type="text"
                    required
                    value={newRes.folder_name}
                    onChange={(e) =>
                      setNewRes({ ...newRes, folder_name: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg text-sm"
                    placeholder="Contoh: Semester 1 / Kelas 4"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Judul Item
                  </label>
                  <input
                    type="text"
                    required
                    value={newRes.title}
                    onChange={(e) =>
                      setNewRes({ ...newRes, title: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Keterangan / Deskripsi Item
                </label>
                <input
                  type="text"
                  value={newRes.description}
                  onChange={(e) =>
                    setNewRes({ ...newRes, description: e.target.value })
                  }
                  className="w-full p-2 border rounded-lg text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Tautan / Link (URL SIBI, Google Drive, Wordwall, dll)
                  </label>
                  <input
                    type="url"
                    value={newRes.link_url}
                    onChange={(e) =>
                      setNewRes({ ...newRes, link_url: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg text-sm"
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Atau Unggah File Langsung (PDF, DOCX, ZIP, dll)
                  </label>
                  <input
                    type="file"
                    onChange={(e) => handleUploadFile(e, 'file')}
                    className="w-full text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Tambahkan ke Web App
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
