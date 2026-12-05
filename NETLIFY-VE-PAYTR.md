# Yayına alma: Upstash, Netlify ayarları ve PayTR kontrol listesi

## 0. Upstash Redis (v9.4'ten itibaren zorunlu, 5 dakika, ücretsiz)

Paket hakları, cihazlar ve ücretsiz günlük haklar Upstash Redis'te sayılır. Redis bilgileri girilmezse AI özellikleri "geçici olarak kapalı" der ve paket satışı kendiliğinden kapanır (kimseden para alınmaz, kimsenin hakkı düşmez).

1. https://console.upstash.com adresine gidin, Google hesabıyla giriş yapın (kart istemez).
2. **Create Database** → ad: `cvdoldur` → **Primary Region: AWS US-East (Ohio `us-east-2` ya da N. Virginia `us-east-1`)**. Netlify işlevleri ABD doğusunda çalışır; veritabanı yakın olursa yanıt hızlı olur. **Read Region eklemeyin** (her ek bölge yazma komutlarını çoğaltır).
3. Veritabanı açılınca **REST API** bölümünden iki değeri kopyalayın: `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN`. (Token gizlidir; kimseyle paylaşmayın, ekran görüntüsüne koymayın.)
4. Netlify → Site → **Environment variables** → ikisini de ekleyin.
5. **Deploys → Trigger deploy**.
6. Kontrol: `https://cvdoldur.com.tr/.netlify/functions/stats?key=ADMIN_KEY` sayfasında "Sayaç deposu (Upstash Redis): **bağlı**" yazmalı.

**Ücret:** Ücretsiz planda ayda 500 bin komut var. Bir AI işlemi yaklaşık 12–25 komut, bir ilan uyarlaması yaklaşık 75 komut harcar; başlangıç için fazlasıyla yeter. Upstash konsolunda aylık komut sayısı 400 bini geçerse kart ekleyip **Pay as you go**'ya geçin (100 bin komut 0,20 $; 1 milyon komut ≈ 2 $) ve **aylık bütçe sınırı** koyun (ör. 5 $). Bütçe dolarsa Upstash fatura kesmeye devam etmez, yavaşlatır. Ücretsiz planın sınırı aşıldığında ne yaptığını Upstash açıkça yazmıyor; satışlar başladıktan sonra Pay as you go + bütçe sınırı en güvenli yoldur.

## 1. Netlify ortam değişkenleri (Site settings → Environment variables)

| Değişken | Zorunlu | Açıklama |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | **Evet (yeni)** | Bölüm 0 |
| `ANTHROPIC_API_KEY` | Evet | AI özellikleri ve CV içe aktarma |
| `TOKEN_SECRET` | Evet | En az 16 karakter, rastgele. Erişim anahtarlarını, cihaz ve ilan özetlerini imzalar. **Değiştirirseniz mevcut alıcıların erişimi düşer** (sipariş koduyla geri yükleyebilirler). |
| `PAYTR_MERCHANT_ID` / `PAYTR_MERCHANT_KEY` / `PAYTR_MERCHANT_SALT` | Evet | PayTR panelinden |
| `PAYTR_TEST_MODE` | Evet | Testte `1`, **canlıda `0`**. Tam olarak bu iki değerden biri olmalı; boş ya da başka bir değerse satış kapanır. Test modunda açılan paketler 1 gün geçerlidir ve günde en fazla 10 ödeme denemesi yapılabilir (herkese açık test kartlarına karşı). |
| `SITE_URL` | Önerilir | `https://cvdoldur.com.tr` (ödeme dönüş adresleri için) |
| `ADMIN_KEY` | Önerilir | En az 12 karakter. İstatistik ve AI maliyeti: `/.netlify/functions/stats?key=...` |
| `RESEND_API_KEY` + `MAIL_FROM` | **Satıştan önce kurun** | Sipariş kodunu alıcıya e-postayla gönderir. Yoksa kod yalnızca ekranda görünür; tarayıcı verisini silen müşteri erişimini geri yüklemek için size yazmak zorunda kalır. |
| `AI_MODEL` | İsteğe bağlı | Varsayılan `claude-haiku-5-5`. Boş bırakın ya da bu değeri yazın. |
| `AI_TIMEOUT_MS` | İsteğe bağlı | AI çağrısının üst süresi (vars. 50000 = 50 sn; 5000–55000 arası) |
| `FREE_WRITE_PER_DAY`, `IMPORT_FREE_PER_DAY`, `FREE_ANALYSIS_PER_DAY` | İsteğe bağlı | IP başına ücretsiz günlük hak. Vars. 3 / 1 / 1 (`paketler.json`) |
| `FREE_WRITE_DAILY_CAP`, `FREE_IMPORT_DAILY_CAP`, `FREE_ANALYSIS_DAILY_CAP` | İsteğe bağlı | Site geneli ücretsiz günlük tavan. Vars. 150 / 30 / 50 |

**Eski sürümlerden kalan değişkenleri silin** (varsa): `FREE_AI_DAILY_CAP` (yeni varsayılan 150 yerine eski 400 tavanını geri getirir), `IMPORT_FREE_PER_DAY=2` (yeni varsayılan 1), `TAILOR_MODEL`, `IMPORT_MODEL`, `GENERATE_MODEL` (tanımlıysa o işlev eski modelde kalır; Haiku 4.5 yaklaşık 10 kat pahalıdır). Hangi modelin çalıştığını istatistik sayfasındaki AI tablosundan görebilirsiniz.

