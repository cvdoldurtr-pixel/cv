# -*- coding: utf-8 -*-
# v9.6 dilekçe sayfaları + /dilekce-ornekleri. build.py içinden exec edilir (head, tail, related, ul, esc, faq_html, ALL, PUB kullanılır).
# İçerik: dilekceler.py · Araç: public/dilekce/ (dilekce-core.js, dilekce-ui.js, jsPDF, yazı tipi)
import importlib, dilekceler
importlib.reload(dilekceler)

DV = '9.6.0'  # betik önbellek anahtarı
DILEKCE_SLUGS = [d['slug'] for d in dilekceler.D] + [dilekceler.HUB['slug']]
for _d in dilekceler.D:
    ALL[_d['slug']] = (_d['short'] + ' Örneği', dilekceler.HUB['desc'][_d['slug']][:79], 'rehber')
ALL[dilekceler.HUB['slug']] = ('Dilekçe Örnekleri', 'İstifa, ihbar ve kıdem tazminatı dilekçesi: doldur, PDF indir', 'rehber')


def _d_tr(iso):
    ay = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
    y, m, d = (int(x) for x in iso.split('-'))
    return f'{d} {ay[m-1]} {y}'


# ---------------- form alanları ----------------
def _inp(name, label, kind='text', hint='', req=False, attrs=''):
    r = ' required aria-required="true"' if req else ''
    h = f' <small>{hint}</small>' if hint else ''
    return (f'<label class="dlk-f" for="dlk-{name}"><span>{label}{" *" if req else ""}{h}</span>'
            f'<input id="dlk-{name}" name="{name}" type="{kind}"{r} {attrs}></label>')


def _ta(name, label, hint='', rows=2, ph=''):
    h = f' <small>{hint}</small>' if hint else ''
    return (f'<label class="dlk-f" for="dlk-{name}"><span>{label}{h}</span>'
            f'<textarea id="dlk-{name}" name="{name}" rows="{rows}" placeholder="{esc(ph)}"></textarea></label>')


def _sel(name, label, opts, hint=''):
    h = f' <small>{hint}</small>' if hint else ''
    o = ''.join(f'<option value="{v}">{esc(t)}</option>' for v, t in opts)
    return f'<label class="dlk-f" for="dlk-{name}"><span>{label}{h}</span><select id="dlk-{name}" name="{name}">{o}</select></label>'


def _cb(name, label, on=False):
    return f'<label class="dlk-opt"><input type="checkbox" name="{name}"{" checked" if on else ""}> <span>{label}</span></label>'


def _rad(name, opts, legend):
    o = ''.join(f'<label class="dlk-opt"><input type="radio" name="{name}" value="{v}"{" checked" if i == 0 else ""}> <span>{t}</span></label>'
                for i, (v, t) in enumerate(opts))
    return f'<fieldset class="dlk-radio"><legend class="dlk-sublegend">{legend}</legend>{o}</fieldset>'


def _show(cond, inner):
    return f'<div data-show="{cond}">{inner}</div>'


def _talepler():
    return ('<fieldset class="dlk-radio"><legend class="dlk-sublegend">Dilekçede ayrıca isteyin</legend>'
            + _cb('t_izin', 'Kullanılmayan yıllık izin ücreti (m.59)', True)
            + _cb('t_alacak', 'Varsa ödenmemiş ücret ve diğer alacaklar')
            + _cb('t_belge', 'Çalışma belgesi (m.28)', True) + '</fieldset>')


