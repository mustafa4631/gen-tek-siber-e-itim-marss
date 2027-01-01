import React from 'react';
import { ArrowUpRight } from 'lucide-react';

const GENCTEK_FACTS: { label: string; value: string }[] = [
  { label: 'Yürüten', value: 'Millî Eğitim Bakanlığı, YEĞİTEK' },
  { label: 'Merkezi', value: 'ETKİM, ODTÜ Teknokent' },
  {
    label: 'Kimler için',
    value: 'Lise öğrencileri, danışman öğretmenler, mezun mentörler',
  },
  { label: 'İl koordinatörü', value: 'Hilal GÖKDEMİR' },
];

interface Activity {
  title: string;
  text: string;
  image: string;
  alt: string;
}

const ACTIVITIES: Activity[] = [
  {
    title: 'Akran Öğretimi',
    text: 'Öğrenciler bildiklerini birbirlerine öğretir.',
    image: '/genctek-assets/medya_temel-etkinlikler_akran-ogretimi.webp',
    alt: 'Ayakta anlatım yapan bir öğrenci ve onu dinleyen akranları',
  },
  {
    title: 'Genç Gölge',
    text: 'Öğrenciler bir bilişimcinin iş gününe eşlik eder.',
    image: '/genctek-assets/medya_temel-etkinlikler_genc-golge.webp',
    alt: 'Bir iş yerinde çalışanı dinleyen öğrenciler',
  },
  {
    title: 'Hack the Idea',
    text: 'Takımlar bilişimle ilgili karşıt fikirleri tartışır.',
    image: '/genctek-assets/medya_temel-etkinlikler_hack-the-idea.webp',
    alt: 'GençTek sahnesinde masalarda çalışan öğrenci takımları',
  },
];

const CYBER_CAMP: Activity = {
  title: 'Siber Güvenlik Kampı',
  text: 'ETKİM, 17-21 Ağustos 2026',
  image: '/genctek-assets/medya_siber-guvenlik-kampi-2026.webp',
  alt: 'ETKİM’de masa başında bilgisayarlarıyla çalışan kamp öğrencileri',
};

// Kaynak: genctek.eba.gov.tr (etkinlikler, haberler ve 2. GençTek Zirvesi sayfaları)
const CYBER_WORK: {
  date: string;
  title: string;
  text: string;
  link?: { label: string; href: string };
}[] = [
  {
    date: 'Kasım 2026’dan beri',
    title: 'Biraz 0, Biraz 1: Başımıza Ne İş Açabilir?',
    text: 'Bilişim hukuku ve güvenli internet seminerleri. 61 ilden öğrenci temsilcileri çevrim içi eğitim aldı, şimdi öğrendiklerini kendi illerinde akranlarına anlatıyor. Malatya’daki seminere 15 farklı liseden öğrenci katıldı.',
    link: {
      label: 'Seminerlerin listesi',
      href: 'https://genctek.eba.gov.tr/etkinlikler?q=biraz',
    },
  },
  {
    date: 'Kasım 2026',
    title: 'Eskişehir Siber Güvenlik Atölyesi',
    text: 'Mezun bir mentör, öğrencilerle parola, şifreleme ve ağ güvenliği üzerine atölye serisine başladı.',
  },
  {
    date: 'Ağustos 2026',
    title: 'Siber Güvenlik Kampı',
    text: 'Antalya’dan gelen lise öğrencileri ETKİM’de beş gün boyunca ağ ve sistem güvenliği çalıştı.',
  },
  {
    date: 'Mayıs 2026',
    title: 'Uşak’ta farkındalık eğitimi',
    text: '90 lise öğrencisi katıldı. Çalışma grubundaki öğrenciler de eğitimde görev aldı.',
  },
  {
    date: 'Nisan 2026',
    title: '2. GençTek Zirvesi',
    text: 'Zirvede Bayrağı Yakala yarışması yapıldı, öğrenciler siber güvenlik uzmanlarıyla buluştu.',
  },
  {
    date: 'Aralık 2025',
    title: 'Liseler arası Bayrağı Yakala yarışması',
    text: 'Türkiye Siber Güvenlik Kümelenmesi ile düzenlenen çevrim içi yarışmaya 574 başvuru geldi.',
  },
  {
    date: 'Temmuz 2025',
    title: 'Bayrağı Yakala Yaz Eğlencesi',
    text: 'Gönüllü öğrenciler 24 saatlik çevrim içi yarışmayı kendileri düzenledi. 273 başvuru aldılar.',
  },
];

const ActivityFigure: React.FC<{
  activity: Activity;
  className?: string;
  imageClassName: string;
}> = ({ activity, className = '', imageClassName }) => (
  <figure className={className}>
    <img
      src={activity.image}
      alt={activity.alt}
      loading="lazy"
      decoding="async"
      className={`w-full rounded-2xl bg-slate-100 object-cover ${imageClassName}`}
    />
    <figcaption className="mt-2 text-sm leading-snug text-slate-600">
      <span className="block font-bold text-[#18181b]">{activity.title}</span>
      {activity.text}
    </figcaption>
  </figure>
);

