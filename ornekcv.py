# -*- coding: utf-8 -*-
"""Meslek sayfalarındaki tam metin örnek CV kutusu ve meslekler arası bağlantılar (v9.6).

TEK KAYNAK: src/data/ornek-cvler.json. Düzenleyicide /?role=<id> ile açılan hazır örnek
ile sayfada gösterilen örnek CV aynı veriden üretilir; biri değişirse diğeri de değişir.

- cv_html(role): sayfaya gömülen örnek CV (kurgusal ad, [X] yerleri sarı işaretli)
- inject(): üreticide olmayan eski meslek sayfalarına örnek CV ve "benzer meslekler" bloğu ekler
- hub(): /ozgecmis-ornekleri sayfasındaki meslek listesini ve meslek sayısını veriden üretir
build.py içinden çağrılır; tekrar tekrar çalıştırmak güvenlidir (işaretli bloklar yenilenir)."""
import os, re, json, html

ROOT = os.path.dirname(os.path.abspath(__file__))
PUB = ROOT + '/public'
SITE = 'https://cvdoldur.com.tr'
# Bu modülün sayfalara eklediği içerik değiştiğinde güncelleyin (Article dateModified + sitemap).
OCV_DATE = '2026-12-17'

DATA = json.load(open(ROOT + '/src/data/ornek-cvler.json', encoding='utf-8'))
BY_ID = {r['id']: r for r in DATA}

from role_cta import ROLE_BY_PAGE  # sayfa -> başlangıç kimliği (tek liste)

# Meslek sayfalarının sektör grupları: menü dışı iç bağlantılar ve /ozgecmis-ornekleri listesi buradan.
SECTORS = [
 ('Muhasebe, Finans ve Ofis', ['on-muhasebe-cv-ornegi', 'muhasebeci-cv-ornegi', 'muhasebe-cv-ornegi', 'insan-kaynaklari-cv-ornegi', 'sekreter-cv-ornegi', 'belediye-is-basvurusu-cv-ornegi']),
 ('Mühendislik ve Teknik', ['makine-muhendisi-cv-ornegi', 'insaat-muhendisi-cv-ornegi', 'muhendis-cv-ornegi', 'elektrik-teknisyeni-cv-ornegi', 'yazilimci-cv-ornegi']),
 ('Satış, Pazarlama ve Müşteri Hizmetleri', ['satis-temsilcisi-cv-ornegi', 'pazarlamaci-cv-ornegi', 'kasiyer-tezgahtar-cv-ornegi', 'cagri-merkezi-cv-ornegi', 'grafik-tasarimci-cv-ornegi']),
 ('Lojistik, Sürücülük ve Güvenlik', ['ozel-sofor-cv-ornegi', 'sofor-kurye-cv-ornegi', 'depo-elemani-cv-ornegi', 'lojistik-uzman-cv-ornegi', 'guvenlik-gorevlisi-cv-ornegi']),
 ('Sağlık, Eğitim ve Turizm', ['hemsire-cv-ornegi', 'ogretmen-cv-ornegi', 'asci-cv-ornegi', 'garson-restoran-cv-ornegi']),
 ('Yeni Başlayanlar ve Kısa CV', ['yeni-mezun-cv-ornegi', 'ogrenci-cv-ornegi', 'kisa-ozgecmis-ornegi']),
]
SECTOR_OF = {s: name for name, ss in SECTORS for s in ss}
# Örnek CV'nin başında görünen kurgusal ad (düzenleyicide ad alanı boş gelir).
NAMES = {
 'yazilim': 'Can Aydın', 'muhasebe': 'Zeynep Aksoy', 'satis': 'Murat Çelik', 'yenimezun': 'Ece Doğan', 'pazarlama': 'Selin Kara',
 'ogretmen': 'Ayşe Polat', 'hemsire': 'Fatma Arslan', 'muhendis': 'Emre Şahin', 'sofor': 'Hasan Yılmaz', 'kasiyer': 'Merve Öztürk',
 'garson': 'Burak Koç', 'grafik': 'Deniz Erdem', 'ik': 'Gizem Kurt', 'lojistik': 'Onur Kaya', 'sekreter': 'Esra Güneş',
 'cagri': 'Büşra Aslan', 'teknisyen': 'Serkan Demir', 'ogrenci': 'Yusuf Tekin', 'onmuhasebe': 'Elif Yıldız', 'ozelsofor': 'Mehmet Uçar',
 'makine': 'Kerem Altun', 'belediye': 'Hatice Bulut', 'kisa': 'Seda Karaca', 'guvenlik': 'İbrahim Avcı', 'depo': 'Ali Özdemir',
 'asci': 'Ramazan Çetin', 'insaat': 'Tolga Işık',
}
NOT_PROFESSION = {'yenimezun', 'ogrenci', 'kisa', 'belediye'}

