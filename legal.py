# -*- coding: utf-8 -*-
# Yasal sayfalar. build.py sonunda çalışır. SATICI BİLGİLERİNİ BURADAN DOLDURUN, sonra: python3 build.py
import html as _h, os as _os
SELLER = {
    'unvan':   'Hüseyin OLGUN',
    'adres':   'Cumhuriyet Mah. Kömür Sk. No: 2 İç Kapı No: 1, Payas / Hatay',
    'vergi':   'Dörtyol Vergi Dairesi – 6410172700',
    'telefon': '0542 721 70 85',
    'eposta':  'cvdoldurtr@gmail.com',
}
# Web3Forms erişim anahtarı: https://web3forms.com adresinde e-postanızı girin, gelen anahtarı buraya yapıştırın.
# Web3Forms erişim anahtarı herkese açık bir anahtardır (sitede görünmesi normaldir); yalnızca form gönderimi içindir.
WEB3FORMS_KEY = 'ed417ef1-eee7-40a4-b2b8-853f6fa42017'
_ph = any('DOLDURULACAK' in v for v in SELLER.values())
_e = lambda s: _h.escape(s, quote=True)
S = {k: _e(v) for k, v in SELLER.items()}
import plans as _pl
_NT = _pl.template_count()
_PK = _pl.P
_FR = _pl.FREE
_DEV = _pl.DATA['ayniAndaCihaz']
_SURUM = _pl.DATA['sozlesmeSurumu']
_AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık']
# "Son güncelleme" tarihi metin gerçekten değiştiğinde elle güncellenir (v9.6).
# Eskiden derleme günü yazılıyordu; her build.py çalıştırması değişmeyen sözleşmelerin
# tarihini ileri atıyordu. Sayfanın metnini değiştirdiğinizde buradaki tarihi de değiştirin.
LEGAL_DATES = {'fiyatlar': '2026-12-12'}
LEGAL_DEFAULT = '2026-12-05'
def _iso(slug): return LEGAL_DATES.get(slug, LEGAL_DEFAULT)
def _tr(iso):
    y, m, d = (int(x) for x in iso.split('-'))
    return f'{d} {_AY[m-1]} {y}'
UPD = _tr(LEGAL_DEFAULT)

def _page(slug, title, desc, body, updated=True, wide=False):
    robots = 'noindex, follow' if _ph else 'index, follow'
    return f'''<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{_e(title)} | CVDoldur</title>
  <meta name="description" content="{_e(desc)}" />
  <meta name="robots" content="{robots}" />
  <link rel="canonical" href="{SITE}/{slug}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/guide.css" />
</head>
<body>
  <header class="g-topbar"><div class="g-topbar-inner">
    <a href="/" class="g-logo"><div class="g-logo-mark">C</div><div class="g-logo-text">CV<span>Doldur</span></div></a>
    <a href="/?start=1" class="g-cta-btn">Ücretsiz CV Oluştur</a>
  </div></header>
  <main class="g-article{' c-wide' if wide else ''}">
    <nav class="g-crumb"><a href="/">Ana Sayfa</a> / {_e(title)}</nav>
    <h1>{_e(title)}</h1>
    {('<p class="g-lede">Son güncelleme: ' + _tr(_iso(slug)) + '</p>') if updated else ''}
{body}
  </main>
  <footer class="g-footer">
    <p><a href="/gizlilik-politikasi">Gizlilik</a> · <a href="/kvkk-aydinlatma-metni">KVKK</a> · <a href="/kullanim-sartlari">Kullanım Şartları</a> · <a href="/mesafeli-satis-sozlesmesi">Mesafeli Satış</a> · <a href="/iptal-ve-iade">İptal ve İade</a> · <a href="/iletisim">İletişim</a></p>
    <p>© 2026 CVDoldur. Tüm hakları saklıdır.</p>
  </footer>
</body>
</html>
'''

_seller_box = f'''<p><strong>Satıcı / Veri Sorumlusu:</strong> {S['unvan']}<br>
<strong>Adres:</strong> {S['adres']}<br>
<strong>Vergi Dairesi / No:</strong> {S['vergi']}<br>
<strong>Telefon:</strong> {S['telefon']}<br>
<strong>E-posta:</strong> {S['eposta']}</p>'''