export const InfoSection: React.FC = () => {
  const [mainActivity, ...otherActivities] = ACTIVITIES;

  return (
    <div className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* GençTek */}
        <section
          aria-labelledby="genctek-nedir"
          className="grid gap-10 py-12 lg:grid-cols-12 lg:gap-14 lg:py-16"
        >
          <div className="lg:col-span-5">
            <h2
              id="genctek-nedir"
              className="text-2xl font-extrabold tracking-tight text-[#18181b] sm:text-3xl"
            >
              GençTek nedir?
            </h2>
            <div className="mt-4 space-y-3 text-base leading-relaxed text-slate-600">
              <p>
                GençTek, bilişimle ilgilenen öğrencileri ve danışman öğretmenleri
                destekleyen, onları birbirleriyle ve sektörle buluşturan genç
                bilişim ekosistemidir.
              </p>
              <p>
                Temelinde{' '}
                <strong className="font-semibold text-[#C4161C]">
                  Akran Öğrenme Modeli
                </strong>{' '}
                var: Öğrenciler bildiklerini akranlarına anlatır, anlatırken
                kendileri de öğrenir. Bu haritadaki siber güvenlik eğitimlerini
                de GençTek ekibindeki öğrenciler kendi liselerinde düzenler.
              </p>
            </div>

            <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200 text-sm">
              {GENCTEK_FACTS.map((fact) => (
                <div key={fact.label} className="flex gap-4 py-2.5">
                  <dt className="w-28 shrink-0 text-slate-500">{fact.label}</dt>
                  <dd className="font-semibold text-[#18181b]">{fact.value}</dd>
                </div>
              ))}
            </dl>

            <a
              href="https://genctek.eba.gov.tr/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#C4161C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a61217]"
            >
              GençTek&apos;in resmî sitesi
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-2 content-start gap-x-4 gap-y-6 lg:col-span-7">
            <ActivityFigure
              activity={mainActivity}
              className="col-span-2"
              imageClassName="aspect-[16/9] object-[50%_75%] lg:aspect-[2/1]"
            />
            {otherActivities.map((activity) => (
              <ActivityFigure
                key={activity.title}
                activity={activity}
                imageClassName="aspect-[16/10]"
              />
            ))}
          </div>
        </section>

        {/* Siber güvenlik çalışmaları */}
        <section
          aria-labelledby="siber-guvenlik"
          className="grid gap-10 border-t border-slate-200 py-12 lg:grid-cols-12 lg:gap-14 lg:py-16"
        >
          <div className="lg:col-span-7">
            <h2
              id="siber-guvenlik"
              className="text-2xl font-extrabold tracking-tight text-[#18181b] sm:text-3xl"
            >
              GençTek siber güvenlikte neler yapıyor?
            </h2>
            <div className="mt-4 max-w-prose space-y-3 text-base leading-relaxed text-slate-600">
              <p>
                <strong className="font-semibold text-[#C4161C]">
                  Siber Güvenlik Çalışma Grubu
                </strong>
                , bu alana ilgi duyan öğrencileri bir araya getirir. Öğrenciler
                web ve ağ güvenliği, kriptografi ve adli bilişim gibi konuları
                uygulayarak öğrenir.
              </p>
              <p>
                Bayrağı Yakala (CTF) yarışmalarında ise güvenlik sorularını
                çözüp gizlenmiş “bayrakları” bulmaya çalışırlar.
              </p>
            </div>

            <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
              {CYBER_WORK.map((work) => (
                <li
                  key={work.title}
                  className="flex flex-col gap-1 py-4 sm:flex-row sm:gap-4"
                >
                  <p className="shrink-0 text-sm leading-6 sm:w-28 text-slate-500">
                    {work.date}
                  </p>
                  <div>
                    <h3 className="text-base font-bold text-[#18181b]">
                      {work.title}
                    </h3>
                    <p className="mt-0.5 max-w-prose text-sm leading-relaxed text-slate-600">
                      {work.text}
                    </p>
                    {work.link && (
                      <a
                        href={work.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-[#C4161C] underline-offset-4 hover:underline"
                      >
                        {work.link.label}
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <a
              href="https://genctek.eba.gov.tr/temalar/siber-guvenlik"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C4161C] underline-offset-4 hover:underline"
            >
              Çalışma grubunun resmî sayfası
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="space-y-8 lg:col-span-5">
            <ActivityFigure
              activity={CYBER_CAMP}
              imageClassName="aspect-[3/2]"
            />
            <div className="rounded-2xl bg-slate-50 p-6 lg:p-7">
              <h3 className="text-lg font-extrabold text-[#18181b]">
                Kahramanmaraş’ta
              </h3>
              <p className="mt-2 text-base leading-relaxed text-slate-600">
                GençTek ekibindeki öğrenciler, kendi liselerinde akranlarına
                siber güvenlik farkındalık eğitimi verir. Yukarıdaki harita, 11
                ilçedeki 143 liseden hangilerine ulaşıldığını gösterir.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