e = lambda s: html.escape(str(s), quote=True)


def mark(s):
    """[X] gibi yerleri sarı işaretli gösterir (düzenleyicide de [X] olarak gelir)."""
    return re.sub(r'\[([^\]]+)\]', r'<mark class="ocv-x">\1</mark>', e(s))


def profession_count():
    """/ozgecmis-ornekleri başlığındaki 'N Mesleğe Özel' sayısı: meslek sayfalarındaki farklı örnek CV sayısı."""
    ids = {ROLE_BY_PAGE[s] for _, ss in SECTORS for s in ss if s in ROLE_BY_PAGE and os.path.exists(f'{PUB}/{s}.html')}
    return len(ids - NOT_PROFESSION)


def _dates(a, b):
    return e(a) + ' – ' + (e(b) if b else 'Devam ediyor')


def cv_html(role, heading='Örnek CV (Tam Metin)', intro=None, hid='ornek-cv'):
    r = BY_ID[role]; cv = r['cv']; px = cv.get('personalExtra', {})
    out = []
    out.append('<header class="ocv-head"><div class="ocv-name">%s</div><div class="ocv-title">%s</div>'
               '<div class="ocv-contact">İstanbul · 05XX XXX XX XX · ad.soyad@eposta.com</div></header>' % (e(NAMES.get(role, 'Ad Soyad')), mark(cv['title'])))
    out.append('<div class="ocv-sec"><h3>Profesyonel Özet</h3><p>%s</p></div>' % mark(cv['summary']))
    jobs = ''
    for x in cv['exps']:
        co = mark(x['company']) + (' · ' + mark(x['desc']) if x.get('desc') else '')
        jobs += ('<div class="ocv-job"><div class="ocv-row"><b>%s</b><span>%s</span></div><div class="ocv-co">%s</div><ul>%s</ul></div>'
                 % (mark(x['position']), _dates(x['start'], x.get('end')), co, ''.join('<li>%s</li>' % mark(b) for b in x['bullets'])))
    out.append('<div class="ocv-sec"><h3>İş Deneyimi</h3>%s</div>' % jobs)
    ed = cv['edu']
    dep = (' · ' + mark(ed['department'])) if ed.get('department') else ''
    gpa = (' · Not ortalaması: ' + mark(ed['gpa'])) if ed.get('gpa') else ''
    out.append('<div class="ocv-sec"><h3>Eğitim</h3><div class="ocv-row"><b>%s</b><span>%s</span></div><div class="ocv-co">%s%s%s</div></div>'
               % (mark(ed['school']), _dates(ed['start'], ed['end']), e(ed['degree']), dep, gpa))
    sk = ''.join('<li>%s</li>' % mark(s) for s in cv['skills'])
    soft = ''.join('<li>%s</li>' % mark(s) for s in cv.get('softSkills', []))
    out.append('<div class="ocv-sec"><h3>Beceriler</h3><ul class="ocv-tags">%s</ul>%s</div>' % (sk, ('<ul class="ocv-tags ocv-soft">%s</ul>' % soft) if soft else ''))
    if cv.get('certs'):
        li = ''.join('<li><b>%s</b>%s</li>' % (mark(n), ''.join(' · ' + mark(p) for p in (i, d) if p)) for n, i, d in cv['certs'])
        out.append('<div class="ocv-sec"><h3>Sertifikalar ve Belgeler</h3><ul>%s</ul></div>' % li)
    if cv.get('project'):
        p = cv['project']
        out.append('<div class="ocv-sec"><h3>Projeler</h3><p><b>%s:</b> %s</p></div>' % (mark(p['name']), mark(p['description'])))
    langs = ['Türkçe (ana dil)'] + (['İngilizce (%s)' % e(cv['english'])] if cv.get('english') else [])
    extra = []
    if cv.get('license'): extra.append('Ehliyet / belge: ' + ', '.join(e(x) for x in cv['license']))
    for k, lbl in (('militaryStatus', 'Askerlik'), ('availability', 'Başlama'), ('workPreference', 'Çalışma şekli'), ('travel', 'Seyahat')):
        if px.get(k): extra.append('%s: %s' % (lbl, mark(px[k])))
    out.append('<div class="ocv-sec ocv-two"><div><h3>Diller</h3><p>%s</p></div>%s</div>'
               % (', '.join(langs), ('<div><h3>Ek Bilgiler</h3><p>%s</p></div>' % '<br>'.join(extra)) if extra else ''))
    intro = intro or ('Bu örnek, düzenleyicide açılan hazır örneğin birebir aynısıdır. '
                      '<mark class="ocv-x">Sarı</mark> işaretli yerlere kendi gerçek bilginizi yazın; uydurma rakam kullanmayın.')
    return ('<!-- ornek-cv:start -->\n    <section class="ocv" id="%s" aria-labelledby="%s-h">\n'
            '      <h2 id="%s-h">%s</h2>\n      <p>%s</p>\n'
            '      <div class="ocv-paper">%s</div>\n'
            '      <div class="ocv-actions"><a href="/?role=%s" class="g-cta-btn">Bu Örneği Düzenle</a>'
            '<span>Kayıt gerekmez. Örnek kendi CV\'nize dönüşür; ATS Sade şablonuyla filigransız PDF ücretsizdir.</span></div>\n'
            '      <p class="ocv-note">Kişi, kurum ve şirket adları kurgusaldır. İletişim bilgisi yerine kendi bilginizi yazın.</p>\n'
            '    </section>\n    <!-- ornek-cv:end -->\n') % (hid, hid, hid, e(heading), intro, ''.join(out), e(role))