PAGES = {}
PAGES['gizlilik-politikasi'] = ('Gizlilik Politikası', 'CVDoldur gizlilik politikası: hangi veriler nerede tutulur, AI özelliklerinde neler paylaşılır, ödeme verileri.', f'''
    <h2>Kısaca</h2>
    <ul>
      <li>CV bilgileriniz düzenleme sırasında <strong>tarayıcınızın yerel depolamasında (localStorage)</strong> tutulur; hesap açmanız gerekmez.</li>
      <li><strong>AI özelliklerini</strong> (özet, başarı maddesi, ön yazı, ilan uyum analizi, ilana özel uyarlama) kullandığınızda, yalnızca o istek için gereken alanlar (ör. unvan, deneyim ve başarı maddeleri, beceriler, yapıştırdığınız iş ilanı metni, ön yazıda ad ve şirket) sunucumuz üzerinden yapay zeka sağlayıcısına (Anthropic) gönderilir. CV'niz ve ilan metni sunucumuzda saklanmaz.</li>
      <li><strong>CV içe aktarma</strong> ("Mevcut CV'mi yükle") kullandığınızda yüklediğiniz dosya (PDF/Word) sunucumuza gönderilmez; metin tarayıcınızda çıkarılır. Yalnızca bu metin, bölümlere ayrılması için sunucumuz üzerinden yapay zeka sağlayıcısına (Anthropic) iletilir ve saklanmaz. Günlük ücretsiz kullanım sınırı için IP adresiniz kısa süreli bir sayaçta kullanılır.</li>
      <li><strong>Başvuru takibi</strong> ("Başvurularım") kayıtları yalnızca tarayıcınızda tutulur; sunucumuza gönderilmez.</li>
      <li><strong>Ödeme</strong> yaptığınızda e-posta adresiniz ve sipariş kaydınız sunucumuzda tutulur; erişim kodunuzu e-postayla göndermek için bir e-posta gönderim hizmeti kullanılabilir. Kart bilgileriniz bize ulaşmaz; ödemeyi PayTR alır.</li>
    </ul>
    <h2>Hangi veriler, neden işlenir?</h2>
    <ul>
      <li><strong>CV içeriği (ad, iletişim, deneyim, eğitim vb.):</strong> yalnızca tarayıcınızda; PDF/önizleme üretmek için. AI özelliği kullanılırsa ilgili kısım geçici olarak işlenmek üzere iletilir.</li>
      <li><strong>E-posta, sipariş numarası, plan, ödeme durumu:</strong> ödemeyi doğrulamak, erişiminizi açmak, makbuz ve destek için.</li>
      <li><strong>IP adresi:</strong> günlük ücretsiz AI hakkını sınırlamak (sayaçlarda IP adresinin kendisi değil, geri çevrilemeyen şifreli özeti tutulur), kötüye kullanımı önlemek, ödeme altyapısının zorunlu kıldığı işlemler ve ödeme sırasında verdiğiniz sözleşme onayının ispatı için.</li>
      <li><strong>Cihaz kimliği:</strong> paket erişiminin aynı anda en fazla {_DEV} cihazda açık kalabilmesi için tarayıcınızda rastgele bir kimlik oluşturulur. Sunucuda yalnızca bu kimliğin şifreli özeti, sipariş kaydıyla birlikte ve son kullanım zamanıyla tutulur. Cihazınız veya tarayıcınız hakkında başka bilgi (parmak izi, model, konum) toplanmaz.</li>
      <li><strong>Paket kullanım sayaçları:</strong> paketinizde kaç ilan uyarlaması, AI yazım ve CV içe aktarma kullandığınız sipariş numaranızla tutulur. Aynı ilanın iki kez sayılmaması için ilan metninin kendisi değil, geri çevrilemeyen kısa özeti tutulur; bu özet genellikle 48 saat içinde, en geç paket kayıtlarıyla birlikte silinir.</li>
      <li><strong>Erişim anahtarı ve sipariş kodu:</strong> ödeme sonrası tarayıcınıza yazılan imzalı anahtar ve size verilen kod; paket süresini doğrular ve cihaz değiştirdiğinizde erişimi geri yüklemenizi sağlar.</li>
      <li><strong>Anonim kullanım sayaçları:</strong> sitenin nasıl kullanıldığını anlamak için günlük toplam olay sayıları (ör. kaç kişi siteyi açtı) tutulur. Bu sayaçlar çerez, IP adresi veya kimlik içermez ve sizinle ilişkilendirilemez.</li>
    </ul>
    <h2>Çerezler ve yerel depolama</h2>
    <p>Reklam veya izleme çerezi kullanmıyoruz. Yerel depolama yalnızca CV taslağınızı, kayıtlı profillerinizi ve erişim anahtarınızı saklamak için kullanılır. Tarayıcı verilerini temizlediğinizde bunlar silinir; bu nedenle CV'nizi "Dışa Aktar (JSON)" ile yedeklemenizi öneririz.</p>
    <h2>Paylaşılan hizmet sağlayıcılar</h2>
    <ul>
      <li><strong>Netlify</strong> — barındırma, sunucu işlevleri ve sipariş kayıtları.</li>
      <li><strong>Upstash</strong> — paket kullanım sayaçları, cihaz kimliği özetleri ve günlük ücretsiz kullanım sayaçları (sipariş numarası ve geri çevrilemeyen özetler; CV içeriği veya ilan metni değil).</li>
      <li><strong>Anthropic</strong> — AI metin üretimi ve CV içe aktarmada metnin bölümlere ayrılması (yalnızca bu özellikler kullanıldığında).</li>
      <li><strong>E-posta gönderim hizmeti</strong> — sipariş kodunuzu e-postayla iletmek için (yalnızca e-posta adresiniz ve sipariş bilgisi).</li>
      <li><strong>Web3Forms</strong> — iletişim formuna yazdığınız ad, e-posta, mesaj ve (varsa) sipariş kodunun bize e-postayla iletilmesi için. Form yalnızca siz gönderdiğinizde çalışır.</li>
      <li><strong>PayTR</strong> — ödeme altyapısı (kart bilgisini PayTR toplar ve işler).</li>
    </ul>
    <p>Bu sağlayıcıların bir kısmı yurt dışında yer alır; ayrıntı için <a href="/kvkk-aydinlatma-metni">KVKK Aydınlatma Metni</a>'ne bakın. Verilerinizi reklam amacıyla satmayız veya paylaşmayız.</p>
    <h2>Saklama süresi</h2>
    <p>CV verisi ve ilan metni sunucuda saklanmaz. Sipariş kayıtları (sözleşme onayı dahil) ilgili mevzuatın öngördüğü süre boyunca; paket kullanım sayaçları ve cihaz kimliği özetleri paket süresi boyunca ve bitiminden sonra en fazla 7 gün; günlük ücretsiz kullanım sayaçları en fazla 2 gün tutulur.</p>
    <h2>Haklarınız ve iletişim</h2>
    <p>KVKK m.11 kapsamındaki haklarınız için <a href="/kvkk-aydinlatma-metni">KVKK Aydınlatma Metni</a>'ne ve <a href="/iletisim">İletişim</a> sayfasına bakabilirsiniz.</p>
    {_seller_box}''')

