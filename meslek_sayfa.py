# -*- coding: utf-8 -*-
# v9.6 meslek CV örneği sayfaları. build.py içinden exec edilir (head, tail, ul, esc, faq_html, ALL, PUB, SITE kullanılır).
# İçerik: meslekler.py · Örnek CV: src/data/ornek-cvler.json (ornekcv.py)
import importlib, meslekler, ornekcv
importlib.reload(meslekler); importlib.reload(ornekcv)

def _tr_date(iso):
    ay = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık']
    y, m, d = (int(x) for x in iso.split('-'))
    return f'{d} {ay[m-1]} {y}'

MESLEK_SLUGS = [m['slug'] for m in meslekler.M]
for _m in meslekler.M:
    ALL[_m['slug']] = (_m['short'], ornekcv.BY_ID[_m['role']]['desc'] + ' için örnek CV ve rehber', 'rehber')

def _info(s):
    """Başlık/açıklama: ALL'da yoksa sayfanın kendisinden (ALL'a eklenmez; Landing/orphan listesi etkilenmesin)."""
    if s in ALL: return ALL[s][:2]
    import html as _h
    t = open(f'{PUB}/{s}.html', encoding='utf-8').read()
    ti = _h.unescape(re.search(r'<title>(.*?)</title>', t, re.S).group(1)).replace(' | CVDoldur', '').strip()
    de = _h.unescape(re.search(r'<meta name="description" content="(.*?)"', t, re.S).group(1)).strip()
    return ti.split(':')[0], (de if len(de) <= 80 else de[:79].rstrip() + '…')

def _related(slugs):
    cards = ''.join(f'''
      <a class="g-related-card" href="/{s}">
        <div class="g-rc-title">{esc(_info(s)[0])}</div>
        <div class="g-rc-desc">{esc(_info(s)[1])}</div>
      </a>''' for s in slugs)
    return f'''  <section class="g-related">
    <h2>İlgili Rehberler</h2>
    <div class="g-related-grid">{cards}
    </div>
  </section>
'''