def _label(slug):
    import siteshell
    if slug in siteshell.LBL: return siteshell.LBL[slug]
    return slug


def related_html(slug):
    name = SECTOR_OF.get(slug)
    if not name: return ''
    same = [s for s in dict(SECTORS)[name] if s != slug and os.path.exists(f'{PUB}/{s}.html')]
    cards = ''.join('<a class="ocv-rel-card" href="/%s"><b>%s CV Örneği</b><span>%s</span></a>'
                    % (s, e(_label(s).replace(' CV Örneği', '')), e(BY_ID[ROLE_BY_PAGE[s]]['desc'])) for s in same if s in ROLE_BY_PAGE)
    return ('<!-- ocv-rel:start -->\n    <section class="ocv-rel" aria-labelledby="ocv-rel-h"><h2 id="ocv-rel-h">%s Alanında Diğer CV Örnekleri</h2>'
            '<div class="ocv-rel-grid">%s<a class="ocv-rel-card ocv-rel-all" href="/ozgecmis-ornekleri"><b>Tüm özgeçmiş örnekleri</b><span>Mesleklere göre hazır CV örnekleri</span></a></div>'
            '<p class="ocv-dlk">İş değiştirirken: <a href="/istifa-dilekcesi">istifa dilekçesi</a>, <a href="/ihbar-dilekcesi">ihbar dilekçesi</a> ve '
            '<a href="/kidem-tazminati-dilekcesi">kıdem tazminatı dilekçesi</a> örneklerini doldurup imzaya hazır PDF olarak indirebilirsiniz.</p></section>\n'
            '    <!-- ocv-rel:end -->\n') % (e(name), cards)


def _put(t, start, end, block, anchor_fn):
    """İşaretli blok varsa yeniler, yoksa anchor_fn'in verdiği konuma ekler."""
    if start in t:
        return re.sub(re.escape(start) + r'.*?' + re.escape(end) + r'\n', lambda m: block.lstrip(), t, count=1, flags=re.S)
    i = anchor_fn(t)
    return t if i < 0 else t[:i] + block.lstrip() + '    ' + t[i:]


def _first_h2(t):
    a = t.find('<article class="g-article">')
    return t.find('<h2', a) if a >= 0 else -1


def _bump(t):
    return re.sub(r'("dateModified":\s*")[0-9-]+(")', r'\g<1>%s\2' % OCV_DATE, t, count=1)


