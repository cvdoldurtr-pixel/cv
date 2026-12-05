# -*- coding: utf-8 -*-
"""Paket bilgisinin TEK KAYNAĞI: paketler.json.

build.py bunu çağırır ve şunları üretir:
  - netlify/functions/_plans.mjs  (sunucu fiyat, süre ve hakları buradan okur)
  - sözleşme ve kullanım şartlarındaki paket listeleri (legal.py kullanır)
  - SEO sayfalarındaki fiyat kutusu (public/*.html içindeki <div class="g-pricing">)
Uygulama (src/) paketler.json'u doğrudan içe aktarır.
"""
import html as _h, json, os, re, glob

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(ROOT, 'paketler.json'), encoding='utf-8'))
P = DATA['paketler']
FREE = DATA['ucretsiz']
ORDER = ['week', 'pro', 'proplus']
_e = lambda s: _h.escape(str(s), quote=True)


def template_count():
    t = open(os.path.join(ROOT, 'src/utils/templates.ts'), encoding='utf-8').read()
    m = re.search(r'export const TEMPLATES[^=]*=\s*\[(.*?)\n\];', t, re.S)
    return len(re.findall(r"\bid:\s*'", m.group(1))) if m else 25


def _validate():
    for k in ORDER:
        p = P[k]
        for f in ('fiyat', 'gun', 'uyarlama', 'yazim', 'iceAktarma', 'profil'):
            assert isinstance(p[f], int) and p[f] > 0, f'paketler.json: {k}.{f} pozitif tam sayı olmalı'
    assert DATA['ayniAndaCihaz'] >= 1 and DATA['gundeGeriYukleme'] >= 1
    assert isinstance(DATA.get('okunamayanYanitIadesi'), int) and 0 <= DATA['okunamayanYanitIadesi'] <= 50, \
        'paketler.json: okunamayanYanitIadesi 0-50 arası tam sayı olmalı'


def period(k):
    return f"{P[k]['gun']} gün"


def card_items(k, n_tpl):
    """Fiyat kartındaki maddeler (uygulama ve SEO sayfası aynı sırayı kullanır)."""
    p = P[k]
    items = [
        f"{p['uyarlama']} ilana özel CV uyarlaması",
        f"{p['yazim']} AI yazım (özet, madde, ön yazı)",
        f"{p['iceAktarma']} CV içe aktarma",
        f"{n_tpl} şablonda filigransız PDF",
        f"{p['profil']} CV profili",
    ]
    if p.get('ticari'):
        items.insert(0, 'Başkaları için CV hazırlama izni')
    return items


def contract_items(n_tpl):
    """Mesafeli satış ve kullanım şartları için paket satırları (HTML <li>)."""
    out = []
    for k in ORDER:
        p = P[k]
        extra = ' Başkaları için CV hazırlayıp teslim etme izni dahildir.' if p.get('ticari') else ''
        out.append(
            f"<li><strong>{_e(p['ad'])} — {p['gun']} gün:</strong> {p['fiyat']} TL (KDV dâhil). "
            f"{n_tpl} şablonun tamamında filigransız PDF; paket süresi boyunca toplam "
            f"<strong>{p['uyarlama']} ilana özel CV uyarlaması</strong>, {p['yazim']} AI yazım ve "
            f"{p['iceAktarma']} CV içe aktarma hakkı; {p['profil']} CV profili.{extra}</li>")
    return '\n      '.join(out)


def free_items(n_tpl):
    return [
        'ATS Sade ile filigransız PDF (sınırsız)',
        f'{n_tpl} şablonda önizleme, CV kalite skoru',
        f"Günde {FREE['uyumAnalizi']} AI ilan uyum analizi",
        f"Günde {FREE['yazim']} AI yazım, {FREE['iceAktarma']} CV içe aktarma",
    ]


