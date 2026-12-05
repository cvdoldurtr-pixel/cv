# CVDoldur v9.4.0 — Paketler, AI hakları ve güvenlik (satışa hazır sürüm)

7 yapay zekâ ile yapılan istişarenin ve iki eleştiri turunun (GPT, DeepSeek) sonucu. Amaç: zarar etmeyen, her sayfada aynı yazan, yönetmeliğe uygun ve kötüye kullanılamayan bir paket sistemi.

> **Yayından önce zorunlu:** Upstash Redis kurulup `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN` Netlify'a girilmeden bu sürüm yayınlanırsa AI özellikleri "geçici olarak kapalı" der ve paket satışı kendiliğinden kapanır (güvenli kapanış). Adımlar: `NETLIFY-VE-PAYTR.md`.

## Paketler (tek seferlik, KDV dâhil, otomatik yenileme yok)

| | Ücretsiz | Başlangıç | Pro | İşletme |
|---|---|---|---|---|
| Fiyat | 0 | **59 TL** | **149 TL** | **499 TL** |
| Süre | süresiz | 7 gün | 30 gün | 30 gün |
| İlana özel CV uyarlaması | günde 1 uyum analizi | 8 | 30 | 100 |
| AI yazım (özet, madde, ön yazı) | günde 3 | 40 | 150 | 500 |
| CV içe aktarma | günde 1 | 3 | 10 | 40 |
| CV profili | 1 | 3 | 10 | 40 |
| Filigransız PDF | ATS Sade (sınırsız) | 25 şablon | 25 şablon | 25 şablon |
| Başkaları için CV hazırlama | — | — | — | ✓ |

- Paket hakları **paket süresi boyunca toplamdır**, her gün sıfırlanmaz. Önceki model günde 24 / 60 / 200 AI hakkı veriyordu (Pro+ 30 günde 6.000 çağrıya kadar); en kötü durumda AI maliyeti paket fiyatını aşabiliyordu. Fiyatlar aynı kaldı; "Pro+" adı "İşletme" oldu.
- Ücretsiz kullanıcılar için site geneli günlük tavan: 150 yazım, 30 içe aktarma, 50 uyum analizi (maliyet kalkanı).
- Satın alma anındaki haklar siparişe kopyalanır: paketler sonradan değişse bile satılmış paket aynen çalışır.

## Haklar nasıl sayılır

- **1 ilan uyarlaması** = aynı ilan için uyum değerlendirmesi + başarı maddeleri + ön yazı ve mülakat soruları (üç bölüm paralel hazırlanır).
- Hiçbir bölüm hazırlanamazsa hak düşmez. Bir bölüm eksik kalırsa "Eksik bölümleri tekrar dene (hak düşmez)" düğmesiyle aynı ilan için 24 saat içinde ücretsiz yeniden denenir. Bu düğme sunucuda "yalnızca ücretsiz deneme" olarak işaretlidir: 24 saat geçmişse ya da bölüm hakkı kesinleşmişse yeni hak düşmez, düğme kalkar ve nedeni yazılır.
- AI yazım ve içe aktarma başarısız olursa hak düşmez.
- **Yarıda kalan işlem (yeni):** Her ayrılan hak bir "kira" taşır. Sunucu işlevi zaman aşımı ya da çökme yüzünden yarıda kesilirse kira 75 sn sonra dolar ve hak kendiliğinden geri gelir. Aynı bölüm hâlâ hazırlanırken tekrar istenirse ikinci hak düşülmez ("1-2 dakika sonra tekrar deneyin" mesajı).
- **AI üst süresi (yeni):** AI çağrısı 50 sn'de kesilir (Netlify işlevi 60 sn'de durur); hak iade edilir. Süre aşımında Anthropic çağrıyı faturalamış olabileceği için bu iade, okunamayan yanıtlarla aynı paket başına 5 iade sınırına dahildir.
- **Kötüye kullanım kalkanı:** AI yanıtı okunamaz, yarım ya da boş gelirse veya süre sınırını aşarsa hak iade edilir; bu tür iade paket başına 5 kez ile sınırlı (ilan metnine gizli talimat yazıp bilerek bozuk yanıt ürettirerek sınırsız maliyet çıkarılamasın). Sınır sözleşmede ve ekranda yazıyor. Ücretsiz katmanda bu tür iade yok; ücretsiz kullanıcıya "bu deneme bugünkü ücretsiz hakkınızdan sayıldı" denir.

## Cihaz ve erişim güvenliği

| Konu | Önce | Sonra |
|---|---|---|
| Ödeme sonrası erişim anahtarı | Sipariş kodunu bilen herkes alabiliyordu | Yalnızca ödemeyi yapan tarayıcı (ilk sahiplenen) alır; diğerleri "geri yükle" ile e-posta doğrulayarak girer |
| Aynı anda cihaz | sınırsız | En fazla **3 cihaz**; yeni cihaz eklenince en uzun süredir kullanılmayan kapanır |
| Geri yükleme | IP başına saatte 8 deneme (sayaç eşzamanlı isteklerde aşılabiliyordu); sipariş başına sınır yoktu | Sipariş başına günde 5, IP başına saatte 8 deneme (atomik sayaç) |
| Sipariş kodu adres çubuğunda | geçmişte kalıyordu | Açılışta adres çubuğundan ve geçmişten silinir |
| Cihaz kimliği | — | Tarayıcıda rastgele kimlik; sunucuda yalnızca şifreli özeti (gizlilik ve KVKK metinlerinde yazıyor) |

