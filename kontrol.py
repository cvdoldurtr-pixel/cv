# -*- coding: utf-8 -*-
# Canlıya çıkmadan önce: python3 kontrol.py  (hata varsa çıkış kodu 1)
import re, glob, sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
bad = []
for f in glob.glob('public/*.html'):
    t = open(f, encoding='utf-8', errors='replace').read()
    if 'WEB3FORMS_ACCESS_KEY' in t: bad.append(f'{f}: Web3Forms erişim anahtarı eksik (legal.py > WEB3FORMS_KEY)')
    if 'DOLDURULACAK' in t: bad.append(f'{f}: satıcı bilgisi (DOLDURULACAK) eksik')
    if f.startswith('public/') and ('Esnaf' in t or 'esnaf' in t): bad.append(f'{f}: eski paket adı "Esnaf" kalmış')
    for p in ['50.000+', '4.8★', 'Kredi kartı gerekmez', 'İptal istediğinizde', 'ozgecmispro', 'ATS garantili', 'KVKK uyumlu']:
        if p in t: bad.append(f'{f}: yanıltıcı/eski ifade "{p}"')
    u = t.replace('&#x27;', "'").replace('’', "'")
    for m in re.finditer(r"(Denizli|Kayseri|Kocaeli|Mersin|Eskişehir|Trabzon)'(nın|da|ta)\b", u):
        if not (m.group(1) == 'Trabzon' and m.group(2) == 'da'):
            bad.append(f'{f}: Türkçe ek hatası "{m.group(0)}"')
for f in ['public/robots.txt', 'public/sitemap.xml']:
    if 'cvdoldur.com.tr' not in open(f, encoding='utf-8').read(): bad.append(f'{f}: cvdoldur.com.tr yok')


# --- v9 ek denetimler ---
import glob as _g
_h=_g.glob('public/*.html')
_noako=[f for f in _h if 'akodijital.com' not in open(f,encoding='utf-8').read() and not f.endswith(('og.html',))]
_extra=bad
if _noako: _extra.append(f'AKO Dijital imzası olmayan sayfa: {len(_noako)} (örn. {_noako[0]})')
_il=open('public/iletisim.html',encoding='utf-8').read()
for _k in ['Kömür Sk.','6410172700','0542','Hüseyin']:
    if _k not in _il: _extra.append(f'public/iletisim.html: satıcı bilgisi eksik ({_k})')
for _f in _h+['src/components/Landing.tsx']:
    if "KVKK'ya uygun" in open(_f,encoding='utf-8').read(): _extra.append(f'{_f}: kanıtlanamayan "KVKK\'ya uygun" ifadesi')

# --- v9.4: paket metinleri tek kaynaktan (paketler.json) gelmeli; eski ifadeler kalmasın ---
for _f in _h + glob.glob('src/**/*.ts*', recursive=True):
    _t = open(_f, encoding='utf-8').read()
    for _p in ['günlük 24 AI', 'günlük 60 AI', 'günlük 200 AI', 'günde 8 ilan', 'günde 20 ilan', 'günde 66 ilan', 'Günlük AI hakkınız doldu', '3 günlük AI hakkı', 'Pro+']:
        if _p in _t: bad.append(f'{_f}: eski paket ifadesi "{_p}"')
import json as _json
_pk = _json.load(open('paketler.json', encoding='utf-8'))
_srv = open('netlify/functions/_plans.mjs', encoding='utf-8').read()
for _k, _v in _pk['paketler'].items():
    if f'"amountTL": {_v["fiyat"]}' not in _srv or f'"tailor": {_v["uyarlama"]}' not in _srv:
        bad.append(f'netlify/functions/_plans.mjs paketler.json ile uyuşmuyor ({_k}); python3 build.py çalıştırın')
_ms = open('public/mesafeli-satis-sozlesmesi.html', encoding='utf-8').read()
for _k, _v in _pk['paketler'].items():
    if f'{_v["uyarlama"]} ilana özel CV uyarlaması' not in _ms: bad.append(f'mesafeli satış sözleşmesi {_k} haklarını içermiyor')
if 'KDV dâhil' not in _ms: bad.append('mesafeli satış sözleşmesinde "KDV dâhil" yok')

# --- v9.6: meslek örnek CV blokları ve dilekçe aracı ---
_ocv = _json.load(open('src/data/ornek-cvler.json', encoding='utf-8'))
_ids = {x['id'] for x in (_ocv if isinstance(_ocv, list) else _ocv.get('ornekler', _ocv.get('items', [])))}
for _f in _h:
    for _r in set(re.findall(r'/\?role=([a-z0-9-]+)', open(_f, encoding='utf-8').read())) - _ids:
        bad.append(f'{_f}: örnek CV bulunamadı (role={_r})')
for _s in ['istifa-dilekcesi', 'ihbar-dilekcesi', 'kidem-tazminati-dilekcesi']:
    _p = f'public/{_s}.html'
    if not os.path.exists(_p): bad.append(f'{_p} yok'); continue
    _t = open(_p, encoding='utf-8').read()
    for _k in ['data-dlk', '/dilekce/dilekce-core.js', '/dilekce/dilekce-ui.js', '"FAQPage"', 'hukuki danışmanlık değildir']:
        if _k not in _t: bad.append(f'{_p}: eksik ({_k})')
for _k in ['public/dilekce/jspdf.umd.min.js', 'public/dilekce/fonts/CVDoldurDilekceSerif-Regular.ttf', 'public/dilekce/fonts/CVDoldurDilekceSerif-Bold.ttf', 'public/dilekce/fonts/OFL.txt', 'public/dilekce-ornekleri.html']:
    if not os.path.exists(_k): bad.append(f'{_k} yok')

print('\n'.join(bad) if bad else 'TEMİZ: yayına hazır (Netlify env ve PayTR testini unutmayın)')
sys.exit(1 if bad else 0)