def pricing_box(n_tpl, heading="Profesyonel CV'niz için Doğru Plan"):
    """SEO sayfalarındaki statik fiyat kutusu."""
    def li(items): return ''.join(f'\n        <li>{_e(x)}</li>' for x in items)
    cards = [f'''    <div class="g-plan">
      <div class="g-plan-name">Ücretsiz</div>
      <div class="g-plan-price">₺0</div>
      <div class="g-plan-period">süresiz · kayıt yok</div>
      <ul class="g-plan-feats">{li(free_items(n_tpl))}
      </ul>
      <a href="/?start=1" class="g-plan-btn g-plan-btn-free">Ücretsiz Başla</a>
    </div>''']
    for k in ORDER:
        p = P[k]
        best = k == 'pro'
        btn = 'g-plan-btn-prem' if best else 'g-plan-btn-paid'
        badge = '\n      <div class="g-plan-badge">EN POPÜLER</div>' if best else ''
        cards.append(f'''    <div class="g-plan{' g-plan-best' if best else ''}">{badge}
      <div class="g-plan-name">{_e(p['ad'])}</div>
      <div class="g-plan-price">₺{p['fiyat']}</div>
      <div class="g-plan-period">{p['gun']} gün · tek seferlik · KDV dâhil</div>
      <ul class="g-plan-feats">{li(card_items(k, n_tpl))}
      </ul>
      <a href="/?start=1" class="g-plan-btn {btn}">{_e(p['ad'])} — ₺{p['fiyat']}</a>
    </div>''')
    return (f'''<div class="g-pricing">
  <h2>{_e(heading)}</h2>
  <div class="g-plans" style="grid-template-columns:repeat(4,1fr)">
''' + '\n'.join(cards) + '''
  </div>
  <p class="g-plan-note">Abonelik yok, otomatik yenileme yok. Haklar paket süresi boyunca geçerlidir, her gün sıfırlanmaz.</p>
</div>
''')


def write_server_module():
    """Sunucu (Netlify Functions) için üretilen modül. Elle düzenlemeyin."""
    srv = {
        'termsVersion': DATA['sozlesmeSurumu'],
        'maxDevices': DATA['ayniAndaCihaz'],
        'restoresPerDay': DATA['gundeGeriYukleme'],
        'billableRefunds': DATA['okunamayanYanitIadesi'],
        'free': {'write': FREE['yazim'], 'import': FREE['iceAktarma'], 'analysis': FREE['uyumAnalizi']},
        'freeCaps': {'write': DATA['ucretsizGunlukTavan']['yazim'],
                     'import': DATA['ucretsizGunlukTavan']['iceAktarma'],
                     'analysis': DATA['ucretsizGunlukTavan']['uyumAnalizi']},
        'plans': {k: {'name': P[k]['ad'], 'amountTL': P[k]['fiyat'], 'days': P[k]['gun'],
                      'quota': {'tailor': P[k]['uyarlama'], 'write': P[k]['yazim'], 'import': P[k]['iceAktarma']},
                      'profiles': P[k]['profil'], 'commercial': bool(P[k].get('ticari'))} for k in ORDER},
    }
    body = ('// ÜRETİLMİŞ DOSYA — elle düzenlemeyin. Kaynak: paketler.json, üreten: plans.py (python3 build.py)\n'
            '// Adlandırılmış dışa aktarım: yardımcı modül, Netlify tarafından işlev (default export) sanılmasın\n'
            'export const PLAN_DATA = ' + json.dumps(srv, ensure_ascii=False, indent=2) + ';\n')
    path = os.path.join(ROOT, 'netlify/functions/_plans.mjs')
    old = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
    if old != body:
        open(path, 'w', encoding='utf-8').write(body)
    return path


def update_pricing_boxes():
    """public/*.html içindeki eski fiyat kutularını paketler.json'a göre yeniden yazar."""
    n_tpl = template_count()
    changed = 0
    for f in sorted(glob.glob(os.path.join(ROOT, 'public/*.html'))):
        s = open(f, encoding='utf-8').read()
        if 'class="g-pricing"' not in s:
            continue
        def rep(m):
            hm = re.search(r'<h2>(.*?)</h2>', m.group(0), re.S)
            heading = _h.unescape(hm.group(1)) if hm else "Profesyonel CV'niz için Doğru Plan"
            return pricing_box(n_tpl, heading)
        new = re.sub(r'<div class="g-pricing">.*?\n</div>\n', rep, s, count=1, flags=re.S)
        if new != s:
            open(f, 'w', encoding='utf-8').write(new)
            changed += 1
    return changed


def run():
    _validate()
    write_server_module()
    n = update_pricing_boxes()
    print('paketler: sunucu modülü yazıldı | fiyat kutusu güncellenen sayfa:', n)


if __name__ == '__main__':
    run()