PAGES['kvkk-aydinlatma-metni'] = ('KVKK Aydınlatma Metni', '6698 sayılı KVKK kapsamında CVDoldur kişisel veri işleme aydınlatma metni.', f'''
    <p>6698 sayılı Kişisel Verilerin Korunması Kanunu'nun 10. maddesi uyarınca, veri sorumlusu olarak sizi aşağıdaki şekilde bilgilendiririz.</p>
    <h2>1. Veri sorumlusu</h2>
    {_seller_box}
    <h2>2. İşlenen veriler ve amaçlar</h2>
    <ul>
      <li><strong>Kimlik/iletişim:</strong> e-posta adresi (ödeme ve destek); AI özelliği kullanılırsa CV'de yazdığınız ad, unvan, deneyim ve beceri bilgileri (yalnızca metin üretimi için, saklanmadan).</li>
      <li><strong>İşlem güvenliği:</strong> IP adresi, sipariş numarası, ödeme durumu, paket erişiminin kullanıldığı cihazların rastgele kimlik özetleri.</li>
      <li><strong>Hukuki işlem:</strong> ödeme öncesi verdiğiniz sözleşme ve cayma hakkı onayının zamanı, sözleşme sürümü ve IP adresi.</li>
      <li><strong>Müşteri işlemi:</strong> plan, ödeme tutarı ve tarihi.</li>
      <li><strong>İletişim formu:</strong> ad soyad, e-posta, mesaj içeriği ve (varsa) sipariş kodu; yalnızca talebinizi yanıtlamak için.</li>
    </ul>
    <h2>3. Hukuki sebepler</h2>
    <p>Sözleşmenin kurulması ve ifası (KVKK m.5/2-c), hukuki yükümlülüğün yerine getirilmesi (m.5/2-ç), meşru menfaat — güvenlik ve kötüye kullanımın önlenmesi (m.5/2-f).</p>
    <h2>4. Aktarım</h2>
    <p>Veriler; ödeme için PayTR'ye, barındırma için Netlify'a, paket kullanım sayaçları için Upstash'e, AI özellikleri için Anthropic'e, iletişim formu mesajlarının iletilmesi için Web3Forms'a, sipariş kodu e-postası için e-posta gönderim hizmetine ve yasal zorunluluk halinde yetkili kurumlara aktarılabilir. Netlify, Upstash ve Anthropic'in hizmet altyapısı yurt dışında bulunabildiğinden, AI özelliğini kullanmanız veya ödeme yapmanız halinde ilgili veriler yurt dışına aktarılabilir. Yurt dışı aktarım KVKK m.9 hükümlerine uygun olarak yapılır.</p>
    <h2>5. Toplama yöntemi</h2>
    <p>Veriler, sitedeki formlar, ödeme ekranı ve sunucu kayıtları aracılığıyla otomatik yolla toplanır.</p>
    <h2>6. Haklarınız (m.11)</h2>
    <p>Verinizin işlenip işlenmediğini öğrenme, bilgi talep etme, amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içi/dışı aktarılan üçüncü kişileri bilme, eksik/yanlış işlenmişse düzeltilmesini isteme, silinmesini veya yok edilmesini isteme, bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme, otomatik analiz sonucuna itiraz etme ve zarar halinde giderim talep etme haklarına sahipsiniz.</p>
    <p>Başvurularınızı <a href="/iletisim">İletişim</a> sayfasındaki formdan (konu olarak "Kişisel veri (KVKK) talebi" seçerek) veya {S['eposta']} adresine yazılı olarak iletebilirsiniz. Başvurunuz, talebin niteliğine göre en geç 30 gün içinde yanıtlanır.</p>''')