def form_html(t):
    birim = [('ik', 'İnsan Kaynakları Müdürlüğüne'), ('personel', 'Personel Müdürlüğüne'), ('genel', 'Genel Müdürlüğüne'), ('yonetim', 'Yönetimine')]
    kisi = ('<fieldset><legend>1. Bilgileriniz</legend>'
            + _inp('ad', 'Ad Soyad', req=True, attrs='autocomplete="name" maxlength="80"')
            + '<div class="dlk-2">' + _inp('tc', 'T.C. Kimlik No', hint='(isteğe bağlı)', attrs='inputmode="numeric" maxlength="11" pattern="[0-9]*" autocomplete="off"')
            + _inp('tel', 'Telefon', 'tel', hint='(isteğe bağlı)', attrs='autocomplete="tel" maxlength="20"') + '</div>'
            + _ta('adres', 'Adres', hint='(isteğe bağlı)', rows=2) + '</fieldset>')
    isy = ('<fieldset><legend>2. İşyeri</legend>'
           + _inp('isveren', 'Şirketin tam unvanı', req=True, attrs='autocomplete="organization" maxlength="140" placeholder="Örn: Örnek Gıda Sanayi ve Ticaret A.Ş."')
           + '<div class="dlk-2">' + _sel('birim', 'Muhatap birim', birim) + _inp('sehir', 'Şehir', hint='(isteğe bağlı)', attrs='maxlength="40"') + '</div>'
           + _inp('gorev', 'Göreviniz', req=(t == 'ihbar'), hint='' if t == 'ihbar' else '(önerilir)', attrs='maxlength="80" placeholder="Örn: Ön Muhasebe Elemanı"')
           + '</fieldset>')
    if t == 'istifa':
        ozel = ('<fieldset><legend>3. Ayrılış</legend><div class="dlk-2">'
                + _inp('giris', 'İşe giriş tarihi', 'date', req=True) + _inp('tarih', 'Dilekçe tarihi', 'date', req=True) + '</div>'
                + _rad('sekil', [('bildirimli', 'Bildirim süreme uyarak <small>(önerilen)</small>'),
                                 ('tarihli', 'Belirli bir son çalışma günüyle <small>(işverenle anlaştıysanız)</small>'),
                                 ('hakli', 'Haklı nedenle, hemen <small>(İş Kanunu m.24)</small>')], 'Nasıl ayrılıyorsunuz?')
                + _show('sekil=tarihli', _inp('sonGun', 'Son çalışma gününüz', 'date'))
                + _show('sekil=bildirimli|tarihli', _ta('gerekce', 'Ayrılma nedeniniz', hint='(isteğe bağlı, tek cümle)', ph='Örn: Ailemle birlikte başka bir şehre taşınacağım için görevime devam edemeyeceğim.') + _talepler())
                + _show('sekil=hakli', '<fieldset class="dlk-radio"><legend class="dlk-sublegend">Haklı nedenleriniz (geçerli olanları işaretleyin)</legend>'
                        + _cb('h_ucret', 'Ücretim zamanında veya tam ödenmiyor')
                        + _cb('h_mesai', 'Fazla çalışma ücretim ödenmiyor')
                        + _cb('h_sgk', 'Sigorta primim gerçek ücretten veya eksik gün bildiriliyor')
                        + _cb('h_onur', 'Onur kırıcı söz ve davranışlara maruz kalıyorum') + '</fieldset>'
                        + _ta('h_diger', 'Başka bir neden veya somut açıklama', hint='(isteğe bağlı)', ph='Örn: Eylül, Ekim ve Kasım 2026 maaşlarım eksik yatırılmıştır.')
                        + '<p class="dlk-hint">Haklı fesihte nedeni açık ve somut yazın. Bazı nedenlerde öğrendiğiniz günden itibaren 6 iş günlük süre vardır (m.26); emin değilseniz önce bir avukata veya sendikanıza danışın.</p>')
                + '</fieldset>')
    elif t == 'ihbar':
        ozel = ('<fieldset><legend>3. Bildirim</legend><div class="dlk-2">'
                + _inp('giris', 'İşe giriş tarihi', 'date', req=True) + _inp('tarih', 'Dilekçe (bildirim) tarihi', 'date', req=True) + '</div>'
                + _inp('hafta', 'Sözleşmenizdeki bildirim süresi', 'number', hint='(kanundan uzunsa, hafta)', attrs='min="2" max="52" step="1" inputmode="numeric"')
                + _rad('arama', [('yok', 'İş arama izninden söz etme'), ('gunluk', 'İş arama iznimi her gün kullanmak istiyorum'),
                                 ('toplu', 'İş arama iznimi sonda toplu kullanmak istiyorum')], 'İş arama izni (m.27)')
                + _talepler() + '</fieldset>')
    else:
        ozel = ('<fieldset><legend>3. Ayrılış ve alacaklar</legend><div class="dlk-2">'
                + _inp('giris', 'İşe giriş tarihi', 'date', req=True) + _inp('cikis', 'İşten ayrılış tarihi', 'date', req=True) + '</div>'
                + _sel('sekil', 'Sözleşme nasıl sona erdi?', [('isveren', 'İşveren tarafından feshedildi'), ('hakli', 'Haklı nedenle ben feshettim (m.24)'),
                                                              ('emeklilik', 'Emeklilik / SGK yazısı'), ('askerlik', 'Muvazzaf askerlik'), ('evlilik', 'Evlilik (kadın işçi, 1 yıl içinde)')])
                + _show('sekil=evlilik', _inp('evlilik', 'Evlilik tarihi', 'date', hint='(kontrol için)'))
                + '<fieldset class="dlk-radio"><legend class="dlk-sublegend">İstenecek alacaklar</legend>'
                + '<label class="dlk-opt"><input type="checkbox" checked disabled> <span>Kıdem tazminatı</span></label>'
                + _show('sekil=isveren', _cb('t_ihbar', 'İhbar tazminatı <small>(bildirim süresi verilmediyse)</small>', True))
                + _cb('t_izin', 'Kullanılmayan yıllık izin ücreti', True) + _cb('t_ucret', 'Ödenmemiş ücretler') + _cb('t_mesai', 'Fazla çalışma ücretleri') + '</fieldset>'
                + '<div class="dlk-2">' + _sel('sure', 'Ödeme için süre', [('7', '7 gün'), ('10', '10 gün'), ('15', '15 gün')])
                + _inp('tarih', 'Dilekçe tarihi', 'date', req=True) + '</div>'
                + _inp('iban', 'IBAN', hint='(isteğe bağlı)', attrs='maxlength="34" autocomplete="off" placeholder="TR00 0000 0000 0000 0000 0000 00"')
                + '</fieldset>')
    ek = ('<fieldset><legend>4. Ekler</legend>' + _ta('ekler', 'Eklemek istediğiniz belgeler', hint='(her satıra bir belge, isteğe bağlı)', rows=2, ph='Örn: Son üç aya ait bordro') + '</fieldset>')
    acts = ('<div class="dlk-actions"><button type="button" class="g-cta-btn" data-act="pdf">PDF İndir</button>'
            '<button type="button" class="dlk-btn" data-act="print">Yazdır</button>'
            '<button type="button" class="dlk-btn" data-act="copy">Metni Kopyala</button>'
            '<button type="button" class="dlk-btn dlk-btn-ghost" data-act="clear">Formu Temizle</button></div>'
            '<p class="dlk-msg" role="status" aria-live="polite"></p>')
    return '<form class="dlk-form" novalidate>' + kisi + isy + ozel + ek + acts + '</form>'