## Ödeme ve sözleşme (Mesafeli Sözleşmeler Yönetmeliği)

- Fiyatların altında **"KDV dâhil"** (paket penceresi, ana sayfa, 16 rehber sayfası, sözleşme). Ödeme **tek çekim** (taksit kapalı): taksitte vade farkı müşteriye yansıyabiliyordu, sözleşme ise "ek ücret yoktur" diyor.
- Ödeme penceresinde **iki ayrı, işaretsiz onay kutusu**: (1) Ön Bilgilendirme + Mesafeli Satış + Kullanım Şartları + İptal/İade; (2) anında ifa edilen dijital hizmette cayma hakkı istisnası (m.15/1-ğ). İkisi de işaretlenmeden "Öde" düğmesi açılmaz; sunucu da ikisini ayrıca denetler.
- Onay kaydı siparişe yazılır: zaman, IP, sözleşme sürümü (**2**), cayma onayı.
- Kullanım Şartları'na "2.1 Hakların işleyişi" ve "2.2 Kişisel ve ticari kullanım" eklendi; Mesafeli Satış Sözleşmesi paket haklarını birebir listeler.
- Aktif paketi olan biri yeni paket alırsa uyarılır: yeni paketin hakları ve süresi geçerli olur, iki paketin hakları birleşmez.

## Bağımsız denetim sonrası düzeltmeler

Çalışmayı görmemiş ayrı bir denetçi kodu baştan inceledi; doğrulanan bulgular düzeltildi ve her biri teste bağlandı:

| Bulgu | Düzeltme |
|---|---|
| `PAYTR_TEST_MODE` boş kalırsa site test modunda çalışıyor, test kartıyla ödenen sipariş gerçek paket açıyordu | Değer tam olarak `0` ya da `1` olmalı; başka her durumda satış kapanır. Canlı modda gelen test ödemesi bildirimi erişim açmaz (`test_rejected`). Test modunda: paketler 1 gün geçerli, site geneli günde en fazla 10 ödeme denemesi |
| Ödemeden sonra sekme kapanır/yenilenirse sipariş kodu kayboluyor, paket kimseye açılmıyordu | Sipariş kodu ödeme penceresinde hemen gösteriliyor ve tarayıcıda saklanıyor; uygulama açılınca ilk 45 dakika kaldığı yerden yokluyor, sonra 7 güne kadar her açılışta bir kez kontrol ediyor |
| Sipariş e-postası gönderilemezse bir daha denenmiyordu | Gönderilemezse işaret kalkıyor, sonraki bildirimde yeniden deneniyor; başarıdan sonra tekrar gönderilmiyor |
| "Eksik bölümleri tekrar dene (hak düşmez)" bazı durumlarda yeni hak düşebiliyordu | Sunucu bu istekle asla yeni hak düşmüyor (yukarıda) |
| Bir satın almadan sonra açılan her paket penceresi eski ödeme çerçevesini gösteriyordu; onay kutuları işaretli kalıyordu | Her satış penceresi temiz açılıyor, iki onay her satın almada yeniden isteniyor |
| Ücretsiz kullanıcıya "bu pakette çok sayıda başarısız deneme" deniyordu | Ücretsize uygun mesaj |
| Boş madde sonucu ve boş içe aktarma başarılı sayılıp hak düşüyordu | Başarı sayılmıyor, hak iade, bölüm yeniden denenebilir |
| Herkese açık sayaç uç noktasına "paid" gönderilerek satış sayısı şişirilebiliyordu | Satış/iade sayaçlarını yalnızca sunucu artırabiliyor |
| Ödeme bildirimi siparişi önbellekten okuyabiliyordu | Güçlü okuma; ödenmiş sipariş bir daha değişmiyor |
| Gizlilik/KVKK metninde saklama süreleri koddan farklıydı, Upstash hizmet sağlayıcı olarak yazmıyordu | Metinler düzeltildi (paket bitiminden sonra 7 gün; ücretsiz sayaçlar 2 gün; Upstash yurt dışı aktarım listesinde) |
| Seri isteklerle Upstash komut bütçesi tüketilebilirdi | AI, durum, geri yükleme, ödeme ve sayaç uç noktalarında Redis harcamayan bellek içi hız kısıcı |
| Kira süresi ortam değişkeniyle canlıda kısaltılabiliyordu | Canlıda en az 75 sn; kısaltma yalnızca testte |

Aynı denetçi düzeltmeleri ikinci kez inceledi; para güvenliğinde gerileme bulmadı. Kalan küçük noktalar da düzeltildi:
- İptal-İade sayfası, ana sayfa ve uyarlama paneli iade sınırını (okunamayan ya da süre aşan yanıtta paket başına 5) açıkça yazıyor.
- E-postadaki "geri yükle" bağlantısı, yarım kalmış bir ödeme kaydı varken de çalışıyor.
- Aynı siparişte önce "başarısız" sonra "başarılı" bildirimi gelirse ödeyen tarayıcı paketi yine sahipleniyor; PayTR çerçevesi ödeme sonucunu ana pencereye hemen bildiriyor.
- Birden çok eksik bölümden yalnızca ücretsiz denemesi kapanan düğmeden düşüyor.
- Ödeme isteği kısıldığında "satış yakında açılıyor" yerine "birkaç saniye sonra deneyin" görünüyor.
- Sipariş e-postası gönderimi 8 sn'de kesiliyor; takılan gönderim bir sonraki bildirimde yeniden deneniyor.