PAGES['kullanim-sartlari'] = ('Kullanım Şartları', 'CVDoldur kullanım şartları: hizmetin kapsamı, AI içerik sorumluluğu, ücretli planlar ve sınırlamalar.', f'''
    <h2>1. Hizmet</h2>
    <p>CVDoldur, kullanıcıların tarayıcıda CV hazırlamasını sağlayan bir araçtır. ATS Sade şablonunda PDF çıktısı ücretsizdir; diğer şablonlarda filigransız PDF çıktısı ve gelişmiş AI kullanımı ücretli planlarla sunulur.</p>
    <h2>2. Planlar</h2>
    <ul>
      {_pl.contract_items(_NT)}
    </ul>
    <p><strong>Ücretsiz kullanım:</strong> ATS Sade şablonunda filigransız PDF sınırsızdır. Ayrıca günde {_FR['uyumAnalizi']} AI ilan uyum analizi, {_FR['yazim']} AI yazım ve {_FR['iceAktarma']} CV içe aktarma ücretsizdir; günlük ücretsiz haklar Türkiye saatiyle gece yarısı yenilenir.</p>
    <h2>2.1 Hakların işleyişi</h2>
    <ul>
      <li>Paket hakları <strong>paket süresi boyunca toplam</strong> olarak geçerlidir; her gün sıfırlanmaz. Süre bitince kullanılmayan haklar sona erer ve devredilmez.</li>
      <li>Bir “İlana göre uyarla” işlemi, o ilan için uyum değerlendirmesi, başarı maddeleri, ön yazı ve mülakat sorularını birlikte hazırlar ve <strong>1 ilan uyarlaması</strong> hakkı kullanır. Teknik nedenle hiçbir bölüm hazırlanamazsa hak düşmez; bir bölüm eksik kalırsa o bölüm aynı ilan için 24 saat içinde ücretsiz yeniden denenebilir (“Eksik bölümleri tekrar dene” hiçbir zaman yeni hak kullanmaz; ücretsiz deneme artık mümkün değilse ekranda bildirilir). AI yazım ve CV içe aktarma işlemleri başarısız olursa hak düşmez (bir sonraki maddedeki iade sınırı saklıdır). Sunucu tarafında yarıda kesilen bir işlemin hakkı en geç birkaç dakika içinde kendiliğinden geri yüklenir.</li>
      <li>Yapay zekâ yanıtı okunamaz ya da yarım gelirse veya yanıt süre sınırını (yaklaşık 50 saniye) aşarsa hak yine iade edilir; kötüye kullanımı önlemek için bu tür iadeler paket başına <strong>{_pl.DATA['okunamayanYanitIadesi']} kez</strong> ile sınırlıdır. Sınır dolduktan sonra bu durumlarda hak düşer ve bu ekranda ayrıca bildirilir.</li>
      <li>Paketiniz aynı anda en fazla <strong>{_DEV} cihazda</strong> açık kalabilir. Sipariş kodunuzla yeni bir cihazda erişimi geri yüklediğinizde, sınır aşılıyorsa en uzun süredir kullanılmayan cihazın erişimi kapanır. Aynı sipariş için günde en fazla {_pl.DATA['gundeGeriYukleme']} geri yükleme yapılabilir.</li>
      <li>Planlar otomatik yenilenmez; süre bitince erişim kapanır. Süre ödemenin onaylandığı anda başlar; kullanılmayan süre uzatılmaz. Aktif paketiniz varken yeni paket satın alırsanız o cihazda yeni paketin hakları ve süresi geçerli olur; iki paketin hakları birleştirilmez.</li>
    </ul>
    <h2>2.2 Kişisel ve ticari kullanım</h2>
    <p>Başlangıç ve Pro planlar kişisel kullanım içindir. Başkaları için CV hazırlamak (kırtasiye, danışmanlık, kurs vb.) yalnızca İşletme planında serbesttir; sipariş kodunun başkalarıyla paylaşılması kişisel kullanım kapsamında değildir ve erişimin askıya alınmasına neden olabilir; müşteriye teslim edilen CV'lerdeki bilgilerin sorumluluğu hizmeti verene aittir.</p>
    <h2>3. AI içerikleri</h2>
    <p>AI tarafından üretilen metinler öneridir; doğruluğunu ve size uygunluğunu kontrol etmek sizin sorumluluğunuzdadır. Gerçeğe aykırı bilgi, unvan veya rakam eklemeyin. Bir işe alım veya mülakat sonucu garanti edilmez; ATS uyumu, işverenin kullandığı sisteme göre değişebilir.</p>
    <h2>4. Kabul edilebilir kullanım</h2>
    <p>Hizmeti hukuka aykırı amaçlarla, otomatik toplu isteklerle, güvenlik önlemlerini aşmak için veya başkasının bilgileriyle izinsiz kullanamazsınız. Aksi halde erişim sınırlandırılabilir.</p>
    <h2>5. Fikri mülkiyet</h2>
    <p>CV içeriğiniz size aittir. Site tasarımı, şablonlar ve yazılım CVDoldur'a aittir.</p>
    <h2>6. Sorumluluk sınırı</h2>
    <p>Hizmet "olduğu gibi" sunulur; kesintisiz veya hatasız olacağı garanti edilmez. Verilerinizin tarayıcı depolamasında tutulduğunu unutmayın; düzenli yedek almanız önerilir. Yasaların izin verdiği ölçüde sorumluluğumuz ödediğiniz tutarla sınırlıdır.</p>
    <h2>7. Değişiklik ve iletişim</h2>
    <p>Şartlar güncellenebilir; güncel sürüm bu sayfada yayımlanır. Satın alınmış paketler, satın alma anındaki haklarla süresi sonuna kadar çalışır. Sorularınız için <a href="/iletisim">İletişim</a>.</p>
    <p><small>Şartların sürümü: {_SURUM}</small></p>''')