def tool_html(d):
    return f'''
  <section class="dlk-tool" id="olustur" data-dlk="{d['type']}" aria-labelledby="dlk-h">
    <div class="dlk-head"><h2 id="dlk-h">{esc(d['short'])} Oluştur</h2>
    <p>Bilgileriniz <strong>sunucuya gönderilmez</strong>; yalnızca bu tarayıcıda işlenir ve saklanır. Zorunlu alanlar * ile işaretli.</p></div>
    <div class="dlk-grid">
      {form_html(d['type'])}
      <div class="dlk-side">
        <div class="dlk-notice" hidden></div>
        <div class="dlk-paper" aria-label="Dilekçe ön izlemesi"><p class="dlk-empty">Formu doldurdukça dilekçeniz burada oluşur.</p></div>
        <noscript><p class="dlk-msg dlk-err">Bu araç için JavaScript gerekir. Aşağıdaki hazır örneği kopyalayıp kendi bilgilerinizle kullanabilirsiniz.</p></noscript>
      </div>
    </div>
  </section>
  <script src="/dilekce/dilekce-core.js?v={DV}" defer></script>
  <script src="/dilekce/dilekce-ui.js?v={DV}" defer></script>
'''


def sample_html(s, sid):
    paras = ''.join(f'<p class="dlk-li">{esc(p)}</p>' if p.startswith('– ') else f'<p>{esc(p)}</p>' for p in s['paras'])
    return (f'<div class="dlk-paper dlk-sample" id="{sid}">'
            '<div class="dlk-date">[Tarih: GG.AA.YYYY]</div>'
            f'<div class="dlk-to">{esc(s["to"])}<br>İNSAN KAYNAKLARI MÜDÜRLÜĞÜNE</div><div class="dlk-city">[ŞEHİR]</div>'
            f'<p class="dlk-subj"><b>KONU:</b> {esc(s["subject"])}</p>{paras}<p>Gereğini saygılarımla arz ederim.</p>'
            '<div class="dlk-sign"><b>[Ad Soyad]</b><span>İmza</span></div>'
            '<div class="dlk-info"><div><b>Adres:</b> [Adresiniz]</div><div><b>T.C. Kimlik No:</b> [İsteğe bağlı]</div><div><b>Telefon:</b> [Telefonunuz]</div></div>'
            '</div>\n')


