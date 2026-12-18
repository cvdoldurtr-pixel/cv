/* CVDoldur dilekçe formu (v9.6): form → canlı ön izleme → PDF / yazdır / metni kopyala.
 * Bilgiler yalnızca bu tarayıcıda işlenir ve saklanır (localStorage); sunucuya gönderilmez.
 * PDF kütüphanesi (jsPDF, MIT) ve yazı tipi (OFL) ilk PDF isteğinde yüklenir.
 */
(function () {
  'use strict';
  var C = window.DilekceCore;
  var root = document.querySelector('[data-dlk]');
  if (!C || !root) return;
  var type = root.getAttribute('data-dlk');
  var form = root.querySelector('form');
  var paper = root.querySelector('.dlk-paper');
  var noticeBox = root.querySelector('.dlk-notice');
  var msg = root.querySelector('.dlk-msg');
  var KEY = 'cvd-dilekce-' + type;
  var last = null;

  function localIso() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function values() {
    var f = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') f[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) f[el.name] = el.value; }
      else f[el.name] = el.value;
    });
    return f;
  }

  function restore() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (saved && Object.prototype.hasOwnProperty.call(saved, el.name)) {
        if (el.type === 'checkbox') el.checked = !!saved[el.name];
        else if (el.type === 'radio') el.checked = saved[el.name] === el.value;
        else el.value = saved[el.name];
      }
    });
    var t = form.elements.namedItem('tarih');
    if (t && !t.value) t.value = localIso();
  }

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(values())); } catch (e) { /* gizli sekme vb. */ }
    }, 300);
  }

  function toggle(f) {
    root.querySelectorAll('[data-show]').forEach(function (el) {
      var p = el.getAttribute('data-show').split('='), on = p[1].split('|').indexOf(String(f[p[0]] || '')) >= 0;
      el.hidden = !on;
      el.querySelectorAll('input,select,textarea').forEach(function (i) { i.disabled = !on; });
    });
  }

  function say(text, kind) {
    msg.textContent = text || '';
    msg.className = 'dlk-msg' + (kind ? ' dlk-' + kind : '');
  }

  function render() {
    var f = values();
    toggle(f);
    last = C.build(type, f);
    paper.innerHTML = last.doc ? C.toHtml(last.doc) : '<p class="dlk-empty">Formu doldurdukça dilekçeniz burada oluşur.</p>';
    var n = last.notice, h = '';
    if (n && type !== 'kidem') h = '<b>Bildirim süreniz:</b> ' + n.weeks + ' hafta (çalışma süreniz ' + n.service + ') · <b>Sözleşmenin sona ereceği tarih:</b> ' + n.end;
    if (last.warnings.length) h += (h ? '<br>' : '') + last.warnings.map(function (w) { return '⚠ ' + w.replace(/[<>&]/g, ''); }).join('<br>');
    noticeBox.innerHTML = h;
    noticeBox.hidden = !h;
    say('');
  }

  function check() {
    if (!last || last.errors.length) {
      say(last ? last.errors.join(' ') : 'Formu doldurun.', 'err');
      return false;
    }
    return true;
  }

  // ----- PDF -----
  var libPromise = null;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true; s.onload = res; s.onerror = function () { rej(new Error('yükleme')); };
      document.head.appendChild(s);
    });
  }
  function b64(buf) {
    var bytes = new Uint8Array(buf), out = '', step = 0x8000;
    for (var i = 0; i < bytes.length; i += step) out += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    return btoa(out);
  }
  function font(name) {
    return fetch('/dilekce/fonts/' + name).then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }).then(b64);
  }
  function lib() {
    if (!libPromise) {
      libPromise = Promise.all([
        window.jspdf ? Promise.resolve() : loadScript('/dilekce/jspdf.umd.min.js'),
        font('CVDoldurDilekceSerif-Regular.ttf'), font('CVDoldurDilekceSerif-Bold.ttf')
      ]).then(function (r) { return { JsPDF: window.jspdf.jsPDF, fonts: { regular: r[1], bold: r[2] } }; })
        .catch(function (e) { libPromise = null; throw e; });
    }
    return libPromise;
  }

  function pdf(btn) {
    render();
    if (!check()) return;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = 'PDF hazırlanıyor…';
    lib().then(function (L) {
      var doc = C.makePdf(L.JsPDF, last.doc, L.fonts);
      doc.save(C.fileName(last.doc));
      say('PDF indirildi. Yazdırıp imzaladıktan sonra iki nüsha olarak teslim edin.', 'ok');
    }).catch(function () {
      say('PDF hazırlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin ya da "Yazdır" ile kâğıda veya PDF\'e yazdırın.', 'err');
    }).then(function () { btn.disabled = false; btn.textContent = old; });
  }

  function print() {
    render();
    if (!check()) return;
    document.body.classList.add('dlk-printing');
    var done = function () { document.body.classList.remove('dlk-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  }

  function copy() {
    render();
    if (!check()) return;
    var text = C.toText(last.doc);
    var ok = function () { say('Metin kopyalandı. Word veya e-postaya yapıştırabilirsiniz.', 'ok'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(ok, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { say('Kopyalanamadı; metni ön izlemeden seçip kopyalayın.', 'err'); }
      document.body.removeChild(ta);
    }
  }

  function clear() {
    if (!window.confirm('Formdaki tüm bilgiler silinsin mi?')) return;
    try { localStorage.removeItem(KEY); } catch (e) { /* yok say */ }
    form.reset();
    var t = form.elements.namedItem('tarih');
    if (t) t.value = localIso();
    render();
    say('Form temizlendi; bu tarayıcıda kayıtlı bilgi kalmadı.', 'ok');
  }

  form.addEventListener('input', function () { render(); save(); });
  form.addEventListener('change', function () { render(); save(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'pdf') pdf(b);
    else if (a === 'print') print();
    else if (a === 'copy') copy();
    else if (a === 'clear') clear();
  });

  restore();
  render();
  root.classList.add('dlk-ready');
})();