## Altyapı

- **Upstash Redis:** Paket hakları, cihazlar ve ücretsiz günlük haklar atomik Lua betikleriyle sayılır. Neden: Netlify Blobs sayaç için uygun değil (Netlify'ın kendi kuralı); 20 eşzamanlı istekte 1 kalan hak varsa yalnızca 1'i geçer (test edildi). Redis'e ulaşılamazsa AI çalışmaz ve kimseden hak düşmez (güvenli kapanış).
- **Token sayacı Redis'te:** yönetici panelindeki günlük AI maliyet tablosu artık eşzamanlı çağrılarda sayı kaybetmiyor.
- **Model:** varsayılan Claude Haiku 5.5 (`claude-haiku-5-5`), "düşünme" kapalı; yeni tokenizer için çıktı sınırları ×1,35.
- **Tek kaynak:** `paketler.json` → `python3 build.py` → uygulama, sunucu (`_plans.mjs`), sözleşmeler ve 16 SEO sayfasındaki fiyat kutuları. `kontrol.py` eski ifadeler (Pro+, günlük 24 hak) ve uyuşmazlık arar.

## Arayüz

- Ücretsiz kullanıcı ilan adımında **"Ücretsiz uyum analizi"** yapar (skor, dürüst değerlendirme, eksik terimler); tam uyarlama için "Paketi seç · 8 ilan uyarlaması ₺59".
- Paketli kullanıcı kalan haklarını görür; menüde **"Paketim"** (paket, bitiş tarihi, kalan haklar, sipariş kodu kopyalama).
- Hak bitince "Paketinizdeki … hakkı bitti" penceresi bir üst paketi önerir.
- Paket başka cihazda açıldığı için bu cihazda kapanırsa geri yükleme penceresi sipariş koduyla dolu açılır.
- Sunucu zamanında yanıt veremezse anlaşılır mesaj (paketliye "hakkınız düşmez").
- **Zarif şablonu (ATS düzeltmesi):** adın harf aralığı 0.12em → 0.08em. Geniş aralık PDF metninde adı "E L İ F YI L D I R I M" diye bölüyordu; artık "ELİF YILDIRIM" okunuyor.

## Maliyet (en kötü durum, hesapla doğrulandı)

Varsayımlar: 1 USD = 50,90 TL; PayTR %3; KDV %20; her hak sonuna kadar ve her yanıt çıktı sınırına kadar kullanılır; ayrıca paket başına 5 iade.

| Paket | Net gelir | En kötü AI maliyeti (Haiku 5.5) | Oran |
|---|---|---|---|
| Başlangıç 59 TL | 47,40 TL | 4,60 TL | %9,7 |
| Pro 149 TL | 119,70 TL | 14,63 TL | %12,2 |
| İşletme 499 TL | 400,86 TL | 47,88 TL | %11,9 |

Ücretsiz katmanın en kötü maliyeti (tüm günlük tavanlar dolarsa): 12,66 TL/gün. Gerçek kullanımda paketlerin çoğu sonuna kadar kullanılmaz; bu tablo üst sınırdır.
**Haiku 4.5'e geri dönülürse** aynı oranlar %73–92 olur: 4.5 yalnızca acil durum içindir.

## Testler

| Test | Sonuç |
|---|---|
| `tests/quota.mjs` (gerçek Redis üzerinde) | 115/115 — eşzamanlılık, iade, kira, zaman aşımı, cihaz, geri yükleme, ödeme onayı, test modu, mükerrer bildirim ve e-posta, sayaç güvenliği, ücretsiz deneme düğmesi, veri saklamama |
| `tests/paket.mjs` (yeni, gerçek Chrome) | 83/83 — fiyatlar, iki onay, sipariş kodu, yarıda kalan ve çerçeveden bildirilen ödeme, geri yükleme bağlantısı, ödeme kısıtlaması, temiz yeniden açılan pencere, ücretsiz analiz, kalan hak, eksik bölüm, hak bitti, cihaz/geri yükleme, yasal sayfalar, telefon genişliği |
| `tests/e2e.mjs` | 56/56 |
| `tests/landing.mjs`, `tests/contact.mjs`, `tests/print.mjs` | geçti |
| `tests/templates.mjs` | 1320/1320 (25 şablon × 5 senaryo) |
| `tests/unit.mjs`, `tests/fn.mjs`, `kontrol.py` | geçti / TEMİZ |

**Yeni dosyalar:** `paketler.json`, `plans.py`, `netlify/functions/_plans.mjs` (üretilir), `_redis.mjs`, `_quota.mjs`, `_aigate.mjs`, `src/utils/plans.ts`, `tests/quota.mjs`, `tests/redis-harness.mjs`, `tests/maliyet.mjs`, `tests/paket.mjs`

**Değişen dosyalar:** `build.py`, `legal.py`, `siteshell.py`, `kontrol.py`, `tsconfig.json`, `netlify/functions/_lib.mjs`, `_import.mjs`, `ai-generate.mjs`, `ai-tailor.mjs`, `ai-import.mjs`, `premium-status.mjs`, `restore-access.mjs`, `paytr-token.mjs`, `paytr-callback.mjs`, `stats.mjs`, `track.mjs`, `src/utils/premium.ts`, `aiApi.ts`, `importCv.ts`, `src/components/PremiumGate.tsx`, `Landing.tsx`, `Header.tsx`, `ImportModal.tsx`, `forms/TailorPanel.tsx`, `templates/ConfigTemplate.tsx`, yasal sayfalar ve 16 rehber sayfası (üretildi), `tests/fn.mjs`, `tests/landing.mjs`, `tests/contact.mjs`, `tests/fakeblobs.mjs`, `package.json`

---

# CVDoldur v9.3.3 — AI modeli tek ayardan seçiliyor, ödeme penceresi genişledi

## AI modeli: Netlify'da tek değişken
Üç AI işlevi (yazım, ilana uyarlama, CV içe aktarma) artık modeli aynı yerden okuyor. Önceden `ai-generate.mjs` içinde model sabit yazılıydı; Netlify'dan değiştirilemiyordu.

| Netlify değişkeni | Etkisi |
|---|---|
| `AI_MODEL` | Üç işlevin modelini birden seçer. Örnek: `claude-haiku-5-5` |
| `GENERATE_MODEL` / `TAILOR_MODEL` / `IMPORT_MODEL` | Yalnızca o işlevi ayrıca değiştirmek için (isteğe bağlı) |
| Hiçbiri yok | Eskisi gibi `claude-haiku-4-5-20251001` |

Kod tek başına hiçbir şeyi değiştirmez: değişken eklenmedikçe site Haiku 4.5 ile çalışmaya devam eder. Geri dönmek için değişkeni silip yeniden yayınlamak yeterli.

Fiyat (Anthropic, 1M token): Haiku 4.5 girdi $1 / çıktı $5; Haiku 5.5 girdi $0,10 / çıktı $0,50 (100 bin token altı istemler).

## Ödeme penceresi genişledi
PayTR ödeme adımında pencere 448 px'ten 576 px'e çıktı (`max-w-md` → `max-w-xl`). Bankanın 3D doğrulama sayfası dar pencerede yatay kaydırma çubuğu açıyordu. Paket seçim ekranı eskisi gibi dar.

**Değişen dosyalar:** `netlify/functions/_lib.mjs`, `ai-generate.mjs`, `ai-tailor.mjs`, `ai-import.mjs`, `src/components/PremiumGate.tsx`, `package.json`

**Denendi:** model seçimi 4 durumda (değişken yok / AI_MODEL / AI_MODEL + işleve özel), `tests/unit.mjs` ve `tests/fn.mjs` geçti. Haiku 5.5'in Türkçe CV çıktısı bu ortamda denenmedi (API anahtarı burada yok); canlıda elle denenmeli.

---

# CVDoldur v9.3.2 — Satıcı bilgileri güncellendi (vergi levhası)

AKO Dijital artık Dörtyol Vergi Dairesi'ne kayıtlı bir şahıs işletmesi. Sitedeki satıcı bilgileri buna göre düzeltildi. PayTR Canlı Mod başvurusunda bu bilgilerin doğru görünmesi gerekiyor.

| Alan | Önce | Sonra |
|---|---|---|
| Ünvan | Hüseyin OLGUN (bireysel satıcı) | Hüseyin OLGUN |
| Vergi | Vergi levhası bulunmamaktadır (bireysel satıcı) | Dörtyol Vergi Dairesi – 6410172700 |
| Adres | Cumhuriyet Mahallesi Sondurak Caddesi Kömür Sokak No: 2, Payas / Hatay | Cumhuriyet Mah. Kömür Sk. No: 2 İç Kapı No: 1, Payas / Hatay |

Adres, vergi levhasındaki iş yeri adresiyle birebir aynı olacak şekilde düzeltildi.

**Yeniden üretilen sayfalar:** `mesafeli-satis-sozlesmesi.html`, `kvkk-aydinlatma-metni.html`, `gizlilik-politikasi.html`, `iletisim.html`

Kodda başka değişiklik yok. Ödeme altyapısı (PayTR iFrame API) 9.3.1'deki haliyle duruyor; ödemenin açılması yalnızca Netlify ortam değişkenleriyle yapıldı.

---

# CVDoldur v9.3.1 — Hız ve erişilebilirlik düzeltmeleri (Lighthouse ölçümüyle)

Ölçüm: Lighthouse 12, telefon ayarı (yavaş 4G, 4 kat yavaş işlemci), yerel derleme.

| Sayfa | Önce (perf / erişilebilirlik) | Sonra |
|---|---|---|
| Ana sayfa | 67 / 95 (ana iş parçacığı 2,95 sn bloke) | **97 / 100** (50 ms) |
| İletişim | 100 / 88 | **100 / 100** |
| Meslek sayfaları (ör. Muhasebeci) | 100 / 88 | **100 / 100** |
| CV Şablonları | 100 / 93 | **100 / 100** |

| Düzeltme | Neden |
|---|---|
| **Vitrin sayacı tüm desteyi yeniden çiziyordu** | Kalite skoru 0→97 sayarken her karede 4 CV'nin tamamı yeniden çiziliyordu (yaklaşık 80 kez). Sayaç kendi küçük bileşenine alındı, CV kağıtları yalnız şablon değişince çiziliyor. Telefonda sayfa açılırken donma bitti. |
| **Rehber sayfalarındaki fiyat kutusu** | Ücretli paket düğmelerinin yazısı düğme rengiyle aynıydı (koyu yeşil üstüne yeşil, okunmuyordu) ve özellik listesi 16 px'e büyüyüp kelime kelime kırılıyordu. 16 sayfada düzeldi. |
| Renk kontrastı | Ana düğme, "Ücretsiz" rozeti, "EN POPÜLER" etiketi, telefon alt çubuğu, "Nasıl Çalışır" numaraları, karakter sayacı WCAG eşiğine çekildi. |
| Başlık sırası | Alt bilgi başlıkları h4 → h3 (ekran okuyucular için doğru sıra). |
| Kırıntı bağlantıları | Altı çizili (yalnız renkle ayırt edilmiyordu). |

---

# CVDoldur v9.3.0 — 25 profesyonel şablon, yeni iletişim sayfası

## Şablonlar: 5 → 25
| Aile | Şablonlar |
|---|---|
| Tek sütun, ATS dostu | ATS Sade (ücretsiz), Modern, Klasik, Minimal, Kurumsal, Yönetici, Akademik, Kompakt, Zarif, Net |
| Renkli üst bant | Lacivert Bant, Gece, Bordo, Okyanus |
| İki sütun | Yan Sütun, Antrasit, Orman, Açık Kenar, Mor, Sağ Panel (içerik solda), Danışman (sağ panel) |
| Özel düzen | Zaman Çizgisi, Rota (tarihler solda), Portre (ortada fotoğraf), Geleneksel (Türkiye usulü kişisel bilgiler tablosu, vesikalık fotoğraf sağda) |

| Yenilik | Ayrıntı |
|---|---|
| **Tek motor, tek katalog** | Yeni 20 şablon tek bir şablon motorundan (`ConfigTemplate`) stil tanımlarıyla çizilir: 8 düzen ailesi, 8 başlık stili, 5 madde işareti, 5 yetenek gösterimi (metin, etiket, çubuk, nokta, sütun). Katalog `src/utils/templates.ts`: ad, açıklama, filtre etiketi, ATS uyumu, varsayılan renk ve ücretsiz olup olmadığı tek yerde. Yeni şablon = bir katalog satırı + bir stil tanımı. |
| **Şablon galerisi** | Filtreler (Tümü, ATS uyumlu, Fotoğraflı, İki sütun, Renkli, Sade; yanlarında sayı). Küçük resimler kullanıcının kendi CV'siyle canlı çizilir (CV boşsa örnek CV). Her kartta ATS rozeti ve kısa açıklama. Seçilen şablonun kendi rengi uygulanır; renk paleti 14 renk. |
| **Yazı tipleri** | Lora, Montserrat, Source Sans 3 yalnızca o şablon seçilince yüklenir (Türkçe karakter destekli). PDF/yazdırma yazı tipleri yüklenene kadar bekler (en fazla 2,5 sn). |
| **Baskıda kusursuz** | Renk tonları yarı saydam değil düz renk: "arka plan grafikleri" kapalıyken de doğru basılır. Bölümler sayfa sonunda bölünmez; uzun CV'de hiçbir madde kaybolmaz, boş sayfa çıkmaz. |
| **Türkçe büyük harf** | Büyük harfli ad tasarımlarında İngilizce CV'de bile "ELİF" (ELIF değil). |
| Ana sayfa | Vitrin artık yeni şablonlardan seçiliyor (ATS Sade, Lacivert Bant, Antrasit, Zarif). Sayılar tek kaynaktan: "25 profesyonel şablon". |
| Ödeme | Ücretsiz yalnızca ATS Sade (değişmedi); diğer 24 şablon pakette filigransız. |

## İletişim sayfası
| Değişiklik | Neden |
|---|---|
| **Web3Forms formu korundu, yenilendi** | Konu düğmeleri (Destek, Sipariş / ödeme, İade, Öneri veya hata, Kurumsal, KVKK talebi). Sipariş/İade seçilince "Sipariş kodu" alanı açılır. Gelen e-postanın konusu `CVDoldur · Konu · Ad Soyad`, "Yanıtla" doğrudan kullanıcıya gider. |
| Gönderim sonrası | Teşekkür paneli ("Yanıtımızı … adresine göndereceğiz"). Hata/bağlantı kopması/15 sn zaman aşımında mesaj silinmez, e-posta adresi gösterilir. Bot tuzağı korunur. |
| **Önce bunlara bakın** | Paketim görünmüyor (geri yükleme penceresini açar), SSS, İptal ve iade, Kişisel veriler. Sık gelen 4 soru sayfanın altında açılır kapanır. |
| Bağlantıyla konu seçimi | `/iletisim?konu=iade` · `odeme` · `kurumsal` · `kvkk` · `oneri` |
| **Satıcı bilgileri** | Sayfanın en altında, küçük ve sade bir "Satıcı ve veri sorumlusu bilgileri" bloğu. 6563 sayılı Kanun ve KVKK gereği satış yapan sitede bulunması gerekir; şirket/vergi kaydı yapılınca yalnızca `legal.py` içindeki `SELLER` güncellenir, `python3 build.py`. |

## Testler (hepsi geçti)
- `tests/templates.mjs` (yeni) **1320/1320**: 25 şablon × 5 senaryo (tam CV, İngilizce, boş alanlar, uzun CV, sıkı yoğunluk). Hata yok, sayfa dışına taşma/kırpılmış metin yok, tüm içerik görünür, boş başlık yok, İngilizce başlıklar, zengin CV tek sayfa, uzun CV'de madde kaybı/boş sayfa yok, PDF metni ATS'ye okunur, filigran metne karışmıyor.
- `tests/contact.mjs` (yeni) 61/61: konu/sipariş alanı, `?konu=`, geçersiz form gönderilmez, başarılı gönderim verisi, 400/500/bağlantı hatası, bot tuzağı, telefon düzeni.
- `tests/e2e.mjs` 56/56, `tests/landing.mjs`, `tests/print.mjs`, `tests/unit.mjs`, `tests/fn.mjs`, `python3 kontrol.py` temiz.

---

# CVDoldur v9.2.0 — Canlı vitrin, ücretsiz araçlar, temiz PDF metni

## Ana sayfa
| Yenilik | Ayrıntı |
|---|---|
| **Canlı CV vitrini** | Sabit görsel yerine gerçek şablonlarla (ATS Sade, Modern, Yan Sütun, Klasik) çizilmiş 4 CV'lik deste. Fareyle üzerine gelince yelpaze gibi açılır, öndeki CV düzelir, imleci 3B eğim ve ışık yansımasıyla izler. Birkaç saniyede bir sıradaki şablon öne gelir; şablon düğmeleriyle seçilir, "… şablonuyla başla" editörü o şablonla açar. Telefonda da görünür (eskiden yalnız masaüstündeydi). |
| **Gerçek sayılar** | Kartlardaki kalite skoru (97) ve ilan uyumu (%94, eksik: muhtasar) örnek CV üzerinde uygulamanın kendi hesaplamasıyla çıkar; uydurma değildir ve "kurgusal örnek" notu vardır. |
| **Ücretsiz araçlar (kayıtsız, AI'sız, metin hiçbir yere gitmez)** | **İlan Röntgeni**: ilandaki deneyim yılı, eğitim, ehliyet sınıfı, SRC, psikoteknik, askerlik, dil, KPSS/YDS, programlar (Logo, Mikro, SAP, AutoCAD…), vardiya/hafta sonu, şehir ve anahtar kelimeleri ayıklar; "Bu ilana göre CV'mi hazırla" ilanı editöre aktarır (CV doluysa doğrudan İlan adımı). **Madde Güçlendirici**: başarı maddesini puanlar, eksikleri ve konuya uygun güçlü fiilleri gösterir. **E-posta Kontrolü**: takma ad, takım yılı (1907/1905/1903), doğum yılı gibi işaretleri yakalar; Aslan, Kaplan, Melek gibi gerçek ad/soyadları yanlışlıkla işaretlemez. |
| Karşılaştırma tablosu | "Birçok CV sitesinden farkı": PDF, ödeme, kayıt, Türkiye'ye özel alanlar, verinin durduğu yer (rakip adı verilmeden). |
| Hero metni | "CV'nizi yalnızca oluşturmayın, başvuracağınız işe göre hazırlayın." Güven satırı madde işaretli: kayıt yok, ATS Sade ücretsiz, abonelik yok, CV tarayıcıda. |
| Fiyat kartları | Her pakete "kimin için" satırı; "1 uyarlama = 3 hak" gibi teknik ifadeler kaldırıldı, günlük sınırlar tek bir adil kullanım notunda. |
| Telefonda alt çağrı çubuğu | Hero ekrandan çıkınca "Ücretsiz CV Oluştur / CV'mi yükle". |
| Tablet düzeni | 1024–1279 px arası menü ve hero taşıyordu (yatay kaydırma); artık bu aralıkta tek sütun + menü düğmesi. |

## Uygulama
| Değişiklik | Neden |
|---|---|
| **Filigran resim olarak basılıyor** | Eski filigran yazısı PDF'in metin katmanına giriyordu; ATS, CV'nin sonunda "C V D o l d u r …" gibi dağınık harfler okuyordu. Artık metin tertemiz; filigran "arka plan grafikleri" kapalıyken de basılıyor. |
| **İlan eşleştirme Türkçe eklere duyarlı** | "mutabakatları" ↔ "mutabakatını", "beyannameleri" ↔ "beyannamesi" aynı kök sayılıyor. "arıyoruz, ofisimiz, beklenmektedir" gibi ilan kalıpları artık "eksik kelime" gösterilmiyor. API, SQL gibi kısaltmalar "apı" olmuyor. |
| **Ödeme altyapısı hazır değilken** | PayTR bilgileri Netlify'da yoksa paket penceresi formu göstermez; "Paket satışı çok yakında açılıyor" der ve ATS Sade ile ücretsiz indirmeyi önerir. Bilgiler girilince kendiliğinden açılır (yeniden yayın gerekmez, ortam değişkeni sonrası yeniden deploy yeterli). |
| İlan editöre aktarılınca bilgi şeridi | Boş CV ile gelen kullanıcıya "İlanınız aktarıldı · İlan adımına git". |
| Çift [X] sorusu giderildi | "ATS Sade ile ücretsiz indir" seçilince [X] uyarısı ikinci kez sorulmuyor. |
| Paket penceresi | `role="dialog"` ve başlık bağlantısı (ekran okuyucular). |

## Sunucu
- `paytr-token` GET: yalnızca `{ enabled: true/false }` döner (hiçbir anahtar paylaşılmaz).
- İstatistik olayları: v9.1'in eklediği `pdf_free_ats`, `gate_free_ats` sunucu listesinde yoktu, **hiç sayılmıyordu**; eklendi. Yeni: `hero_template`, `hero_start`, `tool_ilan`, `tool_ilan_cv`, `tool_madde`, `tool_eposta`, `pay_unavailable`.

## Performans
- Vitrin ve araçlar ilk boyamadan sonra ayrı parçalar halinde yüklenir (3,7 KB + 9,9 KB gzip). Ana sayfanın ilk JS'i 108 → 110 KB gzip.

## Testler (hepsi geçti)
- `tests/e2e.mjs` 56/56, `tests/landing.mjs` (yeni) 38/38, `tests/print.mjs` 12/12 (yeni: filigran metni PDF'te yok, filigran arka plan kapalıyken basılıyor, ATS Sade'de filigran yok), `tests/unit.mjs`, `tests/fn.mjs` (yeni: ödeme durumu, olay listesi), `python3 kontrol.py` temiz.

---

# CVDoldur v9.1.0 — İstişare kararı uygulandı

| Değişiklik | Neden |
|---|---|
| **ATS Sade şablonu ücretsiz ve filigransız PDF** (`premium.ts: FREE_TEMPLATE`) | İstişare kararı: rakipler bedava CV veriyor, "gerçekten ücretsiz bir şey" gerekli |
| Diğer 4 şablon filigranlı önizleme, PDF için paket (değişmedi) | Ücretli katmanın değeri korunuyor |
| Paket penceresine **"ATS Sade ile ücretsiz indir"** seçeneği | Ödemek istemeyen kullanıcı kaybolmasın; tek tıkla şablon değişir, PDF iner |
| 30 SEO sayfasındaki **"30 günlük Premium gerekir"** yanlış bilgisi düzeltildi (build.py, pages2.py, public/) | Paketler 7 gün ₺59 / 30 gün ₺149; eski metin fiyatla ve sözleşmeyle çelişiyordu |
| Ana sayfa metinleri netleştirildi (hero alt satırı, istatistik kartları, SSS, fiyat kartı, meta açıklama, kullanım şartları) | "Önizleme ücretsiz" belirsizliği giderildi; ücretsiz katmanın değeri öne çıktı |
| **Hero'ya örnek CV görseli** (masaüstü: hafif eğik CV + kalite skoru + ilan uyumu kartları; görsel dosyası yok, saf HTML) | İstişare önerisi |
| Yeni e2e testleri: Modern'de filigran var, ATS Sade'de yok, ödemesiz yazdırma, geri dönünce filigran | 56/56 geçti |

Analitik: yeni olaylar `pdf_free_ats` ve `gate_free_ats` (ücretsiz ATS indirmeleri ve paket penceresinden vazgeçip ATS'ye geçenler).

Yayın: `npm run build` → Netlify. Sunucu tarafında değişiklik yok (ödeme/fonksiyonlar aynı).

---

# CVDoldur v9.0.0 — Değişiklikler

## Önceki sürümde bulunan ve düzeltilen hatalar

| Hata | Etkisi | Durum |
|---|---|---|
| **Ön yazılı PDF'te CV ile ön yazı aynı sayfaya üst üste basılıyordu** | Ön yazı ekleyip PDF alan herkes okunamaz bir PDF alıyordu | Düzeltildi: ön yazı 2. sayfada |
| **Uzun CV'de "İş Deneyimi" bölümü komple 2. sayfaya atlıyordu** | 1. sayfa yarı boş kalıyordu | Düzeltildi: maddeler sayfalar arasında doğal bölünüyor |
| Ücretsiz önizlemede filigran sayfadan taşıp PDF'i %77'ye küçültüyordu | Önizleme PDF'i dar görünüyordu | Düzeltildi |
| Ön yazıda "Saygılarımla" ve ad iki kez çıkıyordu | Profesyonel görünmüyordu | Düzeltildi |
| İngilizce CV seçeneği vardı ama başlıklar hep Türkçe çıkıyordu | İngilizce CV hazırlanamıyordu | Düzeltildi: Tasarım → CV dili |
| Hazır örneklerde dil seviyesi "Ana dil", listede "Ana Dili" | Seçim kutusu yanlış seviye gösteriyordu | Düzeltildi (eski kayıtlar da otomatik düzeltilir) |
| Klasik şablonda medeni durum yalnızca doğum tarihi varsa görünüyordu; Minimal şablonda askerlik/doğum hiç yoktu | Tutarsız şablonlar | Düzeltildi |
| Bölüm sırası yalnızca Modern şablonda çalışıyordu | | Artık tüm tek sütunlu şablonlarda çalışıyor |
| Telefonda A4 önizleme ekrandan taşıyordu | Yatay kaydırma gerekiyordu | Önizleme ekrana sığacak şekilde ölçekleniyor |
| Favicon hâlâ "E" (eski EliteCV) | | "C" yapıldı |
| Geri yükleme metni her pakette "30 gün" diyordu | 7 günlük pakette yanıltıcıydı | Düzeltildi |

## Yeni özellikler

1. **Mevcut CV'yi yükle (PDF / Word / LinkedIn)**
   - Dosya tarayıcıda okunur (sunucuya yüklenmez); metin AI ile bölümlere ayrılır, forma dolar.
   - LinkedIn: profil → "Diğer" → "PDF olarak kaydet" ile inen PDF yüklenir.
   - Ücretsiz: günde 2 içe aktarma (IP başına). Paketlerde AI hakkından 1 düşer.
   - AI kullanılamazsa (limit dolmuş, bağlantı yok) ad, e-posta, telefon, LinkedIn kural tabanlı yöntemle yine doldurulur.
   - Taranmış (fotoğraf) PDF'lerde açıklayıcı hata verir.
   - Ana sayfa: `/?import=1` bağlantısı pencereyi doğrudan açar.
2. **CV Kalite Skoru** ("CV Hazırlık" puanının yerine): içerik kalitesini ölçer.
   - Kırmızı/sarı/gri önem seviyeleri, doldurulmamış **[X]** yer tutucu kontrolü, geçersiz e-posta/telefon, özet uzunluğu, rakamlı başarı oranı.
   - Yeni mezun/öğrenci CV'leri haksız yere düşük puan almaz.
   - PDF indirmeden önce **[X]** kaldıysa uyarır.
3. **Başarı maddesi göstergesi**: her maddenin yanında yeşil (rakamlı), sarı (iyi), kırmızı (zayıf / [X]) nokta ve ipucu. Maddeler tek tek silinebilir, deneyimler yukarı/aşağı taşınabilir.
4. **Türkiye'ye özel alanlar**: sürücü belgesi (A, B, C, CE, D, E, SRC, Psikoteknik…), çalışma tercihi (ofis/hibrit/uzaktan), seyahat, işe başlama zamanı, **referanslar** ("istenildiğinde verilecektir" seçeneğiyle), "Sertifikalar ve Sınavlar" (KPSS, YDS, ALES…).
5. **Doğum tarihi / medeni durum / askerlik için "CV'de göster" anahtarı**. Yeni CV'lerde doğum tarihi ve medeni durum varsayılan olarak gizli. **Eski kullanıcıların CV'si değişmez**: dolu alanlar görünür kalır.
6. **5. şablon: ATS Sade**: tek sütun, standart başlıklar, ikon/çubuk yok. Büyük şirketler için önerilir.
7. **İngilizce CV**: tüm başlıklar ve sabit ifadeler (askerlik, ehliyet, dil seviyesi, derece) İngilizceye çevrilir.
8. **18 meslek başlangıcı** (önceden 4): muhasebe (Logo, Mikro, Luca, ETA), şoför (SRC, psikoteknik), öğretmen (formasyon, KPSS), hemşire, mühendis, kasiyer, garson, grafik, İK, lojistik, sekreter, müşteri hizmetleri, teknisyen, öğrenci…
   - 17 meslek rehber sayfasındaki "Ücretsiz CV Oluştur" butonu artık o mesleğin örneğini açıyor (`role_cta.py`, `build.py` sonunda otomatik çalışır).
9. **Başvurularım (başvuru takibi)**: şirket, pozisyon, ilan linki, tarih, not, durum (Kaydedildi → Başvuruldu → Mülakat → Teklif / Olumsuz), hangi CV profiliyle başvurulduğu. 7 günü geçen başvurularda takip e-postası hatırlatması. Yalnızca tarayıcıda saklanır.
10. **PDF dosya adı otomatik**: `Ahmet-Yilmaz-Yazilim-Muhendisi-CV.pdf`
11. **Telefon deneyimi**: Düzenle / Önizle sekmesi (skor rozetiyle), ekrana sığan önizleme, sabit İleri/Geri çubuğu, sadeleştirilmiş başlık menüsü.
12. **Profiller**: aynı adla kaydedince üzerine yazar (hak harcamaz), kullanım "3/10" gibi gösterilir.
13. **Erişilebilirlik**: form etiketleri `htmlFor/id`, hata mesajları `aria-describedby`, ikon butonlarına `aria-label`, menüler Esc/dışarı tıklama ile kapanır, adımlar klavyeyle gezilebilir.

## Güvenlik ve altyapı

- **PayTR bildiriminde tutar doğrulaması**: hash doğrulamasına ek olarak, tahsil edilen tutar sipariş tutarından azsa erişim verilmez (`amount_mismatch`, istatistikte `paid_mismatch`). Sipariş tutarı artık sipariş kaydında saklanıyor.
- Güvenlik başlıkları: HSTS, Permissions-Policy, CSP'ye `base-uri` ve `object-src` eklendi (iletişim formu ve PayTR iframe'i etkilenmez).
- Kullanılmayan `framer-motion` kaldırıldı. `fflate` güvenlik açığı olmayan 0.8.3 sürümünde.
- Editör ve pencereler ihtiyaç anında yükleniyor: ana sayfanın ilk JS'i **114 KB → 107 KB** (gzip), özellikler artmasına rağmen.
- Gizlilik Politikası'na CV içe aktarma ve başvuru takibi maddeleri eklendi (`legal.py` + `public/gizlilik-politikasi.html`).
- Yeni istatistik olayları: `import_open`, `import_ok`, `import_ai`, `apps_open`, `paid_mismatch`.

## Test edilenler (hepsi geçti)

- `npm ci` → `npm run typecheck` → `npm run build` temiz.
- Tarayıcıda 51 uçtan uca senaryo: ana sayfa, 18 meslek, kalite skoru, e-posta doğrulama, göster/gizle anahtarları, [X] uyarısı, ücretsiz PDF kapısı, İngilizce + 5 şablon, ön yazı, başvuru takibi (yenileme sonrası kalıcılık), PDF ve Word içe aktarma (Türkçe karakter, madde işaretleri), limit dolunca yedek ayrıştırıcı, eski sürüm verisinin geçişi, mobilde taşma yok.
- 9 yazdırma senaryosu: tek sayfa, ön yazılı 2 sayfa (üst üste binme yok), uzun CV, telefonda yazdırma; PDF'te seçilebilir metin (ATS okur) doğrulandı.
- Sunucu fonksiyonları: ai-import (limit, IP ayrımı, hata durumunda hak düşmemesi, bozuk AI yanıtı), PayTR callback (doğru/eksik tutar, sahte hash, başarısız ödeme), token imzası.