def _table():
    rows = ''.join(f'<tr><td>{a}</td><td><strong>{b}</strong></td></tr>' for a, b in dilekceler.NOTICE_TABLE)
    return ('<table class="dlk-table"><caption>4857 sayılı İş Kanunu m.17\'ye göre asgari bildirim süreleri</caption>'
            '<thead><tr><th scope="col">Aynı işyerinde çalışma süresi</th><th scope="col">Bildirim süresi</th></tr></thead>'
            f'<tbody>{rows}</tbody></table>'
            '<p>Süreler, bildirimin karşı tarafa ulaştığı günden başlar ve iş sözleşmesiyle artırılabilir. Araç, girdiğiniz tarihlere göre sürenizi ve sözleşmenin sona ereceği günü kendisi hesaplar.</p>')


def _body(items):
    out = ''
    for x in items:
        if isinstance(x, tuple) and x[0] == 'ul':
            out += '    ' + ul(x[1]) + '\n'
        elif isinstance(x, tuple) and x[0] == 'example':
            out += f'    <div class="g-example"><span class="g-example-label">Hesap örneği</span>{esc(x[1])}</div>\n'
        else:
            out += f'    <p>{x}</p>\n'
    return out


def _finish(b, slugs, cta_h, cta_p, href):
    _tl = tail(cta_h, cta_p, href, [])
    return b + _related(slugs) + _tl[len(related([])):]


