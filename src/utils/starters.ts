/**
 * Meslek başlangıçları: Türkiye iş piyasasına göre örnek içerik.
 * TEK KAYNAK: src/data/ornek-cvler.json. Aynı veriden build.py meslek sayfalarındaki
 * "örnek CV" kutusunu üretir; sayfada görülen örnek ile düzenleyicide açılan örnek birebir aynıdır.
 * Rakamlar bilerek [X] bırakıldı; kullanıcı kendi gerçek değerini yazmadan PDF alırken uyarılır.
 * SEO rehber sayfaları /?role=<id> ile doğrudan ilgili başlangıcı açar (role_cta.py).
 */
import { CVData, defaultCVData, emptyExperience, emptyEducation, emptySkill, emptyLanguage, emptyCertificate, emptyProject } from '../types/cv';
import DATA from '../data/ornek-cvler.json';

interface ExpSpec { company: string; position: string; start: string; end?: string; desc?: string; bullets: string[] }
interface Spec {
  title: string;
  summary: string;
  exps: ExpSpec[];
  edu: { school: string; department: string; degree: string; start: string; end: string; gpa?: string };
  skills: string[];
  softSkills?: string[];
  english?: string;
  certs?: string[][];
  license?: string[];
  project?: { name: string; description: string; technologies?: string };
  personalExtra?: Partial<CVData['personal']>;
}
interface StarterRow { id: string; label: string; desc: string; icon: string; cv: Spec }

export type StarterId = string;

function build(s: Spec): CVData {
  return {
    ...defaultCVData,
    personal: {
      ...defaultCVData.personal,
      title: s.title,
      summary: s.summary,
      drivingLicense: s.license || [],
      ...(s.personalExtra || {}),
    },
    experiences: s.exps.map((e) => ({
      ...emptyExperience(),
      company: e.company,
      position: e.position,
      startDate: e.start,
      endDate: e.end || '',
      current: !e.end,
      description: e.desc || '',
      achievements: e.bullets,
    })),
    educations: [
      { ...emptyEducation(), school: s.edu.school, department: s.edu.department, degree: s.edu.degree, startDate: s.edu.start, endDate: s.edu.end, gpa: s.edu.gpa || '' },
    ],
    skills: [
      ...s.skills.map((name) => ({ ...emptySkill(), name, level: 4 })),
      ...(s.softSkills || []).map((name) => ({ ...emptySkill(), name, level: 4, category: 'soft' as const })),
    ],
    languages: [
      { ...emptyLanguage(), name: 'Türkçe', level: 'Ana Dili' },
      ...(s.english ? [{ ...emptyLanguage(), name: 'İngilizce', level: s.english }] : []),
    ],
    certificates: (s.certs || []).map(([name, issuer, date]) => ({ ...emptyCertificate(), name, issuer, date })),
    projects: s.project ? [{ ...emptyProject(), name: s.project.name, description: s.project.description, technologies: s.project.technologies || '' }] : [],
  };
}

export const starters: { id: StarterId; label: string; desc: string; icon: string; apply: () => CVData }[] =
  (DATA as unknown as StarterRow[]).map((r) => ({ id: r.id, label: r.label, desc: r.desc, icon: r.icon, apply: () => build(r.cv) }));
