# Testler

Sunucu fonksiyonları (ek kurulum gerekmez):

```bash
node tests/unit.mjs                          # PayTR tutar kontrolü, token, CV sanitize
node --import ./tests/register.mjs tests/fn.mjs   # ai-import ve paytr-callback (Netlify Blobs ve AI taklit edilir)
node tests/dilekce.mjs                       # v9.6 dilekçe metinleri, bildirim süreleri, TCKN/IBAN, PDF (pdftotext varsa Türkçe karakter) ve sayfalar
```

v9.6 dilekçe formu arayüzü (jsdom gerekir: `npm i -D jsdom`; tarayıcı açmaz):

```bash
node tests/dilekce-ui.cjs   # 27 kontrol: ön izleme, koşullu alanlar, uyarılar, PDF indirme, yazdır, tarayıcıda saklama/geri yükleme
```

v9.4 paket hakları, cihazlar ve ödeme (gerçek `redis-server` gerekir: `apt install redis-server`; Upstash REST taklit edilir):

```bash
node --import ./tests/register.mjs tests/quota.mjs     # 97 kontrol: eşzamanlılık, iade, kira, zaman aşımı, cihaz, geri yükleme, onay kaydı
node --import ./tests/register.mjs tests/maliyet.mjs   # paket başına en kötü AI maliyeti (Markdown tablo yazar)
```

Tarayıcı testleri (Playwright gerekir: `npm i -D playwright && npx playwright install chromium`):

```bash
npm run build && npx vite preview --port 4173 &
node tests/e2e.mjs     # 56 senaryo: içe aktarma, şablonlar, mobil, başvuru takibi…
node tests/print.mjs   # yazdırma/PDF sayfa düzeni + filigran metin katmanı (poppler-utils: pdftotext, pdfinfo, pdfimages)
node tests/landing.mjs   # v9.2 ana sayfa: vitrin, ücretsiz araçlar, ödeme kapalıyken, telefon
node tests/templates.mjs # v9.3: 25 şablon × 5 senaryo (tam, İngilizce, boş alanlar, uzun CV, sıkı) — taşma, tek sayfa, PDF metni
node tests/contact.mjs   # v9.3 iletişim formu (Web3Forms isteği taklit edilir, e-posta gitmez)
node tests/paket.mjs     # v9.4 paket arayüzü: fiyatlar, iki onay kutusu, ücretsiz analiz, kalan hak, eksik bölüm, hak bitti, cihaz/geri yükleme
```
