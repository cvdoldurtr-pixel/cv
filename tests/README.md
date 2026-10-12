# Testler

Sunucu fonksiyonları (ek kurulum gerekmez):

```bash
node tests/unit.mjs                          # PayTR tutar kontrolü, token, CV sanitize
node --import ./tests/register.mjs tests/fn.mjs   # ai-import ve paytr-callback (Netlify Blobs ve AI taklit edilir)
```

Tarayıcı testleri (Playwright gerekir: `npm i -D playwright && npx playwright install chromium`):

```bash
npm run build && npx vite preview --port 4173 &
node tests/e2e.mjs     # 56 senaryo: içe aktarma, şablonlar, mobil, başvuru takibi…
node tests/print.mjs   # yazdırma/PDF sayfa düzeni + filigran metin katmanı (poppler-utils: pdftotext, pdfinfo, pdfimages)
node tests/landing.mjs   # v9.2 ana sayfa: vitrin, ücretsiz araçlar, ödeme kapalıyken, telefon
node tests/templates.mjs # v9.3: 25 şablon × 5 senaryo (tam, İngilizce, boş alanlar, uzun CV, sıkı) — taşma, tek sayfa, PDF metni
node tests/contact.mjs   # v9.3 iletişim formu (Web3Forms isteği taklit edilir, e-posta gitmez)
```
