# -*- coding: utf-8 -*-
# v9.6 dilekçe sayfalarının içeriği. Sayfayı dilekce_sayfa.py üretir; form → PDF aracı public/dilekce/ altında.
# Hukuki bilgiler genel niteliktedir: 4857 sayılı İş Kanunu (m.17, 24, 26, 27, 28, 59), 1475 sayılı İş Kanunu m.14 (kıdem),
# 7036 sayılı İş Mahkemeleri Kanunu (arabuluculuk, zamanaşımı), 4447 sayılı Kanun m.51 (işsizlik ödeneği).
UPDATED = '2026-12-17'

DISCLAIMER = ('Bu sayfa ve dilekçe aracı genel bilgi verir; hukuki danışmanlık değildir. Oluşan dilekçe resmî bir kurumca '
              'onaylanmış bir form değildir; bilgilerin doğruluğundan siz sorumlusunuz. Durumunuza özel soru için bir avukata, '
              'sendikanıza veya Çalışma ve Sosyal Güvenlik Bakanlığının ALO 170 hattına danışabilirsiniz.')

NOTICE_TABLE = [('6 aydan az', '2 hafta'), ('6 ay - 1,5 yıl', '4 hafta'), ('1,5 yıl - 3 yıl', '6 hafta'), ('3 yıldan fazla', '8 hafta')]