def dilekce_page(d):
    slug, upd = d['slug'], dilekceler.UPDATED
    b = head(slug, d['title'], d['mdesc'], d['kw'], d['faq'], d['short'], pub=upd, mod=upd,
             crumbs=[('Dilekçe Örnekleri', 'dilekce-ornekleri')])
    b += f'''
  <section class="g-hero">
    <p class="g-breadcrumb"><a href="/">Ana Sayfa</a> / <a href="/dilekce-ornekleri">Dilekçe Örnekleri</a> / {esc(d['short'])}</p>
    <h1>{esc(d['h1'])}</h1>
    <p class="g-lede">{d['lede']}</p>
    <p class="g-updated">Son güncelleme: <time datetime="{upd}">{_d_tr(upd)}</time> · Hazırlayan: CVDoldur</p>
    <p class="dlk-trust"><span>✓ Ücretsiz</span><span>✓ Üyelik yok</span><span>✓ İmzaya hazır PDF</span><span>✓ Bilgiler tarayıcınızda kalır</span></p>
  </section>
'''
    b += tool_html(d)
    b += '\n  <article class="g-article">\n'
    toc = [('olustur', 'Dilekçe oluşturucu'), ('ornek', d['sample_title'])]
    if d.get('sample2'): toc.append(('ornek-2', d['sample2_title']))
    toc.append(('nasil', 'Adım adım nasıl doldurulur?'))
    toc += [(f'b-{i}', h) for i, (h, _, _) in enumerate(d['sections'], 1)]
    toc += [('hatalar', 'Sık yapılan hatalar'), ('sss', 'Sık sorulan sorular')]
    b += '    <nav class="g-toc" aria-label="İçindekiler"><b>Bu sayfada</b><ol>' + ''.join(f'<li><a href="#{a}">{esc(t)}</a></li>' for a, t in toc) + '</ol></nav>\n'
    for p in d['intro']:
        b += f'    <p>{p}</p>\n'
    b += f'    <h2 id="ornek">{esc(d["sample_title"])}</h2>\n    <p>Köşeli parantez içindeki yerleri kendi bilgilerinizle değiştirin ya da yukarıdaki aracı kullanarak dolu hâlini PDF olarak indirin.</p>\n    ' + sample_html(d['sample'], 'ornek-metin')
    if d.get('sample2'):
        b += f'    <h2 id="ornek-2">{esc(d["sample2_title"])}</h2>\n    <p>Ücret, fazla çalışma veya sigorta gibi nedenlerle ayrılıyorsanız nedeni açıkça yazan bu biçimi kullanın. Araçta "Haklı nedenle" seçeneğini işaretlediğinizde metin buna göre kurulur.</p>\n    ' + sample_html(d['sample2'], 'ornek-metin-2')
    b += '    <h2 id="nasil">Adım Adım Nasıl Doldurulur?</h2>\n    <ol class="dlk-steps">' + ''.join(f'<li>{s}</li>' for s in d['steps']) + '</ol>\n'
    for i, (h, kind, items) in enumerate(d['sections'], 1):
        b += f'    <h2 id="b-{i}">{esc(h)}</h2>\n'
        b += ('    ' + _table() + '\n') if kind == 'table' else _body(items)
    b += f'    <h2 id="hatalar">Sık Yapılan Hatalar</h2>\n    {ul([esc(x) for x in d["mist"]], "g-x-list")}\n'
    b += f'    <div class="dlk-legal" role="note"><b>Önemli not:</b> {esc(dilekceler.DISCLAIMER)}</div>\n'
    others = [s for s in d['related'] if s in DILEKCE_SLUGS and s != slug]
    rel = ', '.join(f'<a href="/{s}">{esc(ALL[s][0])}</a>' for s in others)
    b += (f'    <p>Diğer dilekçeler: {rel}. Yeni bir işe başvurmaya hazırlanıyorsanız <a href="/ozgecmis-ornekleri">mesleğinize göre özgeçmiş örneklerine</a> '
          've <a href="/cv-nasil-hazirlanir">CV hazırlama rehberine</a> göz atın.</p>\n')
    b += faq_html(d['faq']).replace('<h2>Sık Sorulan Sorular</h2>', '<h2 id="sss">Sık Sorulan Sorular</h2>', 1)
    b += '  </article>\n\n'
    b = _finish(b, d['related'], 'Yeni İşiniz İçin CV\'nizi Hazırlayın', 'Mesleğinize uygun hazır örnekle başlayın, PDF olarak indirin.', '/?start=1')
    open(f'{PUB}/{slug}.html', 'w', encoding='utf-8').write(b)


def dilekce_hub():
    h = dilekceler.HUB; slug, upd = h['slug'], dilekceler.UPDATED
    b = head(slug, h['title'], h['mdesc'], h['kw'], h['faq'], h['short'], pub=upd, mod=upd)
    b += f'''
  <section class="g-hero">
    <p class="g-breadcrumb"><a href="/">Ana Sayfa</a> / {esc(h['short'])}</p>
    <h1>{esc(h['h1'])}</h1>
    <p class="g-lede">{h['lede']}</p>
    <p class="g-updated">Son güncelleme: <time datetime="{upd}">{_d_tr(upd)}</time> · Hazırlayan: CVDoldur</p>
  </section>

  <article class="g-article">
'''
    cards = ''.join(f'<a class="dlk-card" href="/{d["slug"]}"><b>{esc(d["short"])}</b><span>{esc(h["desc"][d["slug"]])}</span><em>Doldur ve PDF indir →</em></a>'
                    for d in dilekceler.D)
    b += f'    <div class="dlk-cards">{cards}</div>\n'
    b += '    <h2 id="hangisi">Hangi Dilekçe Size Uygun?</h2>\n'
    b += ('    <table class="dlk-table"><thead><tr><th scope="col">Durumunuz</th><th scope="col">Kullanacağınız dilekçe</th></tr></thead><tbody>'
          + ''.join(f'<tr><td>{esc(a)}</td><td><a href="/{s}">{esc(t)}</a></td></tr>' for a, s, t in h['which']) + '</tbody></table>\n')
    b += '    <h2 id="ipuclari">Her Dilekçede Dikkat Edilecekler</h2>\n    ' + ul([esc(x) for x in h['tips']], 'g-check-list') + '\n'
    b += ('    <h2 id="gizlilik">Bilgileriniz Nerede Kalır?</h2>\n    <p>Dilekçe aracı tamamen tarayıcınızda çalışır. Yazdığınız ad, adres, T.C. kimlik numarası veya IBAN '
          'sunucularımıza gönderilmez; yalnızca bir sonraki ziyaretinizde formu dolu bulmanız için bu tarayıcıda saklanır. Ortak kullanılan bir bilgisayardaysanız '
          'işiniz bitince "Formu Temizle" düğmesine basın.</p>\n')
    b += f'    <div class="dlk-legal" role="note"><b>Önemli not:</b> {esc(dilekceler.DISCLAIMER)}</div>\n'
    b += faq_html(h['faq']).replace('<h2>Sık Sorulan Sorular</h2>', '<h2 id="sss">Sık Sorulan Sorular</h2>', 1)
    b += '  </article>\n\n'
    b = _finish(b, [s for s in h['related'] if s not in DILEKCE_SLUGS],
                'İşten Ayrılırken CV\'nizi de Hazırlayın', 'Hazır örneklerle CV\'nizi dakikalar içinde oluşturun.', '/?start=1')
    open(f'{PUB}/{slug}.html', 'w', encoding='utf-8').write(b)