PAGES['mesafeli-satis-sozlesmesi'] = ('Mesafeli Satış Sözleşmesi ve Ön Bilgilendirme', 'CVDoldur mesafeli satış sözleşmesi ve ön bilgilendirme formu: dijital içerik, ödeme, cayma hakkı.', f'''
    <h2>1. Taraflar</h2>
    <p><strong>Satıcı:</strong> {S['unvan']} — {S['adres']} — Vergi: {S['vergi']} — Tel: {S['telefon']} — E-posta: {S['eposta']}</p>
    <p><strong>Alıcı:</strong> Ödeme ekranında e-posta adresini girerek sipariş veren kişi.</p>
    <h2>2. Konu</h2>
    <p>Alıcının, cvdoldur.com.tr üzerinden satın aldığı dijital hizmetin (Başlangıç 7 günlük, Pro veya İşletme 30 günlük erişim) satışı ve ifasına ilişkin tarafların hak ve yükümlülükleri.</p>
    <h2>3. Ürün ve fiyat</h2>
    <ul>
      {_pl.contract_items(_NT)}
    </ul>
    <p>Haklar paket süresi boyunca toplam olarak geçerlidir, her gün sıfırlanmaz; süre sonunda kullanılmayan haklar sona erer. Bir “İlana göre uyarla” işlemi 1 ilan uyarlaması hakkı kullanır. Teknik nedenle hiçbir bölümü hazırlanamayan işlemde hak düşmez; bir bölümü eksik kalırsa o bölüm aynı ilan için 24 saat içinde ücretsiz yeniden denenebilir. Yapay zekâ yanıtının okunamaz ya da yarım geldiği veya süre sınırını aştığı durumlarda hak iadesi paket başına {_pl.DATA['okunamayanYanitIadesi']} kez ile sınırlıdır (ayrıntı: Kullanım Şartları, madde 2.1).</p>
    <p>Gösterilen fiyatlar <strong>KDV dâhil</strong> ödenecek toplam tutardır; ödeme tek çekimdir (taksit uygulanmaz) ve ödeme ekranında ek ücret yoktur. Ödeme, PayTR güvenli ödeme sayfasında kredi/banka kartıyla yapılır. Abonelik ve otomatik yenileme yoktur.</p>
    <h2>4. İfa (teslimat)</h2>
    <p>Ürün dijitaldir; ödeme onaylandığında erişim anahtarı otomatik tanımlanır ve süre o andan başlar; kullanılmasa da süre sonunda sona erer. Sipariş kodunuz ödeme penceresinde ve ödeme onaylandığında ekranda gösterilir; tarayıcı verisi silinirse veya başka cihazdan devam edilecekse sipariş kodu ve e-posta ile erişim geri yüklenebilir (süre uzamaz). Erişim aynı anda en fazla {_DEV} cihazda açık kalabilir; sınır aşılırsa en uzun süredir kullanılmayan cihazın erişimi kapanır. Fiziksel teslimat ve kargo yoktur.</p>
    <h2>5. Cayma hakkı</h2>
    <p>Mesafeli Sözleşmeler Yönetmeliği m.15/1-ğ uyarınca, elektronik ortamda anında ifa edilen ve tüketiciye teslim edilen dijital içeriklerde, ifaya tüketicinin onayıyla başlanmışsa cayma hakkı kullanılamaz. Alıcı, ödeme öncesinde ödeme ekranındaki ayrı ve önceden işaretlenmemiş onay kutusuyla bu konuda onay verir; onay zamanı, sözleşme sürümü ve IP adresi sipariş kaydında saklanır. Onay verilmeyen siparişler tamamlanmaz.</p>
    <h2>6. Teknik sorun ve iade</h2>
    <p>Ödeme alındığı halde erişim açılmaz veya hizmet teknik nedenle kullanılamazsa alıcı {S['eposta']} adresine sipariş numarasıyla başvurabilir; sorun giderilemezse ücret iade edilir. Ayrıntılar için <a href="/iptal-ve-iade">İptal ve İade</a>.</p>
    <h2>7. Uyuşmazlık</h2>
    <p>Uyuşmazlıklarda Ticaret Bakanlığı'nca her yıl ilan edilen parasal sınırlar dahilinde tüketici hakem heyetleri ve tüketici mahkemeleri yetkilidir.</p>
    <p><small>Sözleşme sürümü: {_SURUM}. Satın alınmış paketler, satın alma anındaki sözleşme sürümü ve haklarla çalışır.</small></p>''')