D = [
dict(
  slug='istifa-dilekcesi', type='istifa', short='İstifa Dilekçesi', nav='İstifa Dilekçesi',
  title='İstifa Dilekçesi Örneği: Doldur, PDF Olarak İndir (Ücretsiz)',
  mdesc='İstifa dilekçesi örneği ve ücretsiz oluşturucu: bilgilerinizi yazın, bildirim süreniz hesaplansın, imzaya hazır PDF indirin. Haklı nedenle istifa dahil.',
  kw='istifa dilekçesi, istifa dilekçesi örneği, istifa dilekçesi pdf, haklı nedenle istifa dilekçesi, istifa dilekçesi nasıl yazılır',
  h1='İstifa Dilekçesi Örneği ve Ücretsiz Oluşturucu',
  lede='Bilgilerinizi yazın; dilekçeniz yan tarafta anında oluşsun, bildirim süreniz İş Kanunu\'na göre hesaplansın. Hazır olunca imzaya uygun <strong>PDF olarak indirin</strong>. Üyelik gerekmez.',
  intro=[
    'İstifa dilekçesi, iş sözleşmenizi kendi isteğinizle sona erdirdiğinizi işverene yazılı olarak bildirdiğiniz belgedir. Kanun istifa için özel bir şekil öngörmez; ama yazılı ve imzalı bir dilekçe, ne zaman ve hangi şartlarla ayrıldığınızı kanıtlamanın en kolay yoludur.',
    'Aşağıdaki araç üç durumu kapsar: bildirim süresine uyarak istifa, işverenle anlaştığınız belirli bir son günle istifa ve <strong>haklı nedenle istifa</strong> (İş Kanunu m.24). Seçiminize göre metin değişir.',
  ],
  sample_title='Hazır İstifa Dilekçesi Örneği (Bildirim Süreli)',
  sample=dict(to='[ŞİRKET UNVANI]', subject='İstifa bildirimi', paras=[
    '[İşe giriş tarihi] tarihinden bu yana işyerinizde [görev] olarak çalışmaktayım.',
    'İş sözleşmemi kendi isteğimle feshettiğimi bildiririm. 4857 sayılı İş Kanunu\'nun 17. maddesi uyarınca [8] haftalık bildirim süreme uyacağım; bu süre [dilekçe tarihi] tarihinde başlayıp [bitiş tarihi] tarihinde sona erecektir.',
    'Ayrıca kullanmadığım yıllık izin sürelerime ait ücretin 4857 sayılı Kanun\'un 59. maddesi uyarınca ödenmesini ve tarafıma 4857 sayılı Kanun\'un 28. maddesi uyarınca çalışma belgesi verilmesini talep ederim.',
  ]),
  sample2_title='Haklı Nedenle İstifa Dilekçesi Örneği',
  sample2=dict(to='[ŞİRKET UNVANI]', subject='İş sözleşmesinin haklı nedenle feshi', paras=[
    '[İşe giriş tarihi] tarihinden bu yana işyerinizde [görev] olarak çalışmaktayım.',
    'İş sözleşmemi aşağıda belirttiğim nedenlerle feshetmek zorunda kaldım:',
    '– Ücretlerim kanuna ve sözleşmeye uygun şekilde, zamanında ödenmemektedir.',
    '– Yaptığım fazla çalışmaların ücreti ödenmemektedir.',
    'Bu nedenlerle iş sözleşmemi 4857 sayılı İş Kanunu\'nun 24. maddesi uyarınca haklı nedenle ve bildirim süresini beklemeksizin [dilekçe tarihi] tarihi itibarıyla feshediyorum.',
    'Kıdem tazminatımın ve ödenmemiş işçilik alacaklarımın (ücret, fazla çalışma ve kullanmadığım yıllık izin ücretleri dahil) tarafıma ödenmesini, 4857 sayılı Kanun\'un 28. maddesi uyarınca çalışma belgesi verilmesini talep ederim.',
  ]),
  steps=[
    '<strong>Tarih:</strong> Dilekçeyi teslim edeceğiniz günün tarihini yazın. Bildirim süresi, dilekçenin işverene ulaştığı günden başlar.',
    '<strong>Muhatap:</strong> Şirketin tam unvanını (ör. "… Ltd. Şti.", "… A.Ş.") yazın; büyük şirketlerde "İnsan Kaynakları Müdürlüğüne", küçük işyerlerinde "Yönetimine" uygundur.',
    '<strong>Kimlik ve görev:</strong> Ad soyad, görev ve işe giriş tarihi yeterlidir. T.C. kimlik numarası, adres ve telefon isteğe bağlıdır; işveren sizi tanıyorsa yazmak zorunda değilsiniz.',
    '<strong>Ayrılış şekli:</strong> Bildirim süresine uyacak mısınız, işverenle bir son gün mü kararlaştırdınız, yoksa haklı bir nedenle hemen mi ayrılıyorsunuz? Metin buna göre kurulur.',
    '<strong>Talepler:</strong> Kullanmadığınız yıllık izinlerin ücretini ve çalışma belgesini dilekçede istemek, sonradan yazışma gereğini azaltır.',
    '<strong>İmza:</strong> PDF\'i yazdırın, adınızın altındaki "İmza" yazısının üstünü elle imzalayın ve iki nüsha olarak teslim edin.',
  ],
  sections=[
    ('Bildirim süresi: kaç hafta önceden haber vermelisiniz?', 'table', None),
    ('Bildirim süresine uymazsanız ne olur?', 'p', [
      'Belirsiz süreli iş sözleşmesini bildirim süresine uymadan sona erdiren taraf, karşı tarafa bildirim süresine ait ücret tutarında <strong>ihbar tazminatı</strong> ödemekle yükümlüdür (4857 s. Kanun m.17). Yani "yarından itibaren gelmiyorum" diyen işçiden işveren bu tutarı isteyebilir.',
      'İşverenle daha erken bir son gün üzerinde anlaştıysanız araçta "Belirli bir son çalışma günüyle" seçeneğini kullanın. Araç, seçtiğiniz gün yasal süreden önceyse sizi uyarır. Anlaşmayı yazılı almanız, ileride doğabilecek tartışmayı önler.',
      'Bildirim süresinin nasıl hesaplandığını ve iş arama iznini <a href="/ihbar-dilekcesi">ihbar dilekçesi</a> sayfamızda ayrıntılı anlattık.',
    ]),
    ('İstifa edince kıdem tazminatı alınır mı?', 'p', [
      'Kural olarak hayır: kendi isteğiyle ve haklı bir neden göstermeden istifa eden işçi kıdem tazminatı alamaz. Ancak 1475 sayılı İş Kanunu\'nun hâlâ yürürlükte olan 14. maddesi bazı ayrılışlarda kıdem tazminatı hakkı tanır:',
      ('ul', [
        'İşçinin İş Kanunu m.24\'teki haklı nedenlerle sözleşmeyi feshetmesi',
        'Muvazzaf askerlik ödevi nedeniyle ayrılma',
        'Yaşlılık aylığı bağlanması veya SGK\'dan kıdem tazminatına esas yazı alınması (emeklilik için yaş dışındaki şartları tamamlama)',
        'Kadın işçinin evlilik tarihinden itibaren bir yıl içinde kendi isteğiyle ayrılması',
      ]),
      'Her durumda aynı işverene bağlı olarak en az bir yıl çalışmış olmak gerekir. Hesaplama ve talep için <a href="/kidem-tazminati-dilekcesi">kıdem tazminatı dilekçesi</a> sayfasına bakın.',
    ]),
    ('Haklı nedenle istifa (İş Kanunu m.24)', 'p', [
      'İşçi; sağlık sebepleri, ahlak ve iyi niyet kurallarına uymayan haller ve zorlayıcı sebepler varsa sözleşmeyi bildirim süresini beklemeden feshedebilir. Uygulamada en sık görülen nedenler:',
      ('ul', [
        'Ücretin kanuna veya sözleşmeye uygun şekilde ödenmemesi, sürekli geciktirilmesi',
        'Fazla çalışma ücretlerinin ödenmemesi',
        'Sigorta primlerinin gerçek ücret üzerinden bildirilmemesi veya eksik gün bildirilmesi',
        'İşveren veya vekilinin onur kırıcı söz ve davranışları, cinsel taciz, yıldırma (mobbing)',
        'Çalışma koşullarının işçinin rızası olmadan esaslı şekilde ağırlaştırılması',
      ]),
      'Dilekçede nedeni açık ve somut yazın; sonradan dilekçede olmayan bir nedene dayanmak zorlaşabilir. Ahlak ve iyi niyet kurallarına aykırılığa dayanan fesih hakkı, durumun öğrenildiği günden itibaren 6 iş günü ve her hâlde olayın üzerinden bir yıl geçtikten sonra kullanılamaz (m.26). Süregelen durumlarda bu sürenin nasıl uygulanacağı olaya göre değişir; haklı fesihten önce bir avukata veya sendikanıza danışmanız iyi olur.',
    ]),
    ('İstifa edince işsizlik maaşı alınır mı?', 'p', [
      'Kendi isteğinizle istifa ederseniz işsizlik ödeneği alamazsınız. İş Kanunu m.24\'teki haklı nedenlerle sözleşmeyi siz feshettiyseniz ve diğer şartları (son 120 gün kesintisiz çalışma, son 3 yılda en az 600 gün prim) sağlıyorsanız işsizlik ödeneğine başvurabilirsiniz. Başvuru, işten ayrıldıktan sonraki 30 gün içinde İŞKUR\'a yapılır.',
    ]),
    ('Dilekçe nasıl teslim edilir?', 'p', [
      ('ul', [
        '<strong>Elden, iki nüsha:</strong> Birini işverene verin, diğerine teslim alan kişinin adını, imzasını ve tarihi (varsa şirket kaşesini) attırıp saklayın.',
        '<strong>Noter ihtarnamesi:</strong> İşveren dilekçeyi almıyorsa en güvenli yol budur; tebliğ tarihi resmî olarak belgelenir.',
        '<strong>KEP veya iadeli taahhütlü posta:</strong> İşverenin kayıtlı elektronik posta (KEP) adresi varsa KEP ile gönderebilirsiniz. Sıradan e-posta tek başına zayıf bir kanıttır.',
      ]),
      'Ayrıldıktan sonra e-Devlet\'te SGK hizmet dökümünüzden işten çıkış kaydınızı kontrol edin; işveren işten ayrılış bildirgesini 10 gün içinde vermekle yükümlüdür.',
    ]),
  ],
  mist=[
    'Tarih yazmamak veya teslim nüshasına alındı imzası almamak',
    'Bildirim süresine uymadan işi bırakıp ihbar tazminatı riskini hesaba katmamak',
    'Haklı nedenle ayrılırken nedeni yazmamak; "kendi isteğimle" ifadesi kıdem hakkınızı tartışmalı hâle getirebilir',
    'Dilekçeye öfkeli, suçlayıcı ifadeler eklemek; somut olgu yazmak yeterlidir',
    'Boş kâğıda veya tarihi boş bırakılmış metne imza atmak',
  ],
  faq=[
    ('İstifa dilekçesi el yazısıyla mı yazılmalı?', 'Hayır. Kanun el yazısı şartı aramaz; bilgisayarda hazırlanıp yazdırılan ve elle imzalanan dilekçe geçerlidir. Önemli olan tarihli ve imzalı olması ve işverene ulaştığının kanıtlanabilmesidir.'),
    ('İstifa dilekçesini işveren kabul etmezse ne olur?', 'İstifa, işverenin onayına bağlı değildir; bildirimin işverene ulaşmasıyla sonuç doğurur. İşveren dilekçeyi teslim almıyorsa noter aracılığıyla ihtarname gönderebilir veya KEP kullanabilirsiniz.'),
    ('İstifa dilekçesinde neden yazmak zorunlu mu?', 'Kendi isteğinizle istifa ediyorsanız neden yazmak zorunlu değildir. Haklı nedenle istifa ediyorsanız nedeni açık ve somut şekilde yazmanız önemlidir; çünkü kıdem tazminatı ve işsizlik ödeneği hakkı bu nedene dayanır.'),
    ('İstifa eden işçi yıllık izin ücretini alabilir mi?', 'Evet. İş sözleşmesi hangi nedenle sona ererse ersin, kullanılmayan yıllık izin sürelerine ait ücret işçiye ödenir (4857 s. Kanun m.59). Dilekçede bunu ayrıca talep edebilirsiniz.'),
    ('İstifa ettikten sonra vazgeçebilir miyim?', 'İstifa bildirimi işverene ulaştıktan sonra tek taraflı olarak geri alınamaz. Ancak işveren kabul ederse çalışmaya devam edebilirsiniz; bu durumu yazılı olarak kayda geçirmeniz iyi olur.'),
    ('Bu araç bilgilerimi kaydediyor mu?', 'Hayır, sunucuya gönderilmez. Yazdıklarınız yalnızca kendi tarayıcınızda işlenir ve bir sonraki ziyaretiniz için bu tarayıcıda saklanır; "Formu Temizle" ile silebilirsiniz.'),
  ],
  related=['ihbar-dilekcesi', 'kidem-tazminati-dilekcesi', 'dilekce-ornekleri', 'cv-nasil-hazirlanir', 'is-basvuru-e-postasi-ornegi', 'mulakat-sorulari-ve-cevaplari'],
),
dict(
  slug='ihbar-dilekcesi', type='ihbar', short='İhbar Dilekçesi', nav='İhbar Dilekçesi',
  title='İhbar Dilekçesi Örneği: Bildirim Süresi Hesaplı, PDF İndir',
  mdesc='İhbar dilekçesi örneği: çalışma sürenize göre 2-8 haftalık bildirim süresi ve sona erme tarihi otomatik hesaplanır. İmzaya hazır PDF ücretsiz.',
  kw='ihbar dilekçesi, ihbar dilekçesi örneği, ihbar süreli istifa dilekçesi, bildirim süresi hesaplama, ihbar süresi kaç hafta, iş arama izni',
  h1='İhbar Dilekçesi Örneği: Bildirim Süreniz Otomatik Hesaplanır',
  lede='İşe giriş ve bildirim tarihinizi girin; İş Kanunu m.17\'ye göre <strong>bildirim süreniz ve sözleşmenin sona ereceği tarih</strong> hesaplansın, dilekçeniz hazır olsun. İmzaya uygun PDF ücretsiz.',
  intro=[
    'İhbar dilekçesi (bildirim süreli fesih dilekçesi), işten ayrılacağınızı kanundaki bildirim süresine uyarak önceden haber verdiğiniz dilekçedir. Bildirim süresi boyunca çalışmaya ve ücret almaya devam edersiniz; süre bitince iş sözleşmeniz sona erer.',
    'Bu dilekçeyi doğru tarihle vermek iki açıdan önemlidir: süreye uyduğunuzu kanıtlarsınız ve işverenin sizden ihbar tazminatı istemesinin önüne geçersiniz.',
  ],
  sample_title='Hazır İhbar Dilekçesi Örneği',
  sample=dict(to='[ŞİRKET UNVANI]', subject='Bildirim süreli fesih (ihbar) bildirimi', paras=[
    '[İşe giriş tarihi] tarihinden bu yana işyerinizde [görev] olarak çalışmaktayım.',
    'İş sözleşmemi 4857 sayılı İş Kanunu\'nun 17. maddesine göre bildirim süresine uyarak feshettiğimi bildiririm. İşyerindeki çalışma sürem [3 yıl 9 ay] olduğundan yasal bildirim sürem [8] haftadır. Bildirim süresi [dilekçe tarihi] tarihinde başlayıp [bitiş tarihi] tarihinde sona erecek ve iş sözleşmem bu tarih itibarıyla sona erecektir.',
    '4857 sayılı Kanun\'un 27. maddesinde düzenlenen iş arama izin saatlerimi birleştirerek bildirim süresinin sonunda toplu olarak kullanmak istediğimi bildiririm.',
    'Ayrıca kullanmadığım yıllık izin sürelerime ait ücretin 4857 sayılı Kanun\'un 59. maddesi uyarınca ödenmesini ve tarafıma 4857 sayılı Kanun\'un 28. maddesi uyarınca çalışma belgesi verilmesini talep ederim.',
  ]),
  steps=[
    '<strong>İşe giriş tarihi:</strong> SGK hizmet dökümünüzdeki bu işyerine giriş tarihinizi yazın. Süre buna göre hesaplanır.',
    '<strong>Dilekçe tarihi:</strong> Dilekçeyi işverene teslim edeceğiniz günü seçin. Bildirim süresi bildirimin karşı tarafa ulaştığı günden başlar.',
    '<strong>Sözleşmedeki süre:</strong> İş sözleşmenizde kanundan uzun bir bildirim süresi varsa hafta olarak yazın; kanundaki süreler asgaridir.',
    '<strong>İş arama izni:</strong> Bildirim süresi içinde iş arama izninizi günlük mü yoksa toplu mu kullanmak istediğinizi seçin.',
    '<strong>Kontrol:</strong> Yan taraftaki kutuda hesaplanan süreyi ve son günü kontrol edin, sonra PDF\'i indirip imzalayın.',
  ],
  sections=[
    ('Bildirim (ihbar) süreleri tablosu', 'table', None),
    ('Hesaplama örneği', 'p', [
      '01.03.2023 tarihinde işe başlayan ve 17.12.2026 tarihinde dilekçesini veren bir çalışanın çalışma süresi 3 yıl 9 aydır. Üç yıldan fazla çalıştığı için bildirim süresi 8 haftadır; bildirim 17.12.2026\'da başlar ve iş sözleşmesi 11.02.2027 tarihinde sona erer.',
      'Kanundaki süreler asgaridir; iş sözleşmesi veya toplu iş sözleşmesiyle artırılabilir, azaltılamaz. Deneme süresi içindeki ayrılışlarda bildirim süresi aranmaz.',
    ]),
    ('İhbar tazminatı nedir?', 'p', [
      'Bildirim süresine uymadan sözleşmeyi sona erdiren taraf, karşı tarafa bildirim süresine ait ücret tutarında ihbar tazminatı öder (m.17). İşveren, bildirim süresine ait ücreti peşin ödeyerek sözleşmeyi hemen de sona erdirebilir.',
      'İşçi sözleşmeyi haklı nedenle (m.24) feshettiğinde bildirim süresi aranmaz ve işçi ihbar tazminatı ödemez; ama kendisi de ihbar tazminatı alamaz. Haklı nedenle ayrılıyorsanız <a href="/istifa-dilekcesi">istifa dilekçesi</a> aracındaki "Haklı nedenle" seçeneğini kullanın.',
    ]),
    ('İş arama izni (m.27)', 'p', [
      'Kanuna göre işveren, bildirim süreleri içinde işçiye yeni bir iş bulması için iş saatleri içinde ve ücret kesintisi yapmadan <strong>günde en az 2 saat</strong> iş arama izni vermek zorundadır. İşçi isterse bu saatleri birleştirerek toplu kullanabilir; bunu işverene bildirmesi gerekir. İzni vermeyen veya eksik kullandıran işveren, o süreye ait ücreti öder.',
      'İşçinin kendi istifasında da bu iznin verilmesi gerekip gerekmediği konusunda farklı görüşler bulunur. Dilekçede iznin nasıl kullanılacağını belirtmek ve işverenle konuşmak en sağlıklı yoldur.',
    ]),
    ('Bildirim süresi içinde nelere dikkat edilmeli?', 'p', [
      ('ul', [
        'Bildirim süresi içinde normal çalışma düzeniniz ve ücretiniz devam eder.',
        'Yıllık ücretli izin, bildirim süresi içinde kullandırılamaz (m.59); kullanılmayan izinlerin ücreti sözleşme bitince ödenir.',
        'Son gün yaklaşırken çalışma belgesini (m.28) ve ödemelerin dökümünü isteyin.',
        'Yeni iş için CV\'nizi şimdiden güncelleyin; <a href="/ozgecmis-ornekleri">özgeçmiş örneklerimiz</a> mesleğinize göre hazır metin içerir.',
      ]),
    ]),
  ],
  mist=[
    'Bildirim süresini dilekçeyi yazdığınız günden değil, işverene ulaştığı günden saymayı unutmak',
    'Sözleşmede daha uzun bir süre yazdığını kontrol etmemek',
    'Bildirim süresi içinde işe gitmeyi bırakmak',
    'İş arama izninin nasıl kullanılacağını yazılı bildirmemek',
    'Teslim nüshasına tarih ve alındı imzası almamak',
  ],
  faq=[
    ('İhbar süresi kaç hafta?', 'İş Kanunu m.17\'ye göre çalışma süresi 6 aydan az olana 2 hafta, 6 ay ile 1,5 yıl arası olana 4 hafta, 1,5 ile 3 yıl arası olana 6 hafta, 3 yıldan fazla olana 8 haftadır. Bu süreler sözleşmeyle artırılabilir.'),
    ('İhbar süresi hangi günden başlar?', 'Bildirimin karşı tarafa ulaştığı günden başlar. Bu yüzden dilekçeyi teslim ettiğiniz günün tarihini yazmanız ve teslim nüshasına tarihli alındı imzası almanız önemlidir.'),
    ('İhbar süresinde çalışmak zorunlu mu?', 'Evet, bildirim süresi boyunca iş sözleşmesi devam eder; çalışmaya devam eder ve ücretinizi alırsınız. İşveren bu sürenin ücretini peşin ödeyerek sizi daha erken çıkarabilir.'),
    ('İstifa eden işçi ihbar tazminatı alır mı?', 'Hayır. İhbar tazminatını, bildirim süresine uymadan sözleşmeyi sona erdiren taraf öder. Kendi isteğiyle istifa eden işçi ihbar tazminatı alamaz; süreye uymazsa işverene ödemesi gerekebilir.'),
    ('İş arama izni toplu kullanılabilir mi?', 'Evet. İşçi iş arama izin saatlerini birleştirerek toplu kullanabilir; bunu işverene bildirmesi gerekir. Toplu kullanım genellikle bildirim süresinin son günlerine denk getirilir.'),
    ('Deneme süresinde ihbar süresi var mı?', 'Hayır. Deneme süresi içinde taraflar sözleşmeyi bildirim süresine gerek olmadan ve tazminatsız feshedebilir; çalışılan günlerin ücreti ödenir.'),
  ],
  related=['istifa-dilekcesi', 'kidem-tazminati-dilekcesi', 'dilekce-ornekleri', 'ozgecmis-ornekleri', 'kariyer-degisikligi-cv', 'linkedin-profili-nasil-hazirlanir'],
),
dict(
  slug='kidem-tazminati-dilekcesi', type='kidem', short='Kıdem Tazminatı Dilekçesi', nav='Kıdem Tazminatı Dilekçesi',
  title='Kıdem Tazminatı Talep Dilekçesi Örneği: Doldur, PDF İndir',
  mdesc='Kıdem tazminatı talep dilekçesi örneği: kimler alır, nasıl hesaplanır? Bilgilerinizi yazın; kıdem, ihbar ve izin alacaklarını isteyen PDF hazır olsun.',
  kw='kıdem tazminatı dilekçesi, kıdem tazminatı talep dilekçesi örneği, kıdem tazminatı nasıl istenir, kıdem tazminatı hesaplama, ihbar tazminatı talep dilekçesi',
  h1='Kıdem Tazminatı Talep Dilekçesi Örneği ve Oluşturucu',
  lede='Çalışma tarihlerinizi ve ayrılış şeklinizi seçin; kıdem, ihbar, yıllık izin ve fazla çalışma alacaklarınızı isteyen dilekçe hazır olsun. <strong>İmzaya hazır PDF ücretsiz</strong>, bilgileriniz sunucuya gönderilmez.',
  intro=[
    'Kıdem tazminatı talep dilekçesi, iş sözleşmeniz sona erdiğinde ödenmeyen kıdem tazminatınızı ve diğer işçilik alacaklarınızı işverenden yazılı olarak istediğiniz dilekçedir. Yazılı talep, ödemenin ne zamandan beri geciktiğini göstermek ve sonraki adımlar (arabuluculuk) için önemli bir belgedir.',
    'Aşağıdaki araç ayrılış şeklinize göre doğru cümleyi kurar; emeklilik, askerlik ve evlilik nedeniyle ayrılışta gereken belgeyi ekler listesine kendisi yazar.',
  ],
  sample_title='Hazır Kıdem Tazminatı Talep Dilekçesi Örneği',
  sample=dict(to='[ŞİRKET UNVANI]', subject='Kıdem tazminatı ve işçilik alacaklarının ödenmesi talebi', paras=[
    '[İşe giriş tarihi] - [Ayrılış tarihi] tarihleri arasında işyerinizde [görev] olarak çalıştım (toplam çalışma sürem [3 yıl 8 ay]).',
    'İş sözleşmem [ayrılış tarihi] tarihinde tarafınızca feshedilmiştir.',
    'Bu nedenle kıdem tazminatımın, ihbar tazminatımın ve kullanmadığım yıllık izin sürelerime ait ücretin bu dilekçenin tarafınıza ulaşmasından itibaren 7 gün içinde aşağıda bilgileri yer alan banka hesabıma ödenmesini talep ederim. Kıdem tazminatının geç ödenmesi halinde 1475 sayılı İş Kanunu\'nun 14. maddesi uyarınca işleyecek faize ilişkin haklarım saklıdır.',
    'Talebimin karşılanmaması halinde yasal haklarımı kullanacağımı, bu kapsamda öncelikle arabulucuya başvuracağımı bildiririm.',
  ]),
  steps=[
    '<strong>Tarihler:</strong> İşe giriş ve işten ayrılış (fesih) tarihlerinizi SGK hizmet dökümünüzle karşılaştırarak yazın.',
    '<strong>Ayrılış şekli:</strong> İşveren mi feshetti, siz mi haklı nedenle ayrıldınız, yoksa emeklilik, askerlik veya evlilik nedeniyle mi? Kıdem hakkı bu seçime bağlıdır.',
    '<strong>Alacaklar:</strong> Kıdem tazminatına ek olarak ödenmeyen ihbar tazminatı, yıllık izin ücreti, ücret ve fazla çalışma alacaklarını işaretleyin.',
    '<strong>Ödeme:</strong> IBAN yazarsanız ödeme o hesaba istenir; süre olarak 7, 10 veya 15 gün seçebilirsiniz.',
    '<strong>Gönderim:</strong> PDF\'i imzalayıp iki nüsha teslim edin veya noter ihtarnamesiyle gönderin; tebliğ tarihi faiz ve süreler açısından önemlidir.',
  ],
  sections=[
    ('Kimler kıdem tazminatı alabilir?', 'p', [
      'Kıdem tazminatı 1475 sayılı İş Kanunu\'nun 14. maddesine göre ödenir. Aynı işverene bağlı olarak <strong>en az bir yıl</strong> çalışmış olmak ve sözleşmenin şu yollardan biriyle sona ermesi gerekir:',
      ('ul', [
        'İşverenin sözleşmeyi feshetmesi (ahlak ve iyi niyet kurallarına aykırı davranış nedeniyle yapılan fesih hariç)',
        'İşçinin sözleşmeyi İş Kanunu m.24\'teki haklı nedenlerle feshetmesi',
        'Muvazzaf askerlik ödevi',
        'Yaşlılık aylığı bağlanması veya SGK\'dan kıdem tazminatına esas yazı alınması',
        'Kadın işçinin evlilikten itibaren bir yıl içinde kendi isteğiyle ayrılması',
        'İşçinin ölümü (bu durumda hak mirasçılarına geçer)',
      ]),
      'Haklı bir neden göstermeden kendi isteğinizle istifa ettiyseniz kıdem tazminatı hakkınız olmaz. İstifa dilekçesi hazırlıyorsanız <a href="/istifa-dilekcesi">istifa dilekçesi</a> sayfasına bakın.',
    ]),
    ('Kıdem tazminatı nasıl hesaplanır?', 'p', [
      'Her tam çalışma yılı için <strong>30 günlük brüt ücret</strong> ödenir; bir yıldan artan süreler için de oranlama yapılır. Hesaba son brüt ücret ile düzenli ödenen yol, yemek gibi para veya parayla ölçülebilen yardımlar katılır (giydirilmiş ücret).',
      'Bir yıl için ödenecek tutar, yılda iki kez (Ocak ve Temmuz) güncellenen <strong>kıdem tazminatı tavanını</strong> geçemez. Kıdem tazminatından yalnızca damga vergisi (binde 7,59) kesilir; tavan tutarına kadar gelir vergisinden istisnadır.',
      ('example', 'Örnek: Giydirilmiş brüt ücreti 40.000 TL olan ve 3 yıl 8 ay çalışan biri için (tutarın tavanın altında olduğu varsayımıyla) 40.000 × 3 = 120.000 TL ve 40.000 × 8 / 12 = 26.666,67 TL; toplam 146.666,67 TL brüt. Damga vergisi (binde 7,59) 1.113,20 TL düşülünce net tutar 145.553,47 TL olur.'),
      'Tavan tutarı ve sizin giydirilmiş ücretiniz değişkendir; kesin tutar için bordrolarınızı ve güncel tavanı kontrol edin.',
    ]),
    ('İhbar tazminatı ve diğer alacaklar', 'p', [
      'İşveren sözleşmeyi bildirim süresi vermeden veya bu sürenin ücretini ödemeden feshettiyse kıdem tazminatına ek olarak <strong>ihbar tazminatı</strong> da isteyebilirsiniz. Süreler çalışma sürenize göre 2 ile 8 hafta arasındadır; ayrıntı <a href="/ihbar-dilekcesi">ihbar dilekçesi</a> sayfasında.',
      'Sözleşme hangi nedenle biterse bitsin kullanılmayan yıllık izinlerin ücreti (m.59), ödenmemiş ücretler ve fazla çalışma ücretleri de istenebilir. Araç bu alacakları tek dilekçede toplar.',
    ]),
    ('Ödeme ne zaman yapılmalı, gecikirse ne olur?', 'p', [
      'Kıdem tazminatı sözleşmenin sona erdiği anda muaccel olur, yani ödenmesi gerekir. Zamanında ödenmezse gecikilen süre için <strong>mevduata uygulanan en yüksek faiz</strong> işler (1475 s. Kanun m.14). Dilekçede bu hakkınızı saklı tutmanız yeterlidir.',
    ]),
    ('Ödenmezse ne yapılır: arabuluculuk ve zamanaşımı', 'p', [
      ('ul', [
        '<strong>Arabuluculuk zorunlu:</strong> Kıdem, ihbar ve diğer işçilik alacakları için dava açmadan önce arabulucuya başvurmak zorunludur (7036 s. İş Mahkemeleri Kanunu m.3). Başvuru, adliyelerdeki arabuluculuk bürolarına yapılır.',
        '<strong>Zamanaşımı:</strong> Kıdem tazminatı, ihbar tazminatı ve yıllık izin ücreti için zamanaşımı süresi sözleşmenin sona ermesinden itibaren 5 yıldır.',
        '<strong>Belgeler:</strong> Bordrolar, banka ödeme dökümleri, SGK hizmet dökümü, varsa yazışmalar ve tanık bilgileri işinizi kolaylaştırır.',
      ]),
    ]),
  ],
  mist=[
    'Kendi isteğiyle istifa edip haklı bir neden yokken kıdem tazminatı istemek',
    'Ücreti net yerine brüt üzerinden hesaplamamak veya düzenli yardımları hesaba katmamak',
    'Dilekçeyi kanıtlanabilir şekilde göndermemek (tebliğ tarihi önemlidir)',
    'Emeklilik nedeniyle ayrılışta SGK yazısını eklememek',
    'Ödenmeyen alacakları ayrı ayrı yazmamak; sonradan hangi kaleme itiraz edildiği karışır',
  ],
  faq=[
    ('Kıdem tazminatı için kaç yıl çalışmak gerekir?', 'Aynı işverene bağlı olarak en az bir yıl çalışmış olmak gerekir. Bir yılı dolduranlara her tam yıl için 30 günlük brüt ücret, artan süreler için oranlı tutar ödenir.'),
    ('İstifa eden kıdem tazminatı alabilir mi?', 'Haklı bir neden olmadan kendi isteğiyle istifa eden alamaz. İş Kanunu m.24\'teki haklı nedenlerle ayrılan, emeklilik için SGK yazısı alan, askere giden veya evlilikten itibaren bir yıl içinde ayrılan kadın işçi kıdem tazminatı alabilir.'),
    ('Kıdem tazminatı ne zaman ödenir?', 'Sözleşme sona erdiğinde ödenmesi gerekir. Gecikme hâlinde mevduata uygulanan en yüksek faiz işler. Ödeme yapılmazsa dava açmadan önce arabulucuya başvurmak zorunludur.'),
    ('Kıdem tazminatından vergi kesilir mi?', 'Kıdem tazminatından yalnızca damga vergisi (binde 7,59) kesilir; tavan tutarına kadar gelir vergisinden istisnadır.'),
    ('Kıdem tazminatı dilekçesi noterden mi gönderilmeli?', 'Zorunlu değildir; iki nüsha elden teslim edip birine alındı imzası almak da yeterlidir. İşveren dilekçeyi almıyorsa veya ödeme tarihinin kesin olarak belgelenmesini istiyorsanız noter ihtarnamesi en güvenli yoldur.'),
    ('Kıdem tazminatında zamanaşımı ne kadar?', 'Kıdem tazminatı için zamanaşımı, iş sözleşmesinin sona erdiği tarihten itibaren 5 yıldır. İhbar tazminatı ve yıllık izin ücreti için de süre 5 yıldır.'),
  ],
  related=['istifa-dilekcesi', 'ihbar-dilekcesi', 'dilekce-ornekleri', 'ozgecmis-ornekleri', 'cv-nasil-hazirlanir', 'cv-de-bosluk-nasil-aciklanir'],
),
]

