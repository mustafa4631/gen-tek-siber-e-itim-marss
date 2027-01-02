import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  School,
  Users,
  MapPin,
  Plus,
  Search,
  Calendar,
  Trash2,
  Download,
  Upload,
  CheckCircle2,
  Info,
  Pencil,
  BookOpen,
} from 'lucide-react';
import { Kahramanmaras3DMap } from './components/Kahramanmaras3DMap';
import { AddTrainingModal } from './components/AddTrainingModal';
import { GenctekInfoModal } from './components/GenctekInfoModal';
import { CurriculumCatalogModal } from './components/CurriculumCatalogModal';
import { CURRICULUM_UNITS } from './data/curriculum-units';
import highSchoolsRaw from './data/kahramanmaras-highschools.json';
import { KAHRAMANMARAS_DISTRICTS } from './data/kahramanmaras';
import { HighSchool, TrainingSession } from './types';

const HIGH_SCHOOLS = highSchoolsRaw as HighSchool[];
const STORAGE_KEY = 'genctek_km_etki_haritasi_v2';

function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function App() {
  const [trainings, setTrainings] = useState<TrainingSession[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  // Load shared trainings from built-in /api/trainings endpoint
  useEffect(() => {
    let active = true;
    fetch('/api/trainings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setTrainings(data);
        }
      })
      .catch(() => {
        // Fallback to localStorage when offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trainings));
    } catch {
      // ignore storage errors
    }
  }, [trainings]);

  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [districtFilter, setDistrictFilter] = useState<string>('Tümü');
  const [statusFilter, setStatusFilter] = useState<'all' | 'trained' | 'planned'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [modalPreselect, setModalPreselect] = useState<HighSchool | null>(null);
  const [preselectedUnit, setPreselectedUnit] = useState<string | null>(null);
  const [editingTraining, setEditingTraining] = useState<TrainingSession | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const trainingBySchoolId = useMemo(() => {
    const map = new Map<string, TrainingSession>();
    for (const t of trainings) {
      map.set(t.schoolId, t);
    }
    return map;
  }, [trainings]);

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HIGH_SCHOOLS.filter((s) => {
      if (districtFilter !== 'Tümü' && s.district !== districtFilter) {
        return false;
      }
      const isTrained = trainingBySchoolId.has(s.id);
      if (statusFilter === 'trained' && !isTrained) return false;
      if (statusFilter === 'planned' && isTrained) return false;
      if (
        q &&
        !s.schoolName.toLowerCase().includes(q) &&
        !s.district.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [districtFilter, statusFilter, searchQuery, trainingBySchoolId]);

  const selectedSchool = useMemo(
    () => HIGH_SCHOOLS.find((s) => s.id === selectedSchoolId) ?? null,
    [selectedSchoolId]
  );

  const selectedTraining = selectedSchool
    ? trainingBySchoolId.get(selectedSchool.id) ?? null
    : null;

  const stats = useMemo(() => {
    const reachedSchools = new Set(trainings.map((t) => t.schoolId)).size;
    const totalStudents = trainings.reduce((sum, t) => sum + t.studentCount, 0);
    const activeDistricts = new Set(trainings.map((t) => t.district)).size;
    const coveragePct =
      HIGH_SCHOOLS.length > 0
        ? Math.round((reachedSchools / HIGH_SCHOOLS.length) * 100)
        : 0;
    return {
      reachedSchools,
      totalHighSchools: HIGH_SCHOOLS.length,
      totalStudents,
      activeDistricts,
      totalSessions: trainings.length,
      coveragePct,
    };
  }, [trainings]);

  const handleSaveTraining = async (
    newItem: Omit<TrainingSession, 'id'>,
    existingId?: string
  ) => {
    if (existingId) {
      const updatedItem: TrainingSession = { ...newItem, id: existingId };
      setTrainings((prev) =>
        prev.map((item) => (item.id === existingId ? updatedItem : item))
      );
      try {
        await fetch(`/api/trainings/${encodeURIComponent(existingId)}`, {
          method: 'DELETE',
        });
        await fetch('/api/trainings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedItem),
        });
      } catch {
        // Keep local state if offline
      }
      return;
    }

    const tempId = `km-${Date.now()}`;
    const optimistic: TrainingSession = {
      ...newItem,
      id: tempId,
    };
    setTrainings((prev) => [optimistic, ...prev]);
    setSelectedSchoolId(optimistic.schoolId);

    try {
      const res = await fetch('/api/trainings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(optimistic),
      });
      if (res.ok) {
        const saved: TrainingSession = await res.json();
        setTrainings((prev) =>
          prev.map((item) => (item.id === tempId ? saved : item))
        );
      }
    } catch {
      // Keep local optimistic state if offline
    }
  };

  const handleDeleteTraining = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTrainings((prev) => prev.filter((item) => item.id !== id));
    try {
      await fetch(`/api/trainings/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore if offline
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(trainings, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `genctek-kahramanmaras-etki-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) return;
        for (const item of parsed) {
          if (item.schoolId && item.schoolName && item.studentCount > 0) {
            await handleSaveTraining({
              schoolId: item.schoolId,
              schoolName: item.schoolName,
              district: item.district,
              date: item.date || new Date().toISOString().slice(0, 10),
              studentCount: Number(item.studentCount),
              trainerName: item.trainerName,
              notes: item.notes,
              lat: Number(item.lat),
              lng: Number(item.lng),
            });
          }
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-[#414042] flex flex-col">
      {/* Top Official Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <img
              src="/genctek-assets/logo-yegitek.png"
              alt="MEB YEĞİTEK"
              className="hidden h-7 w-auto object-contain sm:block"
            />
            <div className="hidden h-6 w-px bg-slate-200 sm:block" />
            <img
              src="/genctek-assets/logos/genctek/genctek_logo/genctek_logovemetin_renkli_yatay_png.png"
              alt="GençTek"
              className="h-9 w-auto object-contain"
            />
            <div className="hidden md:block">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#C4161C]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#C4161C]">
                  <ShieldCheck className="h-3 w-3" />
                  Siber Güvenlik Akran Eğitimi
                </span>
                <span className="text-xs font-medium text-slate-400">·</span>
                <span className="text-xs font-semibold text-slate-600">
                  Kahramanmaraş
                </span>
              </div>
              <h1 className="text-sm font-extrabold tracking-tight text-[#18181b]">
                GençTek Etki Haritası
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCatalogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C4161C]/25 bg-red-50/60 px-3 py-2 text-xs font-bold text-[#C4161C] transition hover:bg-red-100/70"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ünite Kataloğu</span>
              <span className="rounded-full bg-[#C4161C] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {CURRICULUM_UNITS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsInfoOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Info className="h-3.5 w-3.5 text-[#C4161C]" />
              <span className="hidden md:inline">GençTek Nedir?</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="JSON dosyasından eğitim verisi içe aktar"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">İçe Aktar</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              title="Eğitim verilerini JSON olarak indir"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Dışa Aktar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingTraining(null);
                setModalPreselect(selectedSchool);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C4161C] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#a61217]"
            >
              <Plus className="h-4 w-4" />
              Yeni Eğitim Ekle
            </button>
          </div>
        </div>
      </header>

      {/* Top Impact KPI Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-red-50/40 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Ulaşılan Lise
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#C4161C]/10 text-[#C4161C]">
                  <School className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-[#18181b] sm:text-3xl">
                  {stats.reachedSchools}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  / {stats.totalHighSchools} lise
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Toplam Katılım
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#414042]/10 text-[#414042]">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-[#C4161C] sm:text-3xl">
                  {stats.totalStudents.toLocaleString('tr-TR')}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  öğrenci
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Aktif İlçe
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <MapPin className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-[#18181b] sm:text-3xl">
                  {stats.activeDistricts}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  / 11 ilçe
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Tamamlanan Eğitim
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-[#18181b] sm:text-3xl">
                  {stats.totalSessions}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  oturum
                </span>
              </div>
            </div>
          </div>

          {/* Province-wide Reach Progress Bar */}
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2">
            <span className="shrink-0 text-[11px] font-bold text-slate-600">
              Kahramanmaraş Lise Erişimi
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#C4161C] transition-all duration-500"
                style={{ width: `${stats.coveragePct}%` }}
              />
            </div>
            <span className="shrink-0 text-[11px] font-extrabold text-[#18181b]">
              %{stats.coveragePct}
            </span>
          </div>
        </div>
      </section>

      {/* Main 3D Map + High Schools Workspace */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4 sm:px-6 lg:grid lg:grid-cols-12">
        {/* 3D Map Column */}
        <div className="flex flex-col gap-3 lg:col-span-8">
          {/* District Quick Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                setDistrictFilter('Tümü');
                setSelectedSchoolId(null);
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                districtFilter === 'Tümü'
                  ? 'bg-[#414042] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Tümü ({HIGH_SCHOOLS.length})
            </button>
            {KAHRAMANMARAS_DISTRICTS.map((d) => {
              const count = HIGH_SCHOOLS.filter((s) => s.district === d.name).length;
              return (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => {
                    setDistrictFilter(d.name);
                    setSelectedSchoolId(null);
                  }}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    districtFilter === d.name
                      ? 'bg-[#C4161C] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {d.name} ({count})
                </button>
              );
            })}
          </div>

          <div className="h-[460px] lg:h-[540px]">
            <Kahramanmaras3DMap
              schools={filteredSchools}
              trainings={trainings}
              selectedSchoolId={selectedSchoolId}
              districtFilter={districtFilter}
              onSelectSchool={setSelectedSchoolId}
              onSelectDistrict={(d) => {
                setDistrictFilter(d);
                setSelectedSchoolId(null);
              }}
            />
          </div>

          {/* Selected School Detail Card */}
          {selectedSchool && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#414042] px-2 py-0.5 text-[11px] font-bold text-white">
                    {selectedSchool.district}
                  </span>
                  {selectedTraining ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#C4161C]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#C4161C]">
                      <CheckCircle2 className="h-3 w-3" />
                      Eğitim Tamamlandı
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                      Henüz Eğitim Girilmedi
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 text-base font-bold text-[#18181b]">
                  {selectedSchool.schoolName}
                </h3>
                {selectedTraining ? (
                  <div className="mt-1.5 space-y-1">
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatShortDate(selectedTraining.date)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#C4161C]">
                        <Users className="h-3.5 w-3.5" />
                        {selectedTraining.studentCount} öğrenci katıldı
                      </span>
                      {selectedTraining.trainerName && (
                        <span>Akran Ekip: {selectedTraining.trainerName}</span>
                      )}
                    </div>
                    {selectedTraining.units && selectedTraining.units.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedTraining.units.map((u) => (
                          <span
                            key={u}
                            className="rounded-md bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-[#C4161C] ring-1 ring-[#C4161C]/20"
                          >
                            {u}
                          </span>
                        ))}
                      </div>
                    )}
                    {selectedTraining.notes && (
                      <p className="text-xs text-slate-500">
                        {selectedTraining.notes}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    Bu lisede siber güvenlik akran eğitimi yapıldığında bilgilerini ekleyebilirsiniz.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedTraining && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTraining(selectedTraining);
                        setModalPreselect(selectedSchool);
                        setIsModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteTraining(selectedTraining.id, e)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-[#C4161C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Kaydı Sil
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingTraining(null);
                    setModalPreselect(selectedSchool);
                    setIsModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C4161C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#a61217]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {selectedTraining ? 'Yeni Oturum Ekle' : 'Bu Okula Eğitim Ekle'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* High Schools Sidebar */}
        <aside className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-4 lg:h-[670px]">
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#18181b]">
                Kahramanmaraş Liseleri
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {filteredSchools.length} lise
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`rounded-lg py-1.5 transition ${
                  statusFilter === 'all'
                    ? 'bg-white text-[#18181b] shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Tümü
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('trained')}
                className={`rounded-lg py-1.5 transition ${
                  statusFilter === 'trained'
                    ? 'bg-white text-[#C4161C] shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Yapılan ({stats.reachedSchools})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('planned')}
                className={`rounded-lg py-1.5 transition ${
                  statusFilter === 'planned'
                    ? 'bg-white text-[#18181b] shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Bekleyen
              </button>
            </div>

            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Lise adı veya ilçe ara..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none transition focus:border-[#C4161C] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {filteredSchools.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-center text-xs text-slate-400">
                <School className="mb-2 h-7 w-7 text-slate-300" />
                Bu filtrede lise bulunamadı.
              </div>
            ) : (
              filteredSchools.map((school) => {
                const training = trainingBySchoolId.get(school.id);
                const isSelected = school.id === selectedSchoolId;
                return (
                  <div
                    key={school.id}
                    onClick={() => setSelectedSchoolId(school.id)}
                    className={`cursor-pointer rounded-xl border p-3 transition ${
                      isSelected
                        ? 'border-[#C4161C] bg-red-50/40 shadow-xs'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {school.district}
                      </span>
                      {training ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C4161C]">
                          <Users className="h-3 w-3" />
                          {training.studentCount} öğrenci
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400">
                          Planlanıyor
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-xs font-bold text-[#18181b] leading-snug">
                      {school.schoolName}
                    </h3>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-3 text-center text-xs text-slate-500">
        GençTek Kahramanmaraş · Akran Öğrenme Modeli &amp; Siber Güvenlik
        Çalışma Grubu · İl Koordinatörü: Hilal GÖKDEMİR
      </footer>

      <AddTrainingModal
        isOpen={isModalOpen}
        schools={HIGH_SCHOOLS}
        preselectedSchool={modalPreselect}
        preselectedUnit={preselectedUnit}
        editingTraining={editingTraining}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTraining(null);
          setPreselectedUnit(null);
        }}
        onSave={handleSaveTraining}
      />

      <GenctekInfoModal
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
      />

      <CurriculumCatalogModal
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
        onUseUnitInTraining={(unitTitle) => {
          setEditingTraining(null);
          setModalPreselect(selectedSchool);
          setPreselectedUnit(unitTitle);
          setIsModalOpen(true);
        }}
      />
    </div>
  );
}

export default App;
