import React, { useEffect, useMemo, useState } from 'react';
import { X, Calendar, Users, School, ShieldCheck, Search, BookOpen } from 'lucide-react';
import { CURRICULUM_UNITS } from '../data/curriculum-units';
import { HighSchool, TrainingSession } from '../types';

interface AddTrainingModalProps {
  isOpen: boolean;
  schools: HighSchool[];
  preselectedSchool: HighSchool | null;
  preselectedUnit?: string | null;
  editingTraining: TrainingSession | null;
  onClose: () => void;
  onSave: (training: Omit<TrainingSession, 'id'>, existingId?: string) => void;
}

export const AddTrainingModal: React.FC<AddTrainingModalProps> = ({
  isOpen,
  schools,
  preselectedSchool,
  preselectedUnit,
  editingTraining,
  onClose,
  onSave,
}) => {
  const [schoolSearch, setSchoolSearch] = useState('');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [studentCount, setStudentCount] = useState('');
  const [trainerName, setTrainerName] = useState('');
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingTraining) {
      setSelectedSchoolId(editingTraining.schoolId);
      setSchoolSearch(editingTraining.schoolName);
      setDate(editingTraining.date);
      setStudentCount(String(editingTraining.studentCount));
      setTrainerName(editingTraining.trainerName ?? '');
      setSelectedUnits(editingTraining.units ?? []);
      setNotes(editingTraining.notes ?? '');
    } else if (preselectedSchool) {
      setSelectedSchoolId(preselectedSchool.id);
      setSchoolSearch(preselectedSchool.schoolName);
      setDate(new Date().toISOString().slice(0, 10));
      setStudentCount('');
      setTrainerName('');
      setSelectedUnits(preselectedUnit ? [preselectedUnit] : []);
      setNotes('');
    } else {
      setSelectedSchoolId('');
      setSchoolSearch('');
      setDate(new Date().toISOString().slice(0, 10));
      setStudentCount('');
      setTrainerName('');
      setSelectedUnits(preselectedUnit ? [preselectedUnit] : []);
      setNotes('');
    }
  }, [preselectedSchool, preselectedUnit, editingTraining, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filteredSchools = useMemo(() => {
    const q = schoolSearch.trim().toLowerCase();
    if (!q) return schools.slice(0, 40);
    return schools
      .filter(
        (s) =>
          s.schoolName.toLowerCase().includes(q) ||
          s.district.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [schools, schoolSearch]);

  const activeSchool = useMemo(
    () => schools.find((s) => s.id === selectedSchoolId) ?? null,
    [schools, selectedSchoolId]
  );

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool) return;
    const parsedCount = parseInt(studentCount, 10);
    if (isNaN(parsedCount) || parsedCount <= 0) return;

    onSave(
      {
        schoolId: activeSchool.id,
        schoolName: activeSchool.schoolName,
        district: activeSchool.district,
        date,
        studentCount: parsedCount,
        trainerName: trainerName.trim() || undefined,
        units: selectedUnits.length > 0 ? selectedUnits : undefined,
        notes: notes.trim() || undefined,
        lat: activeSchool.lat,
        lng: activeSchool.lng,
      },
      editingTraining?.id
    );

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C4161C]/10 text-[#C4161C]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#18181b]">
                {editingTraining
                  ? 'Eğitim Kaydını Düzenle'
                  : 'Siber Güvenlik Eğitimi Kaydet'}
              </h2>
              <p className="text-xs text-slate-500">
                Kahramanmaraş lise listesinden okulu seçip gerçek katılımı girin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <School className="h-3.5 w-3.5 text-[#C4161C]" />
              Lise Seçimi *
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                disabled={Boolean(editingTraining)}
                value={schoolSearch}
                onChange={(e) => {
                  setSchoolSearch(e.target.value);
                  setSelectedSchoolId('');
                }}
                placeholder="Lise adı veya ilçe yazın..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pr-3.5 pl-9 text-sm text-slate-900 outline-none transition focus:border-[#C4161C] focus:ring-2 focus:ring-[#C4161C]/15 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>

            {activeSchool ? (
              <div className="mt-2 flex items-center justify-between rounded-xl border border-[#C4161C]/30 bg-red-50/50 px-3.5 py-2 text-xs">
                <div>
                  <span className="font-bold text-[#18181b]">
                    {activeSchool.schoolName}
                  </span>
                  <span className="ml-2 rounded-md bg-[#C4161C] px-2 py-0.5 text-[10px] font-bold text-white">
                    {activeSchool.district}
                  </span>
                </div>
                {!editingTraining && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSchoolId('');
                      setSchoolSearch('');
                    }}
                    className="text-xs font-semibold text-[#C4161C] hover:underline"
                  >
                    Değiştir
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/60 divide-y divide-slate-100">
                {filteredSchools.length === 0 ? (
                  <div className="p-3 text-center text-xs text-slate-400">
                    Eşleşen lise bulunamadı.
                  </div>
                ) : (
                  filteredSchools.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedSchoolId(s.id);
                        setSchoolSearch(s.schoolName);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs transition hover:bg-white"
                    >
                      <span className="font-medium text-slate-800">
                        {s.schoolName}
                      </span>
                      <span className="shrink-0 rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {s.district}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-[#C4161C]" />
                Eğitim Tarihi *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#C4161C] focus:ring-2 focus:ring-[#C4161C]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Users className="h-3.5 w-3.5 text-[#C4161C]" />
                Katılan Öğrenci Sayısı *
              </label>
              <input
                type="number"
                min={1}
                required
                placeholder="Örn: 65"
                value={studentCount}
                onChange={(e) => setStudentCount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#C4161C] focus:ring-2 focus:ring-[#C4161C]/15"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Akran Eğitmen / Ekip (İsteğe bağlı)
            </label>
            <input
              type="text"
              value={trainerName}
              onChange={(e) => setTrainerName(e.target.value)}
              placeholder="Eğitimi veren akran öğrenciler veya danışman"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#C4161C] focus:ring-2 focus:ring-[#C4161C]/15"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <BookOpen className="h-3.5 w-3.5 text-[#C4161C]" />
              Anlatılan Eğitim Üniteleri
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CURRICULUM_UNITS.map((u) => {
                const active = selectedUnits.includes(u.title);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() =>
                      setSelectedUnits((prev) =>
                        active
                          ? prev.filter((t) => t !== u.title)
                          : [...prev, u.title]
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#C4161C] bg-[#C4161C] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {u.code} · {u.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Eğitim Notu (İsteğe bağlı)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anlatılan konular veya oturum notları..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#C4161C] focus:ring-2 focus:ring-[#C4161C]/15"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={!activeSchool}
              className="rounded-xl bg-[#C4161C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a61217] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {editingTraining ? 'Değişiklikleri Kaydet' : '3D Haritaya Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
