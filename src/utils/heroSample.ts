/**
 * Ana sayfadaki örnek CV ve örnek ilan. Kişi kurgusaldır; kartlardaki skor ve uyum
 * yüzdesi bu örnek üzerinde gerçekten hesaplanır (quality.ts ve atsMatch.ts), uydurma değildir.
 */
import { CVData, defaultCVData } from '../types/cv';

export const HERO_SAMPLE: CVData = {
  ...defaultCVData,
  personal: {
    ...defaultCVData.personal,
    fullName: 'Elif Yıldırım',
    title: 'Muhasebe Uzmanı',
    email: 'elif.yildirim@ornek.com',
    phone: '0532 000 00 00',
    city: 'İzmir',
    summary:
      '6 yıllık deneyime sahip muhasebe uzmanı. Ay sonu kapanışını 5 günden 3 güne indirdim; e-Defter, e-Fatura, KDV ve SGK süreçlerini uçtan uca yürütüyorum. Logo Tiger ve ileri Excel ile raporlamayı otomatikleştirmeyi seviyorum.',
    drivingLicense: ['B'],
    showBirthDate: false,
    showMaritalStatus: false,
  },
  experiences: [
    {
      id: 'h1', company: 'Ege Lojistik A.Ş.', position: 'Kıdemli Muhasebe Uzmanı', startDate: '03.2022', endDate: '', current: true, description: '',
      achievements: [
        'Ay sonu kapanış süresini 5 günden 3 güne indirdim',
        '120+ cari hesabın aylık mutabakatını yönettim',
        'KDV iadesi dosya hazırlığını %40 hızlandırdım',
      ],
    },
    {
      id: 'h2', company: 'Kordon Gıda Ltd.', position: 'Muhasebe Elemanı', startDate: '06.2019', endDate: '02.2022', current: false, description: '',
      achievements: [
        'Aylık 1.500+ faturayı Logo Tiger’da hatasız işledim',
        'Banka mutabakatlarını haftalık rutine bağladım',
      ],
    },
  ],
  educations: [
    { id: 'he', school: 'Dokuz Eylül Üniversitesi', department: 'İşletme', degree: 'Lisans', startDate: '2014', endDate: '2018', gpa: '', description: '' },
  ],
  skills: ['Logo Tiger', 'e-Defter', 'e-Fatura', 'KDV beyannamesi', 'SGK bildirgeleri', 'İleri Excel'].map((name, i) => ({
    id: 'hs' + i, name, level: 4, category: 'technical' as const,
  })),
  languages: [
    { id: 'hl1', name: 'Türkçe', level: 'Ana Dili' },
    { id: 'hl2', name: 'İngilizce', level: 'B2' },
  ],
  certificates: [{ id: 'hc1', name: 'SMMM Staj Başlama Belgesi', issuer: 'TÜRMOB', date: '2019' }],
  template: 'ats',
  color: '#0f766e',
};

export const HERO_JOB_AD =
  'İzmir ofisimiz için Muhasebe Uzmanı arıyoruz. Logo Tiger ve e-Defter deneyimi, KDV ve muhtasar beyannameleri, banka mutabakatları, SGK bildirgeleri ve ileri Excel bilgisi beklenmektedir. Ay sonu kapanış ve raporlama süreçlerinde en az 3 yıl deneyim.';

/** Ana sayfa vitrini: hangi şablonlar, hangi sırayla gösterilir */
export const HERO_TEMPLATES = [
  { id: 'ats', label: 'ATS Sade', free: true, color: '#0f766e' },
  { id: 'lacivert', label: 'Lacivert Bant', free: false, color: '#1e3a8a' },
  { id: 'antrasit', label: 'Antrasit', free: false, color: '#b45309' },
  { id: 'zarif', label: 'Zarif', free: false, color: '#9a3412' },
] as const;
