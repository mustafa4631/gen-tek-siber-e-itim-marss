import { CurriculumUnit } from '../types';

export const CURRICULUM_UNITS: CurriculumUnit[] = [
  {
    id: 'unit-1',
    code: 'SG-01',
    title: 'Dijital Ayak İzi ve Kişisel Veri Hijyeni',
    level: 'Temel',
    durationMinutes: 40,
    summary:
      'Sosyal medyada ve internette bırakılan izlerin yönetimi, KVKK bilinci ve hesap gizliliği ayarları.',
    topics: [
      'Aktif ve pasif dijital ayak izi',
      'Sosyal medya gizlilik denetimi',
      'Açık kaynak istihbaratı (OSINT) farkındalığı',
    ],
    accentColor: '#C4161C',
  },
  {
    id: 'unit-2',
    code: 'SG-02',
    title: 'Parola Güvenliği ve İki Aşamalı Doğrulama',
    level: 'Temel',
    durationMinutes: 35,
    summary:
      'Kaba kuvvet saldırılarına karşı güçlü parola oluşturma, parola yöneticileri ve 2FA/MFA kullanımı.',
    topics: [
      'Entropi ve parola gücü analizi',
      'Parola yöneticisi (Password Manager) pratiği',
      'TOTP ve donanım anahtarı ile 2FA',
    ],
    accentColor: '#0f766e',
  },
  {
    id: 'unit-3',
    code: 'SG-03',
    title: 'Oltalama (Phishing) ve Sosyal Mühendislik',
    level: 'Orta',
    durationMinutes: 45,
    summary:
      'Sahte bağlantılar, e-posta/SMS tuzakları ve psikolojik manipülasyon tekniklerini ayırt etme.',
    topics: [
      'Alan adı (Domain) ve URL sahteciliği analizi',
      'Aciliyet ve korku odaklı sosyal mühendislik',
      'Gerçek vaka örnekleriyle oltalama tespiti',
    ],
    accentColor: '#b45309',
  },
  {
    id: 'unit-4',
    code: 'SG-04',
    title: 'Ağ Güvenliği, Wi-Fi ve Güvenli İletişim',
    level: 'Orta',
    durationMinutes: 45,
    summary:
      'Ortak kablosuz ağlardaki riskler, şifreli iletişim protokolleri (HTTPS/TLS) ve temel ağ koruması.',
    topics: [
      'Halka açık Wi-Fi ve Ortadaki Adam (MITM) riski',
      'HTTPS, sertifika doğrulama ve VPN mantığı',
      'Ev ve okul ağlarında güvenli yapılandırma',
    ],
    accentColor: '#1d4ed8',
  },
  {
    id: 'unit-5',
    code: 'SG-05',
    title: 'Zararlı Yazılımlar ve Siber Olay Müdahalesi',
    level: 'İleri',
    durationMinutes: 50,
    summary:
      'Fidye yazılımları, truva atları, şüpheli dosya analizi ve bir siber olay anında ilk müdahale adımları.',
    topics: [
      'Malware türleri (Ransomware, Trojan, Keylogger)',
      'Şüpheli dosya ve izin kontrolü',
      'Olay anında izolasyon ve yedekleme stratejisi',
    ],
    accentColor: '#7c3aed',
  },
  {
    id: 'unit-6',
    code: 'SG-06',
    title: 'Bilişim Hukuku, Etik ve Güvenli İnternet',
    level: 'Temel',
    durationMinutes: 40,
    summary:
      'GençTek Bilişim Hukuku seminer serisi çizgisinde dijital haklar, siber zorbalıkla mücadele ve etik.',
    topics: [
      'Siber zorbalık ve dijital haklar',
      'Etik hackerlık ve sorumlu bildirim kültürü',
      'Güvenli internet ve yasal sorumluluklar',
    ],
    accentColor: '#414042',
  },
];
