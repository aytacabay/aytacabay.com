# aytacabay.com

Aytaç Abay için ücretsiz, statik bir uygulama vitrini. GitHub Pages için yapılandırılmış alan adı `aytacabay.com`.

## Ne var

- Ana sayfa yüklenirken hareketli simge görünür. Boş katalog ve bağlantı hatası için ayrı mesajlar vardır.
- Uygulama eklendiyse tam ekran, yatay kaydırmalı vitrin. Her uygulama bir slayttır.
- Uygulamaya tıklanınca detay sayfası açılır: adın altında gizlilik ve kullanım bağlantıları, hakkında metni, ekran görüntüleri, mağaza/indirme bağlantıları.
- Her uygulamanın kendi gizlilik politikası ve kullanım koşulları sayfası vardır. Bu sayfalar mağaza kaydına yapıştırılabilecek sabit adreslerdir:
  - `gizlilik.html?id=uygulama-adi`
  - `kosullar.html?id=uygulama-adi`
- Yönetim paneli: `admin.html` (oturum için önce `login.html`)

Yönetim panelinde ad, kısa açıklama, hakkında metni, ikon, mağaza/indirme bağlantıları, ekran görüntüsü yükleme, gizlilik politikası ve kullanım koşulları eklenip düzenlenebilir. Uygulama silinebilir, vitrin sırası değiştirilebilir, taslak veya yayında olarak işaretlenebilir ve kaydetmeden genel sayfa önizlenebilir. Kayıttan sonra mağaza için sayfa adresleri panelde görünür. Vitrinde yalnızca yayında olan uygulamalar görünür.

## Tema ve yararlı siteler

Sayfa başlığındaki düğme açık ve koyu görünüm arasında geçiş yapar. İlk açılışta sistem tercihi kullanılır. Önceden Araçlar sayfasında seçilen tema da dahil olmak üzere seçim tarayıcıdaki tüm sayfalarda ve sekmelerde geçerlidir.

Yönetim panelindeki **Özel site notlarım** bölümünde başlık, bağlantı ve not saklayabilir, arama yapabilir ve kayıtları düzenleyebilirsiniz. Yalnızca HTTP ve HTTPS bağlantıları kabul edilir. Kayıtlar yönetici adına göre bu tarayıcının yerel depolamasında tutulur. Site verileri temizlenirse silinir. Başka cihaza taşımak için JSON olarak dışa ve içe aktarın. Aynı adres ikinci kez eklenmez. Kayıtlar ve yedekler şifrelenmez. Parola veya erişim anahtarı kaydetmeyin.

## Hakkımda

Vitrinin üst menüsündeki **Hakkımda** bağlantısı `hakkimda.html` sayfasını açar. Dil bağlantıları `?lang=tr` ve `?lang=en` ile paylaşılabilir. Profil yalnızca kendi sayfası veya paneldeki profil düzenleyicisi açıldığında okunur.

Yönetim panelindeki uygulama listesinin altında **Hakkımda** düğmesi yer alır. Ad her iki dilde ortaktır. Unvan, isteğe bağlı konum ve tanıtım her dil için ayrı düzenlenir. **Yayımla** iki dili birlikte kaydeder. Uygulama taslakları etkilenmez. Profil herkese açıktır.

Yeni kurulumda `supabase/schema.sql` sonrasında `supabase/profile.sql` dosyasını bir kez çalıştırın. Bu dosya `site_profile` tablosunu ve ilk profil metinlerini ekler. Yalnızca `site_admins` üyeleri güncelleme yapabilir.

## Araçlar