for _d in dilekceler.D:
    dilekce_page(_d)
dilekce_hub()


CSS = r'''
/* === DİLEKÇE (dilekce_sayfa.py) === */
.dlk-trust{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;font-weight:600;color:var(--primary-dark);margin-top:10px}
.dlk-tool{max-width:var(--g-wrap);margin:8px auto 0;padding:0 var(--g-gut);scroll-margin-top:calc(var(--g-head) + 12px)}
.dlk-head h2{font-size:24px;margin:0 0 4px;color:var(--slate-900)}
.dlk-head p{margin:0 0 16px;color:var(--slate-600);font-size:15px}
.dlk-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:24px;align-items:start}
.dlk-form{background:#fff;border:1px solid var(--slate-200);border-radius:16px;padding:20px 20px 16px}
.dlk-form fieldset{border:0;margin:0 0 12px;padding:0;min-width:0}
.dlk-form legend{font-weight:700;color:var(--slate-900);font-size:15.5px;margin-bottom:8px;padding:0}
.dlk-form .dlk-sublegend{font-size:13.5px;font-weight:600;color:var(--slate-700);margin:4px 0 2px}
.dlk-f{display:block;margin-bottom:10px}
.dlk-f>span{display:block;font-size:13.5px;font-weight:600;color:var(--slate-700);margin-bottom:4px}
.dlk-f small,.dlk-opt small{font-weight:400;color:var(--slate-500)}
.dlk-form input:not([type=checkbox]):not([type=radio]),.dlk-form select,.dlk-form textarea{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit;font-size:15px;color:var(--slate-900);background:#fff;min-height:44px}
.dlk-form textarea{resize:vertical;min-height:60px}
.dlk-form input:focus,.dlk-form select:focus,.dlk-form textarea:focus{outline:2px solid var(--primary);outline-offset:1px;border-color:var(--primary)}
.dlk-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dlk-opt{display:flex;gap:8px;align-items:flex-start;font-size:14.5px;line-height:1.45;margin:7px 0;cursor:pointer;color:var(--slate-700)}
.dlk-opt input{margin-top:3px;width:17px;height:17px;flex-shrink:0;accent-color:var(--primary)}
.dlk-hint{font-size:13px;color:var(--slate-600);background:var(--slate-50);border-radius:10px;padding:8px 10px;margin:4px 0 0}
.dlk-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;padding-top:12px;border-top:1px solid var(--slate-200)}
.dlk-actions .g-cta-btn{border:0;cursor:pointer;font:inherit;font-weight:700}
.dlk-btn{background:#fff;border:1px solid #cbd5e1;color:var(--slate-900);border-radius:12px;padding:11px 16px;font:inherit;font-size:14.5px;font-weight:600;cursor:pointer}
.dlk-btn:hover{border-color:var(--primary);color:var(--primary-dark)}
.dlk-btn-ghost{border-color:transparent;color:var(--slate-500)}
.dlk-actions button:disabled{opacity:.6;cursor:wait}
.dlk-msg{min-height:20px;font-size:14px;margin:8px 0 0}
.dlk-msg.dlk-err{color:#b91c1c}.dlk-msg.dlk-ok{color:#047857}
.dlk-side{position:sticky;top:calc(var(--g-head) + 12px)}
.dlk-notice{background:#f0fdfa;border:1px solid #99f6e4;border-radius:12px;padding:10px 14px;font-size:14px;line-height:1.5;color:var(--slate-700);margin-bottom:10px}
.dlk-paper{background:#fff;border:1px solid var(--slate-200);box-shadow:0 12px 32px rgba(15,23,42,.08);border-radius:6px;padding:34px 32px 36px 40px;font:15px/1.55 "Times New Roman",Times,"Liberation Serif",serif;color:#111;min-height:480px;overflow-wrap:anywhere}
.dlk-paper p{margin:0 0 9px;text-align:justify}
.dlk-date{text-align:right;margin-bottom:22px}
.dlk-to{text-align:center;font-weight:700}
.dlk-city{text-align:right;font-weight:700;margin-top:4px}
.dlk-paper .dlk-subj{margin-top:18px;text-align:left}
.dlk-paper .dlk-li{padding-left:20px;text-indent:-12px;text-align:left}
.dlk-sign{margin:24px 0 0 auto;width:max-content;max-width:100%;min-width:150px;text-align:center}
.dlk-sign b,.dlk-sign span{display:block}
.dlk-info{margin-top:24px;font-size:14px}
.dlk-ek{margin-top:12px;font-size:14px}
.dlk-paper .dlk-empty{color:var(--slate-500);text-align:center;margin-top:180px;font-family:Inter,system-ui,sans-serif}
.dlk-sample{min-height:0;margin:6px 0 22px}
.dlk-steps{padding-left:22px}.dlk-steps li{margin-bottom:8px}
.dlk-table{width:100%;border-collapse:collapse;margin:10px 0 14px;font-size:15px}
.dlk-table caption{text-align:left;font-size:13.5px;color:var(--slate-500);padding-bottom:6px}
.dlk-table th,.dlk-table td{border:1px solid var(--slate-200);padding:9px 12px;text-align:left;vertical-align:top}
.dlk-table th{background:var(--slate-50);font-weight:700;color:var(--slate-900)}
.dlk-legal{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:12px 16px;font-size:14.5px;line-height:1.55;color:#78350f;margin:22px 0}
.dlk-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:8px 0 8px}
.dlk-card{display:flex;flex-direction:column;gap:6px;background:#fff;border:1px solid var(--slate-200);border-radius:16px;padding:18px;text-decoration:none;color:var(--slate-700);transition:border-color .15s,box-shadow .15s}
.dlk-card:hover{border-color:var(--primary);box-shadow:0 8px 24px rgba(13,148,136,.12)}
.dlk-card b{color:var(--slate-900);font-size:17px}.dlk-card span{font-size:14.5px;line-height:1.5}.dlk-card em{font-style:normal;font-weight:700;color:var(--primary-dark);margin-top:auto;font-size:14px}
.ocv-dlk{font-size:14.5px;color:var(--slate-600);margin:12px 0 0}
@media(max-width:960px){.dlk-grid{grid-template-columns:1fr}.dlk-side{position:static}.dlk-paper{min-height:0}.dlk-paper .dlk-empty{margin:40px 0}}
@media(max-width:520px){.dlk-2{grid-template-columns:1fr}.dlk-form{padding:16px}.dlk-paper{padding:22px 18px;font-size:14px}.dlk-actions .g-cta-btn,.dlk-btn{flex:1 1 calc(50% - 8px);text-align:center}}
@media print{
 body.dlk-printing *{visibility:hidden!important}
 body.dlk-printing .dlk-tool .dlk-paper,body.dlk-printing .dlk-tool .dlk-paper *{visibility:visible!important}
 body.dlk-printing .dlk-tool .dlk-paper{position:absolute;left:0;top:0;width:100%;border:0;box-shadow:none;padding:0;margin:0;font-size:12pt;min-height:0}
 body.dlk-printing .g-topbar,body.dlk-printing .g-footer{display:none!important}
}
'''