PAGES['iptal-ve-iade'] = ('İptal ve İade Koşulları', 'CVDoldur iptal ve iade koşulları: dijital içerik, teknik sorun halinde iade, otomatik yenileme yoktur.', f'''
    <h2>Genel</h2>
    <ul>
      <li>Planlar tek seferliktir, <strong>otomatik yenilenmez</strong>; iptal için bir işlem gerekmez.</li>
      <li>Süre, ödemenin onaylandığı anda başlar. Kullanılmayan veya kısmen kullanılan süre için iade yapılmaz ve süre uzatılmaz.</li>
      <li>Dijital içerik anında ifa edildiği için, onayınız alındıktan sonra cayma hakkı kullanılamaz (bkz. <a href="/mesafeli-satis-sozlesmesi">Mesafeli Satış Sözleşmesi</a>).</li>
    </ul>
    <h2>İade edilen durumlar</h2>
    <ul>
      <li>Ödeme alındığı halde erişimin açılmaması ve sorunun çözülememesi (önce "Satın alımı geri yükle" bölümünü deneyin).</li>
      <li>Aynı sipariş için mükerrer çekim.</li>
      <li>Hizmetin teknik nedenle kullanılamaması ve tarafımızca giderilememesi.</li>
      <li>Bir AI işlemi teknik nedenle hiç tamamlanamazsa ilgili hak kendiliğinden iade edilir; ilan uyarlamasında eksik kalan bölüm 24 saat içinde ücretsiz yeniden denenebilir. Bunun için başvuru gerekmez. Yapay zekâ yanıtının okunamaz ya da yarım geldiği veya süre sınırını aştığı durumlarda bu iade paket başına {_pl.DATA['okunamayanYanitIadesi']} kez ile sınırlıdır (Kullanım Şartları, madde 2.1).</li>
    </ul>
    <h2>Nasıl başvurulur?</h2>
    <p>{S['eposta']} adresine sipariş numaranız ve ödemede kullandığınız e-posta ile yazın. Onaylanan iadeler, ödemenin yapıldığı karta ödeme kuruluşu üzerinden yapılır; bankanıza göre yansıma süresi değişebilir.</p>''')

_CONTACT_JS = """
    <script>
    (function(){
      var f=document.getElementById('g-contact'); if(!f) return;
      var st=document.getElementById('g-contact-status'), btn=f.querySelector('button[type=submit]');
      var order=document.getElementById('c-order'), msg=f.elements.message, cnt=document.getElementById('c-count');
      var done=document.getElementById('c-done'), MAIL='@@MAIL@@';
      function topic(){ var r=f.querySelector('input[name=topic]:checked'); return r?r.value:'Destek'; }
      function sync(){ var t=topic(), show=(t==='Sipariş / ödeme'||t==='İade'); order.hidden=!show; if(!show) order.querySelector('input').value=''; }
      var map={odeme:'Sipariş / ödeme',siparis:'Sipariş / ödeme',iade:'İade',kurumsal:'Kurumsal (İşletme)',kvkk:'Kişisel veri (KVKK) talebi',oneri:'Öneri veya hata'};
      var q=(location.search.match(/[?&]konu=([^&]+)/)||[])[1];
      if(q&&map[q]){ var el=f.querySelector('input[name=topic][value="'+map[q]+'"]'); if(el) el.checked=true; }
      f.addEventListener('change',function(e){ if(e.target.name==='topic') sync(); });
      function count(){ cnt.textContent=msg.value.length+' / 2000'; }
      msg.addEventListener('input',count); sync(); count();
      function showDone(mail){ f.hidden=true; done.hidden=false; document.getElementById('c-done-mail').textContent=mail; done.focus(); f.reset(); sync(); count(); }
      document.getElementById('c-again').addEventListener('click',function(){ done.hidden=true; f.hidden=false; f.elements.name.focus(); });
      f.addEventListener('submit',function(e){
        e.preventDefault(); st.textContent=''; st.className='c-status';
        if(!f.checkValidity()){ f.reportValidity(); return; }
        if(btn.disabled) return;
        var data={}; new FormData(f).forEach(function(v,k){ data[k]=typeof v==='string'?v.trim():v; });
        if(data.botcheck){ showDone(data.email); return; }
        data.subject='CVDoldur · '+topic()+' · '+data.name;
        data.replyto=data.email;
        if(!data.order) delete data.order;
        btn.disabled=true; btn.textContent='Gönderiliyor…';
        var ctrl=('AbortController' in window)?new AbortController():null;
        var tm=setTimeout(function(){ if(ctrl) ctrl.abort(); },15000);
        fetch(f.action,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data),signal:ctrl?ctrl.signal:undefined})
          .then(function(r){ return r.json().catch(function(){ return {}; }); })
          .then(function(d){ if(d&&d.success){ showDone(data.email); } else { throw 0; } })
          .catch(function(){ st.innerHTML='Mesaj gönderilemedi. Bağlantınızı kontrol edip tekrar deneyin ya da <a href="mailto:'+MAIL+'">'+MAIL+'</a> adresine yazın.'; st.className='c-status err'; })
          .then(function(){ clearTimeout(tm); btn.disabled=false; btn.textContent='Mesajı gönder'; });
      });
    })();
    </script>"""

_TOPICS = ['Destek', 'Sipariş / ödeme', 'İade', 'Öneri veya hata', 'Kurumsal (İşletme)', 'Kişisel veri (KVKK) talebi']
_topic_html = ''.join(
    f'<label><input type="radio" name="topic" value="{_e(t)}"{" checked" if i == 0 else ""}><span>{_e(t)}</span></label>'
    for i, t in enumerate(_TOPICS))