HUB = dict(
  slug='dilekce-ornekleri', short='Dilekçe Örnekleri', nav='Tüm Dilekçe Örnekleri',
  title='İş Hayatı Dilekçe Örnekleri: İstifa, İhbar, Kıdem Tazminatı (PDF)',
  mdesc='İstifa, ihbar ve kıdem tazminatı dilekçesi örnekleri: formu doldurun, imzaya hazır PDF indirin. Ücretsiz, üyeliksiz; bilgileriniz sunucuya gitmez.',
  kw='dilekçe örnekleri, iş dilekçesi, istifa dilekçesi, ihbar dilekçesi, kıdem tazminatı dilekçesi, işten ayrılma dilekçesi',
  h1='İş Hayatı Dilekçe Örnekleri',
  lede='İşten ayrılırken en çok gereken üç dilekçe tek yerde: formu doldurun, metin İş Kanunu\'na uygun cümlelerle kurulsun, <strong>imzaya hazır PDF</strong> indirin. Ücretsiz ve üyeliksiz.',
  desc={
    'istifa-dilekcesi': 'Kendi isteğinizle, belirli bir son günle veya haklı nedenle (m.24) istifa. Bildirim süresi otomatik hesaplanır.',
    'ihbar-dilekcesi': 'Bildirim süresine uyarak ayrılma. 2-8 haftalık süre, sona erme tarihi ve iş arama izni tercihi.',
    'kidem-tazminati-dilekcesi': 'Ödenmeyen kıdem, ihbar, yıllık izin ve fazla çalışma alacaklarını yazılı isteme.',
  },
  which=[
    ('Kendi isteğimle ayrılıyorum', 'istifa-dilekcesi', 'İstifa dilekçesi (bildirim süreli)'),
    ('Haber verme süremi netleştirmek istiyorum', 'ihbar-dilekcesi', 'İhbar dilekçesi'),
    ('Maaşım, mesaim ya da sigortam düzgün ödenmiyor', 'istifa-dilekcesi', 'Haklı nedenle istifa dilekçesi'),
    ('İşveren beni çıkardı ama ödeme yapmadı', 'kidem-tazminati-dilekcesi', 'Kıdem tazminatı talep dilekçesi'),
    ('Emeklilik, askerlik veya evlilik nedeniyle ayrıldım', 'kidem-tazminati-dilekcesi', 'Kıdem tazminatı talep dilekçesi'),
  ],
  tips=[
    'Dilekçeyi teslim ettiğiniz günün tarihini yazın; süreler bildirimin işverene ulaştığı günden başlar.',
    'İki nüsha hazırlayın; birine teslim alanın adını, imzasını ve tarihi attırıp saklayın.',
    'İşveren dilekçeyi almıyorsa noter ihtarnamesi veya KEP ile gönderin.',
    'Haklı nedenle ayrılıyorsanız nedeni açık ve somut yazın.',
    'Boş veya tarihi doldurulmamış kâğıda imza atmayın.',
  ],
  faq=[
    ('Bu dilekçeler resmî bir kurum tarafından onaylı mı?', 'Hayır. İşverene verilen dilekçelerin resmî bir formu yoktur; buradaki metinler İş Kanunu\'ndaki düzenlemelere göre hazırlanmış genel örneklerdir. İçeriği kendi durumunuza göre kontrol etmeniz gerekir.'),
    ('Dilekçe aracı ücretli mi?', 'Hayır. Dilekçeyi oluşturmak, PDF indirmek, yazdırmak ve metni kopyalamak ücretsizdir; üyelik gerekmez.'),
    ('Yazdığım bilgiler nereye gidiyor?', 'Hiçbir yere. Form tamamen tarayıcınızda çalışır; bilgiler sunucuya gönderilmez, yalnızca bu tarayıcıda saklanır ve "Formu Temizle" ile silinir.'),
    ('Dilekçeyi Word olarak alabilir miyim?', 'Araçtaki "Metni Kopyala" düğmesiyle metni kopyalayıp Word\'e veya e-postaya yapıştırabilirsiniz. İmza için PDF\'i yazdırmanız daha pratiktir.'),
  ],
  related=['istifa-dilekcesi', 'ihbar-dilekcesi', 'kidem-tazminati-dilekcesi', 'ozgecmis-ornekleri', 'cv-nasil-hazirlanir', 'is-basvuru-e-postasi-ornegi'],
)