def meslek_page(m):
    slug = m['slug']; n = m['short'].replace(' CV Örneği', '').replace(' Örneği', '')
    is_kisa = slug == 'kisa-ozgecmis-ornegi'
    upd = m.get('updated', meslekler.UPDATED)
    b = head(slug, m['title'], m['mdesc'], m['kw'], m['faq'], m['short'], pub=upd, mod=upd,
             crumbs=[('Özgeçmiş Örnekleri', 'ozgecmis-ornekleri')])
    b += f'''
  <section class="g-hero">
    <p class="g-breadcrumb"><a href="/">Ana Sayfa</a> / <a href="/ozgecmis-ornekleri">Özgeçmiş Örnekleri</a> / {esc(m['short'])}</p>
    <h1>{esc(m['h1'])}</h1>
    <p class="g-lede">{m['lede']}</p>
    <p class="g-updated">Son güncelleme: <time datetime="{upd}">{_tr_date(upd)}</time> · Hazırlayan: CVDoldur</p>
  </section>

  <article class="g-article">
'''
    toc = [('ornek-cv', m.get('cv_heading', 'Tam Örnek CV'))]
    toc += [(f'ek-{i}', h) for i, (h, _) in enumerate(m.get('extra', []), 1)]
    toc += [('olmasi-gerekenler', 'Mutlaka olması gerekenler'), ('ozet', 'Deneyime göre özet örnekleri'),
            ('deneyim', 'Deneyim cümleleri'), ('beceriler', 'Beceriler')]
    if m.get('docs'): toc.append(('belgeler', 'Belgeler ve sertifikalar'))
    toc += [('mulakat', 'Mülakat soruları'), ('hatalar', 'Sık yapılan hatalar'), ('sss', 'Sık sorulan sorular')]
    b += '    <nav class="g-toc" aria-label="İçindekiler"><b>Bu sayfada</b><ol>' + ''.join(f'<li><a href="#{a}">{esc(t)}</a></li>' for a, t in toc) + '</ol></nav>\n'
    for p in m['intro']:
        b += f'    <p>{p}</p>\n'
    b += ornekcv.cv_html(m['role'], heading=m.get('cv_heading', f'Tam Örnek {n} CV\'si') if not is_kisa else m['cv_heading'])
    for i, (h, body) in enumerate(m.get('extra', []), 1):
        b += f'    <h2 id="ek-{i}">{esc(h)}</h2>\n    {body}\n'
    who = 'Kısa Özgeçmişte' if is_kisa else n + " CV'sinde"
    b += f'    <h2 id="olmasi-gerekenler">{esc(who)} Mutlaka Olması Gerekenler</h2>\n'
    b += '    <p>İşe alım uzmanı ve başvuru tarama sistemleri (ATS) ilk okumada şu bilgileri arar. Hepsini kendi gerçek bilginizle doldurun:</p>\n    ' + ul(m['must'], 'g-check-list') + '\n'
    b += f'    <h2 id="ozet">{esc(n)} Özet Yazısı: Deneyime Göre 3 Örnek</h2>\n'
    b += '    <p>Özet, CV\'nin en çok okunan kısmıdır. 2-4 cümlede kim olduğunuzu, ne kadar deneyiminiz olduğunu ve en güçlü yanınızı söyleyin. Size en yakın örneği seçip köşeli parantezleri kendi bilginizle değiştirin:</p>\n'
    b += '    <div class="ocv-lv">' + ''.join(f'<div><b>{esc(t)}</b><p>{ornekcv.mark(x)}</p></div>' for t, x in m['levels']) + '</div>\n'
    b += '    <h2 id="deneyim">Deneyim Maddeleri: Zayıf ve Güçlü Örnekler</h2>\n'
    b += '    <p>Görev listesi yazmak yerine ne yaptığınızı ve sonucunu yazın. Aynı işin iki farklı anlatımı:</p>\n'
    for bad, good in m['pairs']:
        b += f'    <div class="g-example g-bad"><span class="g-example-label">Zayıf</span>"{esc(bad)}"</div>\n    <div class="g-example"><span class="g-example-label">Güçlü</span>"{ornekcv.mark(good)}"</div>\n'
    b += '    <p>Kendi CV\'nize uyarlayabileceğiniz hazır deneyim cümleleri (yalnızca gerçekten yaptığınız işleri kullanın):</p>\n    ' + ul([ornekcv.mark(x) for x in m['bank']]) + '\n'
    b += '    <p>Rakamınız yoksa uydurmayın. Gün başına iş sayısı, ekip büyüklüğü, süre veya hata sayısı gibi bildiğiniz gerçek bir ölçü kullanın; mülakatta her rakamın kaynağı sorulabilir.</p>\n'
    b += f'    <h2 id="beceriler">{esc(n)} CV\'sinde Beceriler</h2>\n' if not is_kisa else '    <h2 id="beceriler">Kısa CV\'de Beceriler</h2>\n'
    b += '    <p>Becerileri tek uzun liste yerine gruplayın. İlanda geçen ifadeleri, gerçekten sahip olduğunuz becerilerle eşleştirerek kullanın:</p>\n    ' + ul([f'<strong>{esc(g)}:</strong> {esc(t)}' for g, t in m['skills']]) + '\n'
    if m.get('terms'):
        b += '    <p><strong>İlanlarda sık geçen ifadeler:</strong> ' + ', '.join(esc(t) for t in m['terms']) + '. Ayrıntı için <a href="/cv-de-yetenekler-nasil-yazilir">CV\'de yetenekler nasıl yazılır</a> rehberine bakın.</p>\n'
    if m.get('docs'):
        b += f'    <h2 id="belgeler">{esc(n)} İçin Belgeler ve Sertifikalar</h2>\n    <p>Sahip olduğunuz belgeleri ayrı bir başlıkta, veren kurum ve yılıyla yazın. İlanın istediği belgeyi ilandaki adıyla yazmak eşleşmeyi kolaylaştırır:</p>\n    ' + ul([esc(x) for x in m['docs']], 'g-check-list') + '\n'
    b += f'    <h2 id="mulakat">{esc(n)} Mülakatında Sık Sorulan Sorular</h2>\n    <p>CV\'nize yazdığınız her madde mülakatta sorulabilir. Şu sorulara önceden hazırlanın:</p>\n'
    b += '    <dl class="ocv-iq">' + ''.join(f'<dt>{esc(q)}</dt><dd>{esc(a)}</dd>' for q, a in m['iq']) + '</dl>\n'
    b += f'    <h2 id="hatalar">Sık Yapılan Hatalar</h2>\n    {ul([esc(x) for x in m["mist"]], "g-x-list")}\n'
    rel = ''.join(f'<a href="/{s}">{esc(_info(s)[0])}</a>{", " if i < len(m["related"]) - 1 else ""}' for i, s in enumerate(m['related']))
    b += f'    <p>Devamında işinize yarayacak rehberler: {rel}. Sade bir düzen için <a href="/ats-uyumlu-cv-sablonu">ATS uyumlu CV şablonu</a> kurallarına bakabilirsiniz.</p>\n'
    b += f'''    <div class="g-inline-cta"><div class="g-inline-cta-box"><p><strong>Bu örnekle 3 dakikada başlayın.</strong> Kayıt gerekmez; ATS Sade şablonuyla filigransız PDF ücretsiz, diğer şablonlar ₺59’dan.</p><a href="/?role={m['role']}" class="g-cta-btn">Bu Örneği Düzenle</a></div></div>
'''
    b += faq_html(m['faq']).replace('<h2>Sık Sorulan Sorular</h2>', '<h2 id="sss">Sık Sorulan Sorular</h2>', 1)
    b += '    ' + ornekcv.related_html(slug).lstrip()
    b += '  </article>\n\n'
    _tl = tail(f"{n} CV'nizi Bugün Hazırlayın" if not is_kisa else 'Kısa CV\'nizi Bugün Hazırlayın',
              'Örneği açın, kendi bilgilerinizi yazın, PDF olarak indirin.', f"/?role={m['role']}",
              ['ozgecmis-ornekleri', 'cv-nasil-hazirlanir', 'ats-uyumlu-cv-sablonu', 'mulakat-sorulari-ve-cevaplari', 'on-yazi-nasil-yazilir', 'cv-kac-sayfa-olmali'][:0])
    _rl = ['ozgecmis-ornekleri', 'cv-nasil-hazirlanir', 'ats-uyumlu-cv-sablonu', 'mulakat-sorulari-ve-cevaplari', 'on-yazi-nasil-yazilir', 'cv-kac-sayfa-olmali']
    b += _related(_rl) + _tl[len(related([])):]
    open(f'{PUB}/{slug}.html', 'w', encoding='utf-8').write(b)

for _m in meslekler.M:
    meslek_page(_m)
