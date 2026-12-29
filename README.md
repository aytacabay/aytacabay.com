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

## Hakkımda

Vitrinin üst menüsündeki **Hakkımda** bağlantısı `hakkimda.html` sayfasını açar. Dil bağlantıları `?lang=tr` ve `?lang=en` ile paylaşılabilir. Profil yalnızca kendi sayfası veya paneldeki profil düzenleyicisi açıldığında okunur.

Yönetim panelindeki uygulama listesinin altında **Hakkımda** düğmesi yer alır. Ad her iki dilde ortaktır. Unvan, isteğe bağlı konum ve tanıtım her dil için ayrı düzenlenir. **Yayımla** iki dili birlikte kaydeder. Uygulama taslakları etkilenmez. Profil herkese açıktır.

Yeni kurulumda `supabase/schema.sql` sonrasında `supabase/profile.sql` dosyasını bir kez çalıştırın. Bu dosya `site_profile` tablosunu ve ilk profil metinlerini ekler. Yalnızca `site_admins` üyeleri güncelleme yapabilir.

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