[TR](https://aytacabay.com/tools/?lang=tr) · [EN](https://aytacabay.com/tools/?lang=en) · [Kaynak ve lisanslar](https://aytacabay.com/tools/credits.html)

Araçlar sayfasında 41 araç, [Eğlence](tools/games.html) sayfasında 19 oyun ve etkinlik bulunur. Üyelik gerekmez. Dosya işlemleri cihazda yapılır. Favoriler, son kullanılan araçlar, dil, tema ve son genel liste bu tarayıcıda saklanır. Supabase üzerinden yalnızca genel liste okunur. Supabase geçici olarak yanıt vermezse son yerel liste, o da yoksa paketlenmiş varsayılanlar kullanılır. Bu nedenle görünürlük ayarı bir erişim denetimi sağlamaz. Kod herkese açıktır.

**Not defteri** klasörleri ve Markdown notlarını bu tarayıcının yerel depolama alanına kaydeder. Notlar şifrelenmez ve cihazlar arasında eşitlenmez. Site verilerini temizlemeden önce JSON yedeği alın. Çöp kutusu da aynı depodadır.

**İnternet gerektiren işlemler** arasında Frankfurter üzerinden günlük referans kurlarını almak, WhatsApp sohbeti açmak ve isteğe bağlı Google Çeviri bağlantısı bulunur. Dış bağlantılarda girilen metin ilgili hizmete iletilir. Yerel çeviri tarayıcı ve dil paketi desteğine bağlıdır. Mikrofon yalnızca kayıt başlatılınca istenir.

- Görseller için sıkıştırma, kırpma, döndürme, boyutlandırma, toplu dönüştürme ve çizim.
- Video ve ses için MP4, WebM, MP3, WAV, M4A, OGG, kırpma, ses ayarı ve yerel müzik ekleme. Video ve ses girdileri toplam 200 MB ile sınırlıdır. Kullanılabilen kodekler cihaz ve tarayıcıya bağlıdır. Yeni sesin başlama değeri, eklenecek dosyanın başından atlanacak saniyeyi belirtir. Müzik bittiğinde tekrar başlamaz.
- PDF birleştirme, bölme, sayfa sırası ve yönü, görsellerden PDF, ZIP oluşturma. Arşiv ve PDF girdilerinde toplam 65 MB sınırı vardır. PDF işlemleri sayfa içeriğini kopyalar. İmzaların, yer imlerinin ve etkileşimli alanların korunacağı varsayılmamalıdır.
- Metin düzenleme ve temizleme, JSON biçimlendirme, QR kod üretme ve okuma, renk kontrastı, yüzde, tarih farkı ve odak sayacı.

- Katmanlı fotoğraf düzenleme, HEIC dönüştürme, arka plan kaldırma, filigran, kolaj, perspektif düzeltmeli belge tarama ve Türkçe/İngilizce OCR.
- Ses kaydı, ses ve video birleştirme, videodan GIF, sesli okuma, parola ve UUID üretimi.
- Apple bölümünde iPhone ve iPad için iki dilde ayrı mağaza görselleri, uygulama ikonu ve ZIP çıktısı. Oyunlar bölümünde Güneş Koşusu ve İkimiz de bulunur.
- **Yararlı Links** sayfasında başlık, adres ve açıklama aranabilir. Kategori, favori ve eklenme tarihi filtreleri birlikte çalışır. Favoriler tarayıcıda tutulur. Yönetici panelindeki Yararlı Links, herkese açık listeyi site_tools üzerinden yayımlar. Özel site notlarım ayrı kalır.
- **Bulut İkilisi** ve **Neon Raket** aynı cihazda klavye veya dokunmatik tuşlarla oynanır. **Hafıza Düellosu** ve **Aynı Frekansta** için sırayla oynayın.
- **Karaoke** kendi ses dosyanızla ve TXT veya LRC sözlerle çalışır. Stereo vokal azaltma ortadaki diğer sesleri de etkileyebilir. Kayıt için mikrofon izni gerekir. Duraklatma veya 10 dakika sonunda kayıt biter. Sayfadan çıkmadan önce kaydı indirin.
- Odak sayacı ile Ortam TV arasında sayfayı yenilemeden geçiş yapılır. Sesler sayaca bağlanabilir veya bağımsız çalabilir. Çalışma ve mola süreleri, genel ses düzeyi, 10 sahnenin ayrı ses karışımları ve hava efektleri tarayıcıda saklanır. Aktif sayaç tam ekranda ve Ortam TV'de de görünür. Süre dolunca sonraki aşamayı kullanıcı başlatır. Sayaç için sekmeyi açık tutun.
- 15 sesin beşi yerel ses dosyasıdır. Diğer on ses cihazda üretilir. Yalnızca dinlemeye başladığınız sesler yüklenir. Yağmur, fırtına, kar, sis ve sonbahar yaprakları sahneden bağımsız görsel efektlerdir. Konum veya hava servisi kullanılmaz.

### Çevrimdışı kullanım

Araçlar sayfasındaki **Çevrimdışı indir** düğmesi yaklaşık 30 MB dosya indirir. İndirme tamamlandıktan sonra araçlara aynı tarayıcıda erişilebilir. Tarayıcı depolama alanını boşaltırsa veya yeni sürüm yayımlanırsa paketi tekrar indirin. PWA kapsamı `/tools/` yoludur. Servis çalışanı yalnızca listelenmiş statik kaynakları önbelleğe alır. Yönetim paneli, Supabase yanıtları ve kişisel dosyalar bu önbelleğe girmez.

### Yönetim

Yeni kurulumlarda `supabase/schema.sql` sonrasında `supabase/tools.sql` bir kez çalıştırılır. Yönetim panelinde **Araçlar** düğmesini açıp bir araç seçin. **Yayında** ile kaldırıp geri ekleyin. Kategorisini, sırasını ve TR/EN metinlerini değiştirin. **Öne çıkar** işaretlenenler kendi sıralarını koruyarak listenin başına alınır. **Listeyi yayımla** tüm değişiklikleri tek işlemde kaydeder. Güncelleme yönetici doğrulaması, satır düzeyi güvenlik ve sürüm kontrolü gerektirir. Uygulamalar ve profil ayrı kayıtlardır.

### Genişletme

1. `js/toolkit.js` içinde sabit ve benzersiz bir kimlik ile kategori, ikon anahtarı ve iki dilde metin ekleyin. Gerekirse `tools/icons.js` içine yeni çizim ekleyin.
2. `tools/main.js` içindeki `engines` nesnesine kimliği ve yerel modül adını ekleyin. Modül `mount(ui, id)` fonksiyonunu dışa aktarmalıdır. `tools/ui.js` dosya seçimi, doğrulama, iptal ve indirme yardımcılarını içerir. Yönetimden harici kod veya adres çalıştırılmaz.
3. Yeni statik dosyaları `tools/sw.js` içindeki uygun listeye ekleyin. Her araç sürümünde önbellek sürümünü artırın ve değişen giriş noktalarının sürüm parametrelerini güncelleyin.
4. Yeni modüller varsayılan olarak görünür. İki dilde dar ekran, başarılı işlem, bozuk girdi, tekrar deneme, iptal ve dış ağ isteği kontrollerini yapın. Bağlantılar `tools/?tool=compress&lang=tr` biçimindedir.

`tools/vendor` içindeki sürümler sabittir. Medya için npm paketlerinin küçültülmüş ESM dağıtımları kullanılır. İki kodlayıcının `mediabunny` importları `./mediabunny.min.mjs` yolunu kullanır. pdf-lib için `dist/pdf-lib.esm.min.js`, fflate için `esm/browser.js`, qrcode-generator için `dist/qrcode.mjs`, jsQR için `dist/jsQR.js` kaynak alınır. Son üçü esbuild 0.25.12 ile ESM olarak küçültülür. jsQR için ayrıca bundle seçeneği kullanılır. Sürümleri değiştirirken lisansları ve kaynak bağlantılarını güncelleyin.

## Dil desteği

`?lang=tr` veya `?lang=en` ile belirli bir dilde bağlantı paylaşılabilir. Sayfa önce bağlantıdaki dili, sonra cihazda saklanan seçimi kullanır. Bunlar yoksa İngilizce tarayıcılarda İngilizce, diğerlerinde Türkçe açılır.

Panelin üstündeki dil düğmesi yalnızca arayüzü değiştirir. Uygulama düzenleyicisinde **İçerik dili** ile Türkçe veya İngilizce seçilir. Genel, Görseller, Yasal metinler, mağaza için sayfa adresleri ve önizleme bu seçimi izler. Her iki dil aynı kayıtla yayımlanır veya taslağa alınır. Mağaza adresi ortaktır, TR ve EN bağlantı etiketleri ayrıdır.

Türkçe görseller mevcut `icon` ve `screenshots` alanlarında kalır. İngilizce ikon ve ekran görüntüleri `en.icon` ve `en.screenshots` alanlarında tutulur. İngilizce ikon ve metin alanları boşsa ana içerik kullanılır. Ekran görüntüleri her dilde bağımsızdır. İlgili dilde görsel yoksa galeri gösterilmez. Eski kurulumlarda `supabase/localized_media.sql` yalnızca yayımlanmış İngilizce görsellerin okuma kuralını ekler. Yeni kurulumlarda bu kural `schema.sql` kapsamındadır.

İlk iki yayının çevirileri `data/en.json` dosyasındadır. Bu herkese açık dosyaya taslak eklemeyin. Yönetici kaydından sonra Supabase üzerindeki `en` nesnesi önceliklidir. Yeni uygulamaların çevirileri doğrudan düzenleyicide kaydedilir.

## Görsel sıkıştırma

Panel dosyaları yüklemeden önce cihazda sırayla işler. İkonlarda en uzun kenar 640 piksel ve hedef 100 KB, ekran görüntülerinde en uzun kenar 2000 piksel ve hedef 280 KB. Bunlar kaliteyi koruyan yaklaşık boyut hedefleridir. Tarayıcı WebP üretemezse saydam görseller PNG, opak görseller JPEG olarak işlenir. Uygun çözünürlükteki küçük dosya yeniden kodlandığında büyüyorsa özgün dosya korunur. Boyutlar ondalık KB olarak gösterilir.

Görseller bölümündeki **Bu dildeki ikonu ve görselleri küçült** düğmesi `admin.html` içinde geçici olarak yoruma alındı. Yeni yüklemelerde otomatik sıkıştırma çalışmaya devam eder. Önceki dosyalar Storage alanından otomatik silinmez.

## Yerel çalıştırma

```bash
python3 -m http.server 8080
```

Sonra tarayıcıda:

- Site: http://localhost:8080/
- Giriş: http://localhost:8080/login.html
- Yönetim: http://localhost:8080/admin.html

## Veri nasıl saklanır

Ziyaretçiler için `site_catalog` yalnızca yayımlanmış öğeleri içerir. `site_editor` taslaklar dahil tüm kataloğu tutar. Kayıt sırasında PostgreSQL tetikleyicisi iki tabloyu aynı işlemde günceller. Panelin gönderdiği sürüm eskiyse güncelleme yapılmaz.

Yönetici izinleri `site_admins.user_id` ve Supabase Auth UUID ile belirlenir. Hesap oluşturmak yetki vermez. Kullanıcı adı sunucudaki `site-login` fonksiyonunda çözülür. Parolayı Supabase Auth doğrular. Mevcut hesapla e-posta girişi de kullanılabilir. Kayıt formu yoktur. Canlı projedeki `site_invitation_only` tetikleyicisi davetsiz kullanıcı oluşturma işlemlerini reddeder. Mevcut hesapların girişi ve şifre değişikliği çalışmaya devam eder. Bir davet tek başına yönetici yetkisi vermez.

`site-media` özel bir Storage alanıdır. İkon ve ekran görüntüleri kaydedilirken yüklenir. Dosya başına sınır 5 MB. Ziyaretçiler yalnızca yayındaki uygulamaların referans verdiği görselleri okuyabilir. Tam yedek için depodaki görselleri ayrıca yedekleyin. Kullanılmayan dosyalar otomatik silinmez.

Yeni kurulumda Supabase Auth kaydını kapatın ve yönetici hesabını panelde oluşturun. `supabase/schema.sql` yalnızca boş proje kurulumu içindir. `site_admins` tablosuna doğrulanmış kullanıcı UUID’si ve küçük harfli kullanıcı adını yönetici bağlantısıyla ekleyin. Yönetici girişi doğrulandıktan sonra `supabase/registration.sql` dosyasını bir kez çalıştırın. Bu kural projenin tamamı için geçerlidir. `site-login` işlevi oturum öncesi çalıştığı için JWT kontrolü yerine kullanıcı parolasını Supabase Auth ile doğrular. Üretim alan adını ve proje adresini değiştirdiğinizde CSP ve CORS ayarlarını güncelleyin.

**Yazı tipleri** — Playpen Sans ve Manrope yerel WOFF2 dosyalarından yüklenir. Google Fonts kaynakları ve OFL lisansları `fonts/` dizinindeki lisans metinlerinde belirtilmiştir.

## GitHub Pages

Depo kökünden yayınlanacak şekilde düz HTML/CSS/JS kullanıldı. `.nojekyll` dosyası Jekyll işlemesini kapatır. Kökte `CNAME` dosyası `aytacabay.com` içerir; DNS GitHub Pages IP’lerine yönlendirilmelidir.

### HTTPS

GitHub Pages ayarlarında özel alan adının DNS ve sertifika durumunu kontrol edin. Sertifika hazır olduğunda **Enforce HTTPS** seçeneğini etkinleştirin. Yönetici girişi için HTTPS kullanın. Yerel testlerde gerçek hesap yerine sahte kimlik ve katalog yanıtları kullanın.

## Araçlar için regresyon testi

`python3 tests/focus_smoke.py` ile sayaç, ses, sahne, tam ekran, sayfalar arası tema ve yerel bağlantı kayıtlarını kontrol edebilirsiniz. Test kendi yerel sunucusunu çalıştırır ve oturumu taklit eder. İsteğe bağlı `CHROMIUM_PATH` değişkeniyle tarayıcı yolu verilebilir.

`python3 tests/leisure_smoke.py` ile bağlantı araması, yönetim panelinden yayımlama, ses yüzdeleri, iki kişilik oyunlar ve karaoke kaydı denetlenir. Bu test, yönetim API’sini ve mikrofonu taklit eder.

Python Playwright ve Chromium kurulu bir ortamda proje kökünden `python3 tests/tools_smoke.py` çalıştırın. Test yerel HTTP sunucusu kullanır, Supabase ve kur yanıtlarını taklit eder ve beklenmeyen ağ isteklerini engeller. İki dilde dar ekran, favoriler, QR üretme ve okuma, görselden PDF ve hatalı JSON akışlarını kontrol eder.

### Eğlence

`/tools/games.html?lang=tr` ve `/tools/games.html?lang=en` aynı kataloğu kullanır. Eski oyun bağlantıları çalışır. Yönetim panelinde oyunların görünürlüğü ve başlıkları araçlarla aynı listeden düzenlenir.

Yeni 12 oyun tek cihazda çalışır. Oyuncu adları, özel ödül ve gizli cevaplar yalnızca oyun sırasında bellekte tutulur. Alnımdaki Ne? oyununda eğim kontrolü isteğe bağlıdır. İzin gerekmeyen düğmeler de kullanılabilir. Hava Hokeyi iki dokunuşu veya WASD ve yön tuşlarını destekler.

Pişti'de tek kartı eşiyle almak 10, iki valeyle pişti 20 puandır. Son kalan kartları son eli alan toplar. Aslar ve valeler birer, sinek ikili 2, karo onlu 3 puan eder. Kart çoğunluğuna 3 puan eklenir. Eşitlikte ek puan yoktur.

Yerel test için Python Playwright ve Chromium ile `python3 tests/night_smoke.py` çalıştırılır.

### Özel Odam

Giriş sonrası aynı sekmedeki yönetim paneli veya Eğlence sayfası üzerinden açılır. Oturum tarayıcının sessionStorage alanındadır. Oda yetkisi kurulum anındaki tek site yöneticisine sabitlenir. Yeni bir yönetici eklemek oda sahipliği kazandırmaz. Kullanım için güncel bir Supabase oturumu ve site yöneticiliği gerekir. İlk kurulumda tek yönetici tanımlandıktan sonra `supabase/migrations/20261230202234_private_live_room.sql` bir kez uygulanır.

- Görüntülü veya yalnızca ses seçeneklerinden birini işaretle. Devam düğmesi ön izleme için cihaz erişimini başlatır. Misafir “Görüşmeye katıl” ile beklemeye geçer. Oda sahibi “Kabul et ve başlat” ile bağlantıyı başlatır.
- Davet bağlantısını tek kişiye özelden gönder veya QR kodu okut. Misafirin adı ve isteğe bağlı kısa mesajı katılma isteğiyle otomatik gelir. Yalnızca beklediğin kişiyi kabul et. Ad ve mesaj kimlik doğrulamaz. Emin değilsen iki ekrandaki isteğe bağlı altı haneli güvenlik kodunu başka bir güvenilir kanaldan karşılaştır. Davet yanlış kişiye gittiyse reddet ve yeni bir oda aç.
- Ön kamera hem ön izlemede hem görüşme sırasında iki tarafta da aynalı görünür. Arka kamera ve ekran paylaşımı düz gösterilir. Sohbet, görüşme bağlantısı kurulduğunda açılır.
- Davet 5 dakika geçerli, ilk istekte kilitlenir. Görüşme en fazla 6 saat sürer. Sekmeyi kapatmak görüşmeyi bitirir. İletişim kesilirse 90 saniyelik yoklama süresinden sonra oda geçersiz olur. Başka bir oturumdan kapatma aktif görüşmede bir sonraki yoklamayla uygulanır.
- Davet anahtarı URL parçasındadır. Sinyalleşme için tarayıcının AES-GCM ile şifrelediği istek ve bağlantı bilgileri tek geçici satıra yazılır. Eşleşince şifreli içerikler, normal kapatmada satır silinir. Kesintide geçersiz kalan satır sonraki oda kontrolü veya yeni oda açılışında temizlenir. Doğrudan tablo erişimi için RLS politikası bilerek yoktur.
- WebRTC ile ses, video ve veri doğrudan cihazlar arasındadır. Uygulama bunları kaydetmez. Sağlayıcıların teknik günlükleri, IP bilgileri ve karşı tarafın kendi kaydı bu kapsamın dışındadır. Google STUN kullanılır. TURN yapılandırılmadığından bazı ağlarda bağlantı kurulamayabilir. Sunum yalnızca destekleyen tarayıcılarda kullanılabilir.
- Çizim, mesajlar, dokuz oyun, ortak ses ayarları, izleme bağlantıları ve 8 MiB sınırına sahip dosya aktarımı aynı veri kanalını kullanır.
- Ortam bölümünde 15 ses ve 4 hazır karışım bulunur. İki kişi de kanalları ayarlayabilir. Dinleme izni ve ana ses düzeyi her cihaza özeldir. Ortam sesleri cihazda üretilir veya siteden yüklenir.
- Birlikte izle bölümünde iki kişi de paylaşılan HTTPS video bağlantısını oynatıcıda açar veya aynı yerel dosyayı seçer. Misafir eşitlemeyi açınca oynatıcı oda sahibini takip eder. Gelen bağlantı kendiliğinden açılmaz. Adresin tamamı partnerine gittiği için kişisel erişim anahtarı içeren bağlantıları paylaşma.
- Film sayfaları için "Sitede aç" seçeneğini kullan. Tarayıcı ve içerik izin veriyorsa "Sekmeyi sesli paylaş" ile video sekmesini ve sesini seç. Paylaşım sırasında kamera yerine sekme gösterilir. Korumalı içerikler görüntülenemeyebilir.
- Oyunlar bölümünde oda sahibi oyunu ve yeni turu başlatır. Kim Daha Çok?, Hiç Yapmadım, Sessiz Sinema, XOX, Taş Kâğıt Makas, Bu mu Şu mu?, Yasaklı Kelimeler, Beni Tanıyor musun? ve Doğruluk mu Cesaret mi? iki cihazda birlikte oynanır. XOX ve Taş Kâğıt Makas skorları oyun menüsüne dönene kadar tutulur.
- Oyun kartında galibiyet yeşil, beraberlik sarı, mağlubiyet kırmızıdır. Tercih oyunlarında eşleşme yeşil, farklı yanıtlar sarı görünür. Sonuç metinle de gösterilir.
- Yerel test için geçici geliştirme ortamına `@electric-sql/pglite@0.6.4`, Python Playwright ve libvpx destekli FFmpeg kur. Proje kökünde `node tests/live_fixture.mjs supabase/migrations/20261230202234_private_live_room.sql` başlat. Erişim testleri geçtikten sonra ayrı terminalde `python3 tests/live_smoke.py` çalıştır. Bu kontrol yerel ağ ve sanal medya aygıtları kullanır. Üretim verilerine erişmez.