PAGES['fiyatlar'] = ('Fiyatlar', 'CVDoldur fiyatları: ücretsiz ATS Sade PDF, Başlangıç, Pro ve İşletme paketleri. Tek seferlik ödeme, abonelik ve otomatik yenileme yoktur.', f'''
    <p>CVDoldur'u <strong>kayıt olmadan, ücretsiz</strong> kullanabilirsiniz: ATS Sade şablonuyla filigransız PDF indirmek için ödeme gerekmez. Ücretli paketler, {_NT} şablonun tamamını ve yapay zekâ özelliklerini açar.</p>
    {_pl.pricing_box(_NT, "Paketler ve Fiyatlar")}
    <h2>Ödeme ve iade</h2>
    <ul>
      <li>Tüm fiyatlar <strong>KDV dâhil</strong> ödenecek toplam tutardır; ek ücret yoktur.</li>
      <li>Ödeme tek çekimdir. <strong>Abonelik ve otomatik yenileme yoktur</strong>; süre bitince kendiliğinden kapanır, sizden tekrar ücret alınmaz.</li>
      <li>Ödemeyi PayTR'nin güvenli sayfası alır; kart bilgileriniz bize ulaşmaz.</li>
      <li>Haklar paket süresi boyunca geçerlidir, her gün sıfırlanmaz. Süre sonunda kullanılmayan haklar sona erer.</li>
      <li>Ayrıntı için <a href="/iptal-ve-iade">İptal ve İade Koşulları</a> ile <a href="/mesafeli-satis-sozlesmesi">Mesafeli Satış Sözleşmesi</a> sayfalarına bakın.</li>
    </ul>
    <h2>Sık sorulanlar</h2>
    <h3>Hiç ödeme yapmadan CV indirebilir miyim?</h3>
    <p>Evet. ATS Sade şablonunda filigransız PDF indirmek sınırsız ve ücretsizdir. Ayrıca her gün belirli sayıda yapay zekâ işlemi ücretsizdir.</p>
    <h3>Ücretli pakette ne değişiyor?</h3>
    <p>{_NT} şablonun tamamında filigransız PDF, ilana özel CV uyarlaması ve çok daha yüksek yapay zekâ hakkı. Hangi paketin ne kadar hak verdiğini yukarıdaki tabloda görebilirsiniz.</p>
    <h3>Paket bitince ne oluyor?</h3>
    <p>Erişim kapanır, kart bilgileriniz saklanmadığı için sizden tekrar ücret alınmaz. İsterseniz yeniden paket alırsınız.</p>
    <h3>Başka cihazdan devam edebilir miyim?</h3>
    <p>Evet. Ödeme sonrası verilen sipariş kodunu ve e-posta adresinizi "Satın alımı geri yükle" bölümüne girerek erişiminizi açarsınız. Paket aynı anda en fazla {_DEV} cihazda açık kalabilir.</p>
    <h3>İşletme paketi kimler için?</h3>
    <p>Başkaları için CV hazırlayıp teslim etmek isteyenler için: kırtasiyeler, kariyer danışmanları, kurslar ve CV hazırlama hizmeti veren işletmeler. Ticari kullanım izni yalnızca bu pakette vardır.</p>
''', True, True)

