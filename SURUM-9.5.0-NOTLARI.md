# CVDoldur v9.5.0 — Sürüm Notları
12 Aralık 2026

Bu sürüm, üç farklı yapay zekâ denetim raporundaki bulguların koda karşı
doğrulanmasıyla hazırlandı. Yalnızca gerçekten var olan kusurlar düzeltildi.

## Düzeltilenler

### 1. "4 Profesyonel Şablon" rozeti (16 sayfa)
Rehber ve şehir sayfalarının üst şeridinde 4 yazıyordu, oysa sitede 25 şablon
var. Sayı 25 olarak düzeltildi. Bu hata ürünü olduğundan zayıf gösteriyordu.

### 2. "50+ Meslege Özel" ifadesi
İki ayrı sorun vardı: "Meslege" yazım hatası (doğrusu "Mesleğe") ve
karşılanmayan bir sayı. Gerçekte 17 meslek örneği sayfası var.
Yeni ifade: "17 Mesleğe Özel". Düzeltilen yerler: sayfa başlığı, meta
açıklaması, og etiketleri, schema verisi, H1 ve ana sayfadaki bağlantı.

### 3. ATS rehberindeki aşırı vaat
Eski: "CV'niz hem yazılımları hem de okuyan insan kaynakları uzmanını
rahatlıkla geçer."
Yeni: okunabilirliğin arttığını söyleyen, hiçbir aracın her ATS sisteminden
geçmeyi garanti edemeyeceğini açıkça belirten gerçekçi bir ifade.

### 4. /olustur adresi
Böyle bir adres hiç yoktu; dışarıdan girenler ana sayfaya düşüyordu.
/olustur artık /?start=1 adresine 301 ile yönleniyor. Kural hem
public/_redirects dosyasına hem de build.py'ye eklendi, yeniden derlemede
kaybolmaz.

### 5. Yeni /fiyatlar sayfası
Fiyatlar daha önce yalnızca ana sayfanın içindeki bir bölümdü, ayrı bir
adresi yoktu. Artık kendi sayfası var:
- Paket kartları paketler.json'dan üretiliyor, elle girilmiş rakam yok
- Ödeme ve iade bilgileri, iptal/iade ve mesafeli satış sayfalarına bağlantı
- 5 soruluk SSS (ücretsiz indirme, paket farkı, süre bitimi, cihaz değişimi,
  İşletme paketi kimler için)
- _redirects ve sitemap.xml'e eklendi
- Rehber sayfalarındaki menüde "Fiyatlar" artık bu sayfaya gidiyor

### 6. İstatistik şeridi artık üretiliyor
Sayfaların üstündeki şerit (25 Profesyonel Şablon / ₺0 / 30 sn) hiçbir üretici
betikte yoktu, sayfalara elle eklenmişti; `python3 build.py` her çalıştığında
siliniyordu. Artık siteshell.py üretiyor:
- Şeridin görüneceği 16 sayfa STATS_PAGES kümesinde tanımlı
- Şablon sayısı templates.ts'ten okunuyor, elle güncelleme gerekmez
- build.py sonunda siteshell çalıştığı için şerit her derlemede yerine konur

Artık build.py'yi güvenle çalıştırabilirsiniz.

## Doğrulama

- Tip kontrolü ve derleme: temiz
- Sunucu testleri: PayTR bildirimi, sahte imza, tutar uyuşmazlığı, mükerrer
  bildirim ve 115 hak/cihaz/geri yükleme kontrolü — hepsi geçti
- Tarayıcı testleri: 56 uçtan uca senaryo, 83 paket ekranı kontrolü,
  1320 şablon kontrolü, PDF çıktısı, 62 iletişim formu kontrolü — hepsi geçti
- Yeni /fiyatlar sayfası tarayıcıda açılıp görsel olarak kontrol edildi
- siteshell.py çalıştırılıp şeridin 16 sayfada yerinde kaldığı doğrulandı;
  ardından tüm testler yeniden çalıştırıldı

## Denetim raporlarındaki asılsız bulgular

Aşağıdakiler rapor edildi ama kodda karşılığı yok, düzeltme yapılmadı:

- "Paket haklarında kritik tutarsızlık (24 günlük, Pro+, 200 günlük)":
  Tamamen asılsız. 8/30/100 ilan uyarlaması ve 40/150/500 AI yazım rakamları
  ana sayfa, kullanım şartları ve mesafeli satış sözleşmesinde birebir aynı.
  Hepsi tek kaynaktan (paketler.json) üretildiği için farklı olamaz.
- "Hatay'nın yazım hatası": Sayfada böyle bir ifade yok.
- "A.Ş.Mart 2022 bitişik yazılmış": Ayrı HTML elemanları, ekranda boşluklu.
- "İletişim formu başarı mesajında e-posta boş kalıyor": Hayır, adres gönderim
  sonrası JavaScript ile yazılıyor. Rapor sayfanın ham kodunu okuduğu için
  boş görmüş.

## Yüklemeden önce

1. Netlify > Deploys > Trigger deploy > Deploy project
2. Yayın sonrası /fiyatlar ve /olustur adreslerini açıp kontrol edin

## Henüz yapılmayanlar

- **E-posta (Resend):** RESEND_API_KEY ve MAIL_FROM hâlâ tanımlı değil.
  Sipariş kodu müşteriye e-postayla gitmiyor, yalnızca ekranda görünüyor.
  Tanıtıma başlamadan önce kurulmalı.
- **Google Search Console:** Site henüz indekslenmemiş. Siteyi ekleyip
  sitemap.xml gönderilmeli.
