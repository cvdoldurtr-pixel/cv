/* CVDoldur dilekçe çekirdeği (v9.6)
 * Formdaki bilgilerden dilekçe metnini kurar, ön izleme HTML'i ve PDF üretir.
 * Tarayıcıda window.DilekceCore, Node'da require() ile kullanılır (tests/dilekce.mjs).
 * Bilgiler hiçbir sunucuya gönderilmez; her şey tarayıcıda çalışır.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DilekceCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var BIRIMLER = {
    ik: 'İnsan Kaynakları Müdürlüğüne',
    personel: 'Personel Müdürlüğüne',
    genel: 'Genel Müdürlüğüne',
    yonetim: 'Yönetimine'
  };

  // ---------- yardımcılar ----------
  function clean(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[ \t]+/g, ' ').trim(); }
  function up(s) { return clean(s).toLocaleUpperCase('tr-TR'); }
  function sentence(s) { s = clean(s).replace(/\s*\n+\s*/g, ' '); if (!s) return ''; s = s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1); return /[.!?…]$/.test(s) ? s : s + '.'; }
  function parse(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean(s));
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCMonth() === +m[2] - 1 ? d : null;
  }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function fmt(d) { if (!d) return ''; var s = iso(d).split('-'); return s[2] + '.' + s[1] + '.' + s[0]; }
  function addDays(d, n) { return new Date(d.getTime() + n * 864e5); }
  function addMonths(d, n) {
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate();
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day, last)));
  }
  function today() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); }

  /** Hizmet süresi: "2 yıl 3 ay" gibi. */
  function service(start, end) {
    if (!start || !end || end < start) return '';
    var months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
    if (addMonths(start, months) > end) months--;
    var y = Math.floor(months / 12), m = months % 12, out = [];
    if (y) out.push(y + ' yıl');
    if (m) out.push(m + ' ay');
    return out.length ? out.join(' ') : 'bir aydan az';
  }

  /** 4857 sayılı İş Kanunu m.17'deki asgari bildirim süresi (hafta).
   *  6 aydan az: 2 · 6 ay - 1,5 yıl: 4 · 1,5 - 3 yıl: 6 · 3 yıldan fazla: 8 */
  function noticeWeeks(start, notice) {
    if (!start || !notice || notice < start) return null;
    if (notice < addMonths(start, 6)) return 2;
    if (notice <= addMonths(start, 18)) return 4;
    if (notice <= addMonths(start, 36)) return 6;
    return 8;
  }

  function tcValid(tc) {
    if (!/^[1-9]\d{10}$/.test(tc)) return false;
    var d = tc.split('').map(Number);
    var odd = d[0] + d[2] + d[4] + d[6] + d[8], even = d[1] + d[3] + d[5] + d[7];
    if (((odd * 7 - even) % 10 + 10) % 10 !== d[9]) return false;
    return d.slice(0, 10).reduce(function (a, b) { return a + b; }, 0) % 10 === d[10];
  }
  function ibanNorm(s) { return clean(s).replace(/\s+/g, '').toUpperCase(); }
  function ibanValid(s) {
    var v = ibanNorm(s);
    if (!/^TR\d{24}$/.test(v)) return false;
    var r = (v.slice(4) + v.slice(0, 4)).replace(/[A-Z]/g, function (c) { return String(c.charCodeAt(0) - 55); });
    var mod = 0;
    for (var i = 0; i < r.length; i++) mod = (mod * 10 + +r[i]) % 97;
    return mod === 1;
  }
  function ibanPretty(s) { return ibanNorm(s).replace(/(.{4})/g, '$1 ').trim(); }

  /** "a, b ve c" */
  function joinTr(a) { return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1]; }

  function talepCumlesi(f) {
    var t = [];
    if (f.t_izin) t.push('kullanmadığım yıllık izin sürelerime ait ücretin 4857 sayılı Kanun\'un 59. maddesi uyarınca ödenmesini');
    if (f.t_alacak) t.push('varsa ödenmemiş ücret ve diğer alacaklarımın ödenmesini');
    if (f.t_belge) t.push('tarafıma 4857 sayılı Kanun\'un 28. maddesi uyarınca çalışma belgesi verilmesini');
    return t.length ? 'Ayrıca ' + joinTr(t) + ' talep ederim.' : '';
  }

  // ---------- metin kurucu ----------
  /**
   * @param {'istifa'|'ihbar'|'kidem'} type
   * @param {Object} f form değerleri (metinler ve onay kutuları)
   * @returns {{errors:string[], warnings:string[], notice:Object|null, doc:Object|null}}
   */
  function build(type, f) {
    f = f || {};
    var errors = [], warnings = [], notice = null;
    var ad = clean(f.ad), isveren = clean(f.isveren), gorev = clean(f.gorev);
    var tarih = parse(f.tarih) || today();
    var giris = parse(f.giris);
    if (!ad) errors.push('Adınızı ve soyadınızı yazın.');
    if (!isveren) errors.push('İşverenin (şirketin) unvanını yazın.');
    if (!giris) errors.push('İşe giriş tarihinizi seçin.');
    if (clean(f.tc) && !tcValid(clean(f.tc))) warnings.push('T.C. kimlik numarası geçerli görünmüyor; lütfen kontrol edin.');

    var subject = '', paras = [], list = [], ekler = [];
    var calis = giris ? fmt(giris) + ' tarihinden bu yana işyerinizde ' + (gorev ? gorev + ' olarak ' : '') + 'çalışmaktayım.' : '';

    if (type === 'istifa') {
      var sekil = f.sekil || 'bildirimli';
      if (giris && giris > tarih) errors.push('İşe giriş tarihi dilekçe tarihinden sonra olamaz.');
      var w = noticeWeeks(giris, tarih);
      if (w) notice = { weeks: w, end: fmt(addDays(tarih, w * 7)), endIso: iso(addDays(tarih, w * 7)), service: service(giris, tarih) };
      if (sekil === 'hakli') {
        subject = 'İş sözleşmesinin haklı nedenle feshi';
        var r = [];
        if (f.h_ucret) r.push('Ücretlerim kanuna ve sözleşmeye uygun şekilde, zamanında ödenmemektedir.');
        if (f.h_mesai) r.push('Yaptığım fazla çalışmaların ücreti ödenmemektedir.');
        if (f.h_sgk) r.push('Sigorta primlerim gerçek ücretim üzerinden bildirilmemekte veya eksik gün bildirilmektedir.');
        if (f.h_onur) r.push('İşyerinde onur ve itibarımı zedeleyen söz ve davranışlara maruz kalmaktayım.');
        if (clean(f.h_diger)) r.push(sentence(f.h_diger));
        if (!r.length) errors.push('Haklı fesih için en az bir neden seçin veya yazın.');
        paras.push(calis);
        paras.push('İş sözleşmemi aşağıda belirttiğim nedenlerle feshetmek zorunda kaldım:');
        list = r;
        paras.push('Bu nedenlerle iş sözleşmemi 4857 sayılı İş Kanunu\'nun 24. maddesi uyarınca haklı nedenle ve bildirim süresini beklemeksizin ' + fmt(tarih) + ' tarihi itibarıyla feshediyorum.');
        paras.push('Kıdem tazminatımın ve ödenmemiş işçilik alacaklarımın (ücret, fazla çalışma ve kullanmadığım yıllık izin ücretleri dahil) tarafıma ödenmesini, 4857 sayılı Kanun\'un 28. maddesi uyarınca çalışma belgesi verilmesini talep ederim.');
      } else {
        subject = 'İstifa bildirimi';
        paras.push(calis);
        if (clean(f.gerekce)) paras.push(sentence(f.gerekce));
        if (sekil === 'tarihli') {
          var son = parse(f.sonGun);
          if (!son) errors.push('Son çalışma gününüzü seçin.');
          else if (son < tarih) errors.push('Son çalışma günü dilekçe tarihinden önce olamaz.');
          else if (notice && son < addDays(tarih, notice.weeks * 7))
            warnings.push('Seçtiğiniz son gün, yasal ' + notice.weeks + ' haftalık bildirim süresinden (' + notice.end + ') önce. İşverenle anlaşmadıysanız işveren ihbar tazminatı isteyebilir.');
          paras.push('İş sözleşmemi kendi isteğimle feshettiğimi bildiririm. Son çalışma günüm ' + (son ? fmt(son) : '…') + ' olacaktır.');
        } else {
          paras.push('İş sözleşmemi kendi isteğimle feshettiğimi bildiririm. 4857 sayılı İş Kanunu\'nun 17. maddesi uyarınca ' +
            (notice ? notice.weeks + ' haftalık bildirim süreme uyacağım; bu süre ' + fmt(tarih) + ' tarihinde başlayıp ' + notice.end + ' tarihinde sona erecektir.' : 'bildirim süreme uyacağım.'));
        }
        var tc_ = talepCumlesi(f);
        if (tc_) paras.push(tc_);
      }
    } else if (type === 'ihbar') {
      subject = 'Bildirim süreli fesih (ihbar) bildirimi';
      if (!gorev) errors.push('Görevinizi (pozisyonunuzu) yazın.');
      if (giris && giris > tarih) errors.push('İşe giriş tarihi bildirim tarihinden sonra olamaz.');
      var lw = noticeWeeks(giris, tarih), ow = parseInt(f.hafta, 10);
      var weeks = lw;
      if (lw && ow) {
        if (ow < lw) warnings.push('Yazdığınız ' + ow + ' hafta yasal asgari süreden (' + lw + ' hafta) kısa; yasal süre kullanıldı.');
        else weeks = ow;
      }
      if (weeks) notice = { weeks: weeks, legal: lw, end: fmt(addDays(tarih, weeks * 7)), endIso: iso(addDays(tarih, weeks * 7)), service: service(giris, tarih) };
      paras.push(calis);
      paras.push('İş sözleşmemi 4857 sayılı İş Kanunu\'nun 17. maddesine göre bildirim süresine uyarak feshettiğimi bildiririm.' +
        (notice ? ' İşyerindeki çalışma sürem ' + notice.service + ' olduğundan ' + (weeks === lw ? 'yasal bildirim sürem ' : 'iş sözleşmemdeki bildirim sürem ') + weeks + ' haftadır. Bildirim süresi ' + fmt(tarih) + ' tarihinde başlayıp ' + notice.end + ' tarihinde sona erecek ve iş sözleşmem bu tarih itibarıyla sona erecektir.' : ''));
      if (f.arama === 'gunluk') paras.push('Bildirim süresi içinde 4857 sayılı Kanun\'un 27. maddesinde düzenlenen iş arama iznimi her gün iş saatleri içinde kullanmak istiyorum.');
      if (f.arama === 'toplu') paras.push('4857 sayılı Kanun\'un 27. maddesinde düzenlenen iş arama izin saatlerimi birleştirerek bildirim süresinin sonunda toplu olarak kullanmak istediğimi bildiririm.');
      var tc2 = talepCumlesi(f);
      if (tc2) paras.push(tc2);
    } else if (type === 'kidem') {
      subject = 'Kıdem tazminatı ve işçilik alacaklarının ödenmesi talebi';
      var cikis = parse(f.cikis), sk = f.sekil || 'isveren';
      if (!cikis) errors.push('İşten ayrılış (fesih) tarihinizi seçin.');
      if (giris && cikis && cikis < giris) errors.push('Ayrılış tarihi işe giriş tarihinden önce olamaz.');
      if (giris && cikis && cikis >= giris && addMonths(giris, 12) > cikis)
        warnings.push('Kıdem tazminatı için aynı işverende en az bir yıl çalışmış olmak gerekir; girdiğiniz tarihlere göre süreniz bir yıldan az.');
      var srv = service(giris, cikis);
      paras.push((giris && cikis ? fmt(giris) + ' - ' + fmt(cikis) + ' tarihleri arasında' : '…') + ' işyerinizde ' + (gorev ? gorev + ' olarak ' : '') + 'çalıştım' + (srv ? ' (toplam çalışma sürem ' + srv + ')' : '') + '.');
      var cd = cikis ? fmt(cikis) : '…';
      var neden = {
        isveren: 'İş sözleşmem ' + cd + ' tarihinde tarafınızca feshedilmiştir.',
        hakli: 'İş sözleşmemi ' + cd + ' tarihinde 4857 sayılı İş Kanunu\'nun 24. maddesi uyarınca haklı nedenle feshettim.',
        emeklilik: 'Sosyal Güvenlik Kurumundan aldığım ve kıdem tazminatına hak kazandığımı gösteren yazıya dayanarak iş sözleşmemi ' + cd + ' tarihinde feshettim.',
        askerlik: 'Muvazzaf askerlik ödevim nedeniyle iş sözleşmemi ' + cd + ' tarihinde feshettim.',
        evlilik: 'Evlilik tarihimden itibaren bir yıl içinde, evliliğim nedeniyle iş sözleşmemi ' + cd + ' tarihinde feshettim.'
      };
      if (!neden[sk]) sk = 'isveren';
      paras.push(neden[sk]);
      if (sk === 'emeklilik') ekler.push('SGK yazısı (kıdem tazminatına esas)');
      if (sk === 'askerlik') ekler.push('Askerlik sevk belgesi');
      if (sk === 'evlilik') {
        ekler.push('Evlilik belgesi (nüfus kayıt örneği)');
        var ev = parse(f.evlilik);
        if (ev && cikis && addMonths(ev, 12) < cikis) warnings.push('Evlilik nedeniyle kıdem tazminatı için iş sözleşmesinin evlilikten itibaren bir yıl içinde feshedilmesi gerekir.');
      }
      var t = ['kıdem tazminatımın'];
      if (f.t_ihbar && sk === 'isveren') t.push('ihbar tazminatımın');
      if (f.t_izin) t.push('kullanmadığım yıllık izin sürelerime ait ücretin');
      if (f.t_ucret) t.push('ödenmemiş ücretlerimin');
      if (f.t_mesai) t.push('fazla çalışma ücretlerimin');
      var sure = ({ '7': 7, '10': 10, '15': 15 })[String(f.sure)] || 7;
      var iban = ibanNorm(f.iban);
      if (iban && !ibanValid(iban)) warnings.push('IBAN geçerli görünmüyor; lütfen kontrol edin.');
      paras.push('Bu nedenle ' + joinTr(t) + ' bu dilekçenin tarafınıza ulaşmasından itibaren ' + sure + ' gün içinde ' +
        (iban ? 'aşağıda bilgileri yer alan banka hesabıma' : 'tarafıma') + ' ödenmesini talep ederim. Kıdem tazminatının geç ödenmesi halinde 1475 sayılı İş Kanunu\'nun 14. maddesi uyarınca işleyecek faize ilişkin haklarım saklıdır.');
      paras.push('Talebimin karşılanmaması halinde yasal haklarımı kullanacağımı, bu kapsamda öncelikle arabulucuya başvuracağımı bildiririm.');
    } else {
      errors.push('Bilinmeyen dilekçe türü.');
    }

    var info = [];
    if (clean(f.adres)) info.push(['Adres', clean(f.adres).replace(/\s*\n+\s*/g, ', ')]);
    if (clean(f.tc)) info.push(['T.C. Kimlik No', clean(f.tc)]);
    if (clean(f.tel)) info.push(['Telefon', clean(f.tel)]);
    if (type === 'kidem' && ibanNorm(f.iban)) info.push(['IBAN', ibanPretty(f.iban) + ' (' + ad + ')']);
    String(f.ekler || '').split(/\n+/).map(clean).filter(Boolean).forEach(function (e) { ekler.push(e); });

    var doc = {
      type: type,
      date: fmt(tarih),
      to: [up(isveren || '…'), up(BIRIMLER[f.birim] || BIRIMLER.ik)],
      city: up(f.sehir),
      subject: subject,
      paras: paras.filter(Boolean),
      list: list,
      closing: 'Gereğini saygılarımla arz ederim.',
      name: ad || '…',
      info: info,
      ekler: ekler
    };
    if (list.length) { // liste ikinci paragraftan sonra gelir
      doc.listAfter = 2;
    }
    return { errors: errors, warnings: warnings, notice: notice, doc: errors.length && !ad && !isveren ? null : doc };
  }

  // ---------- çıktılar ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function blocks(d) {
    var out = [];
    d.paras.forEach(function (p, i) {
      out.push({ k: 'p', t: p });
      if (d.list.length && i + 1 === d.listAfter) d.list.forEach(function (l) { out.push({ k: 'li', t: l }); });
    });
    return out;
  }

  function toHtml(d) {
    if (!d) return '';
    var h = '<div class="dlk-date">' + esc(d.date) + '</div>';
    h += '<div class="dlk-to">' + d.to.map(esc).join('<br>') + '</div>';
    if (d.city) h += '<div class="dlk-city">' + esc(d.city) + '</div>';
    h += '<p class="dlk-subj"><b>KONU:</b> ' + esc(d.subject) + '</p>';
    blocks(d).forEach(function (b) { h += b.k === 'li' ? '<p class="dlk-li">– ' + esc(b.t) + '</p>' : '<p>' + esc(b.t) + '</p>'; });
    h += '<p>' + esc(d.closing) + '</p>';
    h += '<div class="dlk-sign"><b>' + esc(d.name) + '</b><span>İmza</span></div>';
    if (d.info.length) h += '<div class="dlk-info">' + d.info.map(function (r) { return '<div><b>' + esc(r[0]) + ':</b> ' + esc(r[1]) + '</div>'; }).join('') + '</div>';
    if (d.ekler.length) h += '<div class="dlk-ek"><b>EKLER:</b>' + d.ekler.map(function (e, i) { return '<div>' + (i + 1) + '. ' + esc(e) + '</div>'; }).join('') + '</div>';
    return h;
  }

  function toText(d) {
    if (!d) return '';
    var L = [d.date, '', d.to.join('\n')];
    if (d.city) L.push(d.city);
    L.push('', 'KONU: ' + d.subject, '');
    blocks(d).forEach(function (b) { L.push((b.k === 'li' ? '- ' : '') + b.t); if (b.k === 'p') L.push(''); });
    L.push(d.closing, '', d.name, 'İmza', '');
    d.info.forEach(function (r) { L.push(r[0] + ': ' + r[1]); });
    if (d.ekler.length) { L.push('', 'EKLER:'); d.ekler.forEach(function (e, i) { L.push((i + 1) + '. ' + e); }); }
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  var TITLES = { istifa: 'İstifa Dilekçesi', ihbar: 'İhbar Dilekçesi', kidem: 'Kıdem Tazminatı Talep Dilekçesi' };

  /**
   * @param {Function} JsPDF jsPDF yapıcısı (window.jspdf.jsPDF veya require('jspdf').jsPDF)
   * @param {{regular:string,bold:string}} fonts base64 TTF
   */
  function makePdf(JsPDF, d, fonts) {
    var pdf = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
    pdf.addFileToVFS('DS-R.ttf', fonts.regular); pdf.addFont('DS-R.ttf', 'DS', 'normal');
    pdf.addFileToVFS('DS-B.ttf', fonts.bold); pdf.addFont('DS-B.ttf', 'DS', 'bold');
    pdf.setProperties({ title: (TITLES[d.type] || 'Dilekçe') + ' - ' + d.name, subject: d.subject, creator: 'CVDoldur dilekçe aracı' });
    var W = 210, H = 297, L = 25, R = 20, T = 22, B = 20, w = W - L - R, fs = 12, lh = fs * 0.3528 * 1.45;
    var y = T;
    function room(n) { if (y + n > H - B) { pdf.addPage(); y = T; } }
    function para(text, x, width, style) {
      pdf.setFont('DS', style || 'normal'); pdf.setFontSize(fs);
      var lines = pdf.splitTextToSize(text, width);
      lines.forEach(function (ln, i) {
        room(lh);
        var last = i === lines.length - 1;
        var words = ln.trim().split(/ +/);
        if (!last && words.length > 1) { // iki yana yasla (son satır hariç)
          var sum = words.reduce(function (a, wd) { return a + pdf.getTextWidth(wd); }, 0);
          var gap = (width - sum) / (words.length - 1), cx = x;
          if (gap > pdf.getTextWidth(' ') * 3) { pdf.text(ln, x, y); } else {
            words.forEach(function (wd) { pdf.text(wd, cx, y); cx += pdf.getTextWidth(wd) + gap; });
          }
        } else pdf.text(ln, x, y);
        y += lh;
      });
    }
    pdf.setFont('DS', 'normal'); pdf.setFontSize(fs);
    pdf.text(d.date, W - R, y, { align: 'right' }); y += lh * 2.2;
    pdf.setFont('DS', 'bold');
    d.to.forEach(function (t) { pdf.splitTextToSize(t, w - 20).forEach(function (ln) { pdf.text(ln, W / 2, y, { align: 'center' }); y += lh; }); });
    if (d.city) { pdf.text(d.city, W - R, y + lh * 0.4, { align: 'right' }); y += lh * 1.4; }
    y += lh * 1.2;
    pdf.setFont('DS', 'bold'); pdf.text('KONU:', L, y);
    var kw = pdf.getTextWidth('KONU: ');
    pdf.setFont('DS', 'normal');
    pdf.splitTextToSize(d.subject, w - kw).forEach(function (ln) { pdf.text(ln, L + kw, y); y += lh; });
    y += lh * 0.8;
    var prevLi = false;
    blocks(d).forEach(function (b) {
      if (b.k === 'li') { room(lh); pdf.setFont('DS', 'normal'); pdf.text('–', L + 4, y); para(b.t, L + 9, w - 9); y += lh * 0.15; prevLi = true; }
      else { if (prevLi) y += lh * 0.4; prevLi = false; para(b.t, L, w); y += lh * 0.55; }
    });
    para(d.closing, L, w); y += lh * 1.4;
    room(lh * 4);
    pdf.setFont('DS', 'bold');
    var nw = Math.max(pdf.getTextWidth(d.name), 40), nx = W - R - nw / 2;
    pdf.text(d.name, nx, y, { align: 'center' }); y += lh;
    pdf.setFont('DS', 'normal'); pdf.text('İmza', nx, y, { align: 'center' }); y += lh * 2.6;
    d.info.forEach(function (r) {
      pdf.setFont('DS', 'bold'); var lab = r[0] + ': '; var lw = pdf.getTextWidth(lab);
      room(lh); pdf.text(lab, L, y);
      pdf.setFont('DS', 'normal');
      pdf.splitTextToSize(r[1], w - lw).forEach(function (ln) { room(lh); pdf.text(ln, L + lw, y); y += lh; });
    });
    if (d.ekler.length) {
      y += lh * 0.8; room(lh * 2);
      pdf.setFont('DS', 'bold'); pdf.text('EKLER:', L, y); y += lh;
      pdf.setFont('DS', 'normal');
      d.ekler.forEach(function (e, i) { para((i + 1) + '. ' + e, L, w); });
    }
    return pdf;
  }

  function fileName(d) {
    var base = (TITLES[d.type] || 'dilekce') + ' ' + (d.name || '');
    var map = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'c', 'Ğ': 'g', 'Ö': 'o', 'Ş': 's', 'Ü': 'u' };
    return base.replace(/[çğıİöşüÇĞÖŞÜ]/g, function (c) { return map[c]; }).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.pdf';
  }

  return {
    build: build, toHtml: toHtml, toText: toText, makePdf: makePdf, fileName: fileName,
    noticeWeeks: noticeWeeks, service: service, tcValid: tcValid, ibanValid: ibanValid,
    parse: parse, fmt: fmt, addDays: addDays, iso: iso, today: today, BIRIMLER: BIRIMLER, TITLES: TITLES
  };
});