**Anthropic harcama güvencesi:** Anthropic Console'da kredi **otomatik yükleme (auto-reload) kapalı** kalsın; ön ödemeli kredide harcama bakiyeyi aşamaz. Console'daki **Limits** sayfasında aylık harcama sınırınızı görebilirsiniz. Kredi biterse AI yanıt vermez: paketli kullanıcının hakkı düşmez, ücretsiz kullanıcı "biraz sonra deneyin" görür. Bakiyeyi ve günlük AI maliyetini istatistik sayfasından izleyin.

Paket fiyatı veya hakları değişecekse yalnızca `paketler.json` düzenlenir, sonra `python3 build.py`. Hakları **düşürürseniz** `sozlesmeSurumu` değerini artırın (satılmış paketler satın alma anındaki haklarla çalışmaya devam eder).

Yayından önce: `npm ci && npm run typecheck && npm run build && python3 build.py && python3 kontrol.py`

> Satış ancak PayTR bilgileri, `TOKEN_SECRET` ve Upstash bilgileri birlikte girildiğinde açılır; eksikse paket penceresinde "Paket satışı çok yakında açılıyor" yazar ve ATS Sade ile ücretsiz indirme önerilir. Kontrol: `https://cvdoldur.com.tr/.netlify/functions/paytr-token` adresi `{"enabled":true}` göstermeli.

## 2. PayTR kontrol listesi

**Bildirim URL'si** (PayTR panelinde tanımlı olmalı):
`https://cvdoldur.com.tr/.netlify/functions/paytr-callback`

1. **Bildirimde `payment_amount` alanı geliyor mu?** Kod önce `payment_amount`a, yoksa `total_amount`a bakar; sipariş tutarından az ise erişim vermez.
2. **`total_amount` kuruş cinsinden ve taksit farkı dahil mi?** (Kod: tahsil edilen ≥ sipariş tutarı ise kabul.)
3. **iFrame API**; ödeme sonrası `merchant_ok_url` = `https://cvdoldur.com.tr/?odeme=ok&oid=...` (sipariş kodu açılışta adres çubuğundan silinir).
4. **`user_phone` ve `user_address`** sabit gönderiliyor (`05000000000`, `Türkiye`). PayTR gerçek telefon/adres isterse ödeme penceresine alan eklenmeli.
5. **Taksit**: kapalı (`no_installment=1`, tek çekim). Sözleşmede "ödeme ekranında ek ücret yoktur" yazdığı için taksit (vade farkı) açılmamalı.
6. **Dijital hizmet / cayma hakkı**: ödeme öncesinde iki ayrı onay kutusu var (sözleşmeler + m.15/1-ğ cayma istisnası); onay zamanı, IP ve sözleşme sürümü siparişe kaydedilir. PayTR ek metin istiyor mu?
7. Test kartıyla **test modunda** ödeme → panelde "bildirim başarılı" → sitede paket aktif. Sonra Canlı Mod ve `PAYTR_TEST_MODE=0`.
8. İade PayTR panelinden yapılırsa sitedeki erişim otomatik kapanmaz (süreyle biter).

## 3. Yayın sonrası kontrol (test modunda, gerçek kartla değil)

- [ ] `stats?key=ADMIN_KEY` → "Upstash Redis: **bağlı**", "PayTR: **TEST MODU**", "Sipariş e-postası: **açık**"
- [ ] `paytr-token` → `{"enabled":true,"test":true}` (canlıya geçince `"test":false`)
- [ ] Ücretsiz: İlan adımında "Ücretsiz uyum analizi" skor veriyor; ikinci analiz aynı gün "yarın yenilenir" diyor
- [ ] "Mevcut CV'mi yükle" → 2 sayfalık uzun bir PDF CV → bilgiler forma doluyor (süre ölçün; 40 sn'yi geçiyorsa bana yazın — sınır 50 sn)
- [ ] Test kartıyla Başlangıç (59 TL) satın al → iki onay kutusu işaretlenmeden "Öde" açılmıyor → ödeme penceresinde sipariş kodu görünüyor → ödeme → paket aktif (test paketi 1 gün geçerli; canlıda 7 gün)
- [ ] Ödeme e-postası geldi mi (sipariş kodu yazıyor mu)?
- [ ] Menü → "Paketim": paket, bitiş tarihi, kalan haklar (8 uyarlama / 40 yazım / 3 içe aktarma), sipariş kodu
- [ ] "İlana göre uyarla" → kalan uyarlama 7'ye iniyor; aynı ilanla tekrar basınca yeni hak sayılıyor (beklenen)
- [ ] Başka bir tarayıcıda "Satın alımı geri yükle" (sipariş kodu + e-posta) → paket açılıyor; 4. cihazda en eski cihaz kapanıyor
- [ ] `stats` sayfasında AI tablosu `claude-haiku-5-5` gösteriyor ve tahmini $ tutarı küçük
- [ ] Ön yazı ekleyip PDF al → ön yazı 2. sayfada
