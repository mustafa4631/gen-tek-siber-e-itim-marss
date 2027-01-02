import React, { useEffect, useState } from 'react';
import { X, BookOpen, Clock, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import { CURRICULUM_UNITS } from '../data/curriculum-units';
import { CurriculumUnit } from '../types';

interface CurriculumCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUseUnitInTraining: (unitTitle: string) => void;
}

export const CurriculumCatalogModal: React.FC<CurriculumCatalogModalProps> = ({
  isOpen,
  onClose,
  onUseUnitInTraining,
}) => {
  const [levelFilter, setLevelFilter] = useState<'Tümü' | CurriculumUnit['level']>('Tümü');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered =
    levelFilter === 'Tümü'
      ? CURRICULUM_UNITS
      : CURRICULUM_UNITS.filter((u) => u.level === levelFilter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-red-50/40 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C4161C] text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-[#18181b]">
                  Siber Güvenlik Akran Eğitimi Ünite Kataloğu
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#C4161C]/10 px-2 py-0.5 text-[10px] font-bold text-[#C4161C]">
                  <Sparkles className="h-3 w-3" />
                  {CURRICULUM_UNITS.length} Modül
                </span>
              </div>
              <p className="text-xs text-slate-500">
                MEB Siber Güvenlik &amp; GençTek Bilişim Hukuku çizgisinde liselerde anlatılan akran eğitim üniteleri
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

        {/* Level Filter Bar */}
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-6 py-3">
          <span className="text-xs font-semibold text-slate-500">Seviye:</span>
          {(['Tümü', 'Temel', 'Orta', 'İleri'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                levelFilter === lvl
                  ? 'bg-[#414042] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        {/* Units Grid */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-6 md:grid-cols-2">
          {filtered.map((unit) => (
            <div
              key={unit.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#C4161C]/40 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-lg px-2 py-0.5 text-[11px] font-extrabold text-white"
                      style={{ backgroundColor: unit.accentColor }}
                    >
                      {unit.code}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {unit.level} Seviye
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {unit.durationMinutes} dk
                  </span>
                </div>

                <h3 className="mt-2.5 text-sm font-extrabold text-[#18181b] leading-snug">
                  {unit.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  {unit.summary}
                </p>

                <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                  {unit.topics.map((topic) => (
                    <li
                      key={topic}
                      className="flex items-start gap-1.5 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C4161C]" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onUseUnitInTraining(unit.title);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#18181b] transition group-hover:bg-[#C4161C] group-hover:text-white"
                >
                  Bu Üniteyle Eğitim Kaydet
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
