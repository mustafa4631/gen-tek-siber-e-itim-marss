import React, { useEffect } from 'react';
import { X, ShieldCheck, Users, MapPin, Sparkles } from 'lucide-react';

interface GenctekInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GenctekInfoModal: React.FC<GenctekInfoModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src="/genctek-assets/Genc.png"
              alt="GençTek Amblem"
              className="h-9 w-9 object-contain"
            />
            <div>
              <h2 className="text-base font-extrabold text-[#18181b]">
                GençTek Kahramanmaraş · Akran Öğrenme Modeli
              </h2>
              <p className="text-xs text-slate-500">
                MEB YEĞİTEK Genç Bilişim Ekosistemi · Siber Güvenlik Çalışma Grubu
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

        <div className="space-y-5 p-6 text-sm text-slate-600">
          <p className="leading-relaxed">
            <strong className="text-[#18181b]">GençTek</strong>, Millî Eğitim
            Bakanlığı Yenilik ve Eğitim Teknolojileri Genel Müdürlüğü (
            <strong className="text-[#18181b]">YEĞİTEK</strong>) koordinasyonunda,
            ODTÜ Teknokent <strong className="text-[#18181b]">ETKİM</strong>{' '}
            merkezli olarak yürütülen genç bilişim ekosistemidir. Temelinde{' '}
            <span className="font-semibold text-[#C4161C]">
              Akran Öğrenme Modeli
            </span>{' '}
            yer alır: öğrenciler kendi okullarında ve illerinde akranlarına bilgi
            ve deneyim aktararak birlikte üretir ve büyür.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#C4161C]/10 text-[#C4161C]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold text-[#18181b]">
                1. Okulda Akran Eğitimi
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                GençTek ekibindeki öğrenciler kendi liselerinde siber güvenlik
                farkındalık eğitimi düzenler.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#414042]/10 text-[#414042]">
                <MapPin className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold text-[#18181b]">
                2. 3D Haritada İşaretle
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Eğitim tamamlandığında lise seçilir; tarih ve katılan gerçek
                öğrenci sayısı sisteme girilir.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#C4161C]/10 text-[#C4161C]">
                <Users className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-bold text-[#18181b]">
                3. İl Geneli Etkiyi İzle
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Kahramanmaraş&apos;ın 11 ilçesindeki 143 lise arasında ulaşılan
                okul ve öğrenci sayısı anlık takip edilir.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 text-[#C4161C]" />
              <div className="text-xs">
                <span className="font-semibold text-slate-500">
                  Kahramanmaraş İl Koordinatörü:{' '}
                </span>
                <span className="font-bold text-[#18181b]">Hilal GÖKDEMİR</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <img
                src="/genctek-assets/logo-yegitek.png"
                alt="YEĞİTEK"
                className="h-6 w-auto object-contain"
              />
              <img
                src="/genctek-assets/logos/etkim/etkim-logo-renkli-kucuk.png"
                alt="ETKİM"
                className="h-6 w-auto object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