def inject(slugs_native=()):
    """Örnek CV ve benzer meslekler bloğunu meslek sayfalarına ekler (yeni üreticili sayfalar hariç)."""
    n = 0
    for _, ss in SECTORS:
        for s in ss:
            f = f'{PUB}/{s}.html'
            if s in slugs_native or s not in ROLE_BY_PAGE or not os.path.exists(f):
                continue
            t = open(f, encoding='utf-8').read(); o = t
            t = _put(t, '<!-- ornek-cv:start -->', '<!-- ornek-cv:end -->', cv_html(ROLE_BY_PAGE[s]), _first_h2)
            t = _put(t, '<!-- ocv-rel:start -->', '<!-- ocv-rel:end -->', related_html(s), lambda x: x.find('</article>'))
            if t != o:
                t = _bump(t); open(f, 'w', encoding='utf-8').write(t); n += 1
    print('ornekcv: örnek CV eklenen/yenilenen sayfa', n)


def hub():
    """/ozgecmis-ornekleri: meslek listesi ve sayı veriden; öne çıkan örnek CV."""
    f = f'{PUB}/ozgecmis-ornekleri.html'
    if not os.path.exists(f): return
    t = open(f, encoding='utf-8').read(); o = t
    N = profession_count()
    t = re.sub(r'\d+ Mesle[gğ]e Özel', f'{N} Mesleğe Özel', t)
    t = re.sub(r've \d+ meslek için', f've {N} meslek için', t)
    groups = ''
    for name, ss in SECTORS:
        cards = ''.join('<a class="ocv-rel-card" href="/%s"><b>%s</b><span>%s</span></a>'
                        % (s, e(_label(s) + ('' if s.startswith('kisa') else ' CV Örneği')), e(BY_ID[ROLE_BY_PAGE[s]]['desc']))
                        for s in ss if s in ROLE_BY_PAGE and os.path.exists(f'{PUB}/{s}.html'))
        groups += '<h3>%s</h3><div class="ocv-rel-grid">%s</div>' % (e(name), cards)
    block = ('<!-- ocv-hub:start -->\n<h2>Mesleğe Özel CV Örnekleri</h2>\n'
             '<p>Her sayfada düzenleyicide tek tıkla açılan tam metin bir örnek CV, o mesleğe özel özet ve deneyim cümleleri, '
             'ilanlarda aranan beceriler ve mülakat soruları var. Mesleğinizi seçin:</p>\n<div class="ocv-hub">%s</div>\n'
             '<p>İngilizce başvuru yapacaksanız <a href="/ingilizce-cv-ornegi">İngilizce CV örneğine</a> bakın.</p>\n<!-- ocv-hub:end -->\n') % groups
    if '<!-- ocv-hub:start -->' in t:
        t = re.sub(r'<!-- ocv-hub:start -->.*?<!-- ocv-hub:end -->\n', lambda m: block, t, count=1, flags=re.S)
    else:
        t = re.sub(r'<h2>Mesleğe Özel CV Örnekleri</h2>.*?</ul>\n', lambda m: block, t, count=1, flags=re.S)
    feat = cv_html('kisa', heading='Örnek Özgeçmiş: Tek Sayfalık Kısa CV',
                   intro='Aşağıda tek sayfaya sığan, sade bir özgeçmiş örneği var. Bölüm sırası ve uzunluk çoğu meslek için aynı mantıkla işler. '
                         '<mark class="ocv-x">Sarı</mark> işaretli yerler sizin gerçek bilginiz içindir.', hid='ornek-ozgecmis')
    if '<!-- ornek-cv:start -->' in t:
        t = re.sub(r'<!-- ornek-cv:start -->.*?<!-- ornek-cv:end -->\n', lambda m: feat.lstrip(), t, count=1, flags=re.S)
    else:
        t = t.replace('<!-- ocv-hub:start -->', feat.lstrip() + '<!-- ocv-hub:start -->', 1)
    if t != o:
        t = _bump(t); open(f, 'w', encoding='utf-8').write(t)
    print('ornekcv: özgeçmiş örnekleri sayfası, meslek sayısı', N)