PAGES['iletisim'] = ('İletişim', 'CVDoldur iletişim formu: destek, sipariş, iade, kurumsal kullanım ve KVKK talepleri için bize yazın.', f'''
    <div class="c-wrap">
    <p class="g-contact-intro">Sorunuzu yazın; iş günlerinde genellikle 1-2 gün içinde e-postayla yanıtlıyoruz.</p>
    <div class="c-grid">
      <div>
        <form class="g-form" id="g-contact" action="https://api.web3forms.com/submit" method="POST" novalidate>
          <input type="hidden" name="access_key" value="{WEB3FORMS_KEY}">
          <input type="hidden" name="from_name" value="CVDoldur İletişim">
          <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" style="display:none">
          <fieldset class="c-topics"><legend>Konu</legend>{_topic_html}</fieldset>
          <div class="g-form-row">
            <label>Ad soyad<input type="text" name="name" required autocomplete="name" maxlength="80"></label>
            <label>E-posta<input type="email" name="email" required autocomplete="email" maxlength="120" placeholder="yanıtı buraya göndereceğiz"></label>
          </div>
          <label id="c-order" hidden>Sipariş kodu <span class="c-hint">Ödeme sonrası ekranda ve e-postada gösterilen, CV ile başlayan kod</span><input type="text" name="order" autocomplete="off" maxlength="60" placeholder="CV…"></label>
          <label>Mesajınız<textarea name="message" rows="6" required minlength="10" maxlength="2000" placeholder="Ne oldu, ne bekliyordunuz? Ekran adı veya adım yazmanız çözümü hızlandırır."></textarea><span class="c-count" id="c-count" aria-hidden="true">0 / 2000</span></label>
          <p class="g-form-note">Mesajınız yalnızca size yanıt vermek için kullanılır ve form hizmeti (Web3Forms) üzerinden bize iletilir. Ayrıntılar: <a href="/kvkk-aydinlatma-metni">KVKK Aydınlatma Metni</a>.</p>
          <button type="submit" class="g-cta-btn">Mesajı gönder</button>
          <p class="c-status" id="g-contact-status" role="status" aria-live="polite"></p>
        </form>
        <div class="c-done" id="c-done" hidden tabindex="-1" role="status">
          <div class="c-done-icon" aria-hidden="true">✓</div>
          <h2>Mesajınız alındı</h2>
          <p>Yanıtımızı <b id="c-done-mail"></b> adresine göndereceğiz. İş günlerinde genellikle 1-2 gün içinde dönüyoruz.</p>
          <button type="button" class="c-link" id="c-again">Yeni mesaj yaz</button>
        </div>
      </div>
      <aside class="c-side">
        <section class="c-card">
          <h2>Önce bunlara bakın</h2>
          <a class="c-quick" href="/?restore=1"><b>Paketim görünmüyor</b><span>Sipariş kodu ve e-postanızla erişiminizi geri yükleyin.</span></a>
          <a class="c-quick" href="/#sss"><b>Sık sorulan sorular</b><span>Ücretsiz özellikler, ATS, İngilizce CV, verileriniz.</span></a>
          <a class="c-quick" href="/iptal-ve-iade"><b>İptal ve iade</b><span>Hangi durumlarda iade yapılır, nasıl istenir.</span></a>
          <a class="c-quick" href="/kvkk-aydinlatma-metni"><b>Kişisel verileriniz</b><span>Hangi veri nerede tutulur, haklarınız neler.</span></a>
        </section>
        <section class="c-card c-facts">
          <p><b>Yanıt süresi</b><span>İş günlerinde 1-2 gün</span></p>
          <p><b>Kurumsal kullanım</b><span>Kırtasiye, kariyer danışmanı ve kurslar için İşletme paketi: konu olarak “Kurumsal”ı seçin.</span></p>
        </section>
      </aside>
    </div>

    <section class="c-faq" aria-labelledby="c-faq-h">
      <h2 id="c-faq-h">Sık gelen sorular</h2>
      <details><summary>Ödeme yaptım ama paket açılmadı</summary><p>Ödeme onayı birkaç dakika sürebilir. Sayfayı yenileyin; açılmazsa menüden “Satın alımı geri yükle”ye sipariş kodunuzu ve ödemede kullandığınız e-postayı girin. Sorun sürerse formda “Sipariş / ödeme” konusunu seçip sipariş kodunuzu yazın.</p></details>
      <details><summary>Sipariş kodumu kaybettim</summary><p>Formda “Sipariş / ödeme” konusunu seçin; ödemede kullandığınız e-posta adresini ve yaklaşık ödeme tarihini yazın. Kontrol edip kodunuzu size iletiriz.</p></details>
      <details><summary>CV’m başka bilgisayarda görünmüyor</summary><p>CV’niz sunucumuzda değil, kullandığınız tarayıcıda saklanır. Menüden “Yedek al” ile indirdiğiniz dosyayı diğer cihazda “Yedeği geri yükle” ile açabilirsiniz.</p></details>
      <details><summary>Kişisel verilerimin silinmesini istiyorum</summary><p>Formda “Kişisel veri (KVKK) talebi” konusunu seçin; talebinizi en geç 30 gün içinde yanıtlarız. CV içeriğiniz zaten sunucumuzda tutulmaz.</p></details>
    </section>

    <section class="c-legal" aria-labelledby="c-legal-h">
      <h2 id="c-legal-h">Satıcı ve veri sorumlusu bilgileri</h2>
      <p class="c-legal-note">6563 sayılı Elektronik Ticaretin Düzenlenmesi Hakkında Kanun ve KVKK gereği yayımlanır.</p>
      {_seller_box}
    </section>
    </div>''' + _CONTACT_JS.replace('@@MAIL@@', SELLER['eposta']), False, True)

# LEGAL_ONLY=iletisim gibi verilirse yalnız o sayfalar yeniden yazılır (diğerlerinin "son güncelleme" tarihi değişmez)
_only = [x for x in _os.environ.get('LEGAL_ONLY', '').split(',') if x]
for slug, v in PAGES.items():
    if _only and slug not in _only:
        continue
    t, d, b = v[:3]
    open(f'{PUB}/{slug}.html', 'w', encoding='utf-8').write(_page(slug, t, d, b, v[3] if len(v) > 3 else True, v[4] if len(v) > 4 else False))

# _redirects ve sitemap'e ekle (tekrar çalıştırmada çoğaltmaz)
_rp = PUB + '/_redirects'
_r = open(_rp, encoding='utf-8').read()
_add = ''.join(f'/{s}    /{s}.html    200\n' for s in PAGES if f'/{s} ' not in _r)
if _add:
    _r = _r.replace('# Uygulama (SPA) yedek yönlendirmesi', _add + '\n# Uygulama (SPA) yedek yönlendirmesi')
    open(_rp, 'w', encoding='utf-8').write(_r)
_sp = PUB + '/sitemap.xml'
_s = open(_sp, encoding='utf-8').read()
if not _ph:
    _u = ''.join(f'  <url>\n    <loc>{SITE}/{s}</loc>\n    <lastmod>{_iso(s)}</lastmod>\n  </url>\n' for s in PAGES if f'{SITE}/{s}<' not in _s)
    _s = _s.replace('</urlset>', _u + '</urlset>'); open(_sp, 'w', encoding='utf-8').write(_s)
print('legal pages:', len(PAGES), '| satıcı bilgisi eksik' if _ph else '| tamam')