CSS = '''
/* === Örnek CV kutusu (ornekcv.py) === */
.ocv{margin:8px 0 40px}
.ocv-paper{background:#fff;border:1px solid var(--slate-200);border-radius:6px;box-shadow:0 18px 44px -18px rgba(15,23,42,.28);padding:36px 40px;margin:18px 0 0;font:14.5px/1.55 Inter,system-ui,sans-serif;color:#1e293b}
.g-article .ocv-paper p,.g-article .ocv-paper li{font-size:14.5px;line-height:1.55;margin:0}
.ocv-head{border-bottom:2px solid #0f766e;padding-bottom:14px;margin-bottom:16px}
.ocv-name{font:700 26px/1.2 'Playfair Display',Georgia,serif;color:#0f172a}
.ocv-title{font-weight:600;color:#0f766e;margin-top:2px}
.ocv-contact{font-size:13px;color:#64748b;margin-top:6px}
.g-article .ocv-sec h3{font:700 12px/1.3 Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#0f766e;margin:18px 0 8px}
.ocv-job+.ocv-job{margin-top:14px}
.ocv-row{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.ocv-row span{font-size:13px;color:#64748b;white-space:nowrap}
.ocv-co{font-size:13.5px;color:#475569;margin:1px 0 6px}
.g-article .ocv-paper ul{margin:0;padding-left:18px}
.g-article .ocv-paper li{margin:3px 0}
.g-article .ocv-paper ul.ocv-tags{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.g-article .ocv-tags li{margin:0;background:#f1f5f9;border-radius:6px;padding:3px 9px;font-size:13px}
.g-article .ocv-tags.ocv-soft{margin-top:6px}
.g-article .ocv-tags.ocv-soft li{background:#f0fdfa}
.ocv-two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
mark.ocv-x{background:#fef08a;color:#713f12;border-radius:4px;padding:0 4px;font-weight:600}
.ocv-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:18px 0 6px}
.ocv-actions span{font-size:13.5px;color:var(--slate-500);max-width:440px;line-height:1.45}
.g-article .ocv-note{font-size:12.5px;color:var(--slate-500);margin:4px 0 0}
.g-toc{background:var(--slate-50);border:1px solid var(--slate-200);border-radius:14px;padding:16px 20px;margin:0 0 28px}
.g-toc b{display:block;font-size:14px;color:var(--slate-900);margin-bottom:6px}
.g-article .g-toc ol{margin:0;padding-left:20px;columns:2;column-gap:28px}
.g-article .g-toc li{font-size:14px;margin:3px 0;break-inside:avoid}
.g-updated{font-size:13px;color:var(--slate-500);margin:10px 0 0}
.ocv-rel{margin:40px 0 8px}
.ocv-rel-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin:12px 0 0}
.g-article a.ocv-rel-card{display:block;background:#fff;border:1px solid var(--slate-200);border-radius:12px;padding:12px 14px;text-decoration:none;transition:border-color .15s,box-shadow .15s}
.g-article a.ocv-rel-card:hover{border-color:var(--primary);box-shadow:0 8px 20px rgba(15,23,42,.07)}
.ocv-rel-card b{display:block;color:var(--slate-900);font-size:14.5px;line-height:1.35}
.ocv-rel-card span{display:block;color:var(--slate-500);font-size:13px;margin-top:3px}
.g-article a.ocv-rel-all{background:#f0fdfa;border-color:#99f6e4}
.ocv-hub h3{font-size:17px;margin:26px 0 0}
.g-article .ocv-iq dt{font-weight:600;color:var(--slate-900);margin:14px 0 4px}
.g-article .ocv-iq dd{margin:0;color:var(--slate-700)}
.ocv-lv{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:14px 0}
.ocv-lv div{background:#fff;border:1px solid var(--slate-200);border-radius:12px;padding:14px}
.ocv-lv b{display:block;font-size:13px;color:#0f766e;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px}
.g-article .ocv-lv p{margin:0;font-size:14.5px;line-height:1.55}
@media(max-width:760px){.ocv-lv{grid-template-columns:1fr}.g-article .g-toc ol{columns:1}}
@media(max-width:640px){.ocv-paper{padding:22px 18px}.ocv-two{grid-template-columns:1fr}.ocv-name{font-size:22px}}
@media print{.ocv-actions,.ocv-note{display:none}}
'''
