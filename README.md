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

## Yerel çalıştırma

```bash
python3 -m http.server 8080
```

Sonra tarayıcıda:

- Site: http://localhost:8080/
- Giriş: http://localhost:8080/login.html
- Yönetim: http://localhost:8080/admin.html

## Veri nasıl saklanır

Yayındaki kaynak ücretsiz Supabase projesindeki `site_catalog` tablosudur. Ziyaretçiler bu kaydı okur. Yönetim paneli kaydettiğinde aynı kayıt güncellenir, böylece yeni uygulamalar herkese görünür.

Yönetim paneline `aytac.abay@outlook.com` veya `aytacabay0@gmail.com` ile giriş yapılır. İlk seferde **İlk hesabı oluştur** kullanılır. Başka hesaplar siteyi değiştiremez.

`data/apps.json` yedek kaynaktır. Supabase okunamazsa site bu dosyayı kullanır. Depo şu an boş bir liste ile gelir: `[]`.

Yeni ikonlar en fazla 640 piksele, ekran görüntüleri uzun kenarı en fazla 2000 piksele gelecek şekilde tarayıcıda sırayla işlenir. WebP destekleyen tarayıcılarda boyuta göre kalite ayarlanır. Görseller hâlâ JSON içine gömülür. Büyük kataloglar için depolama alanına geçilip yalnızca URL saklanması önerilir.

Önizleme, açık panelin belleğindeki veriyi kullanır. Kaydedilmemiş değişiklikler sayfa yenilenince kaybolur. Yazma işlemi son okunan `updated_at` değerini kontrol eder. Panel yedek veriden kayıt yapmaz.

**Erişim** — Yönetici kimliği Supabase Auth üzerinden doğrulanır. Yetkili e-postalar değişirse `js/store.js` ve Supabase yazma politikalarını birlikte güncelleyin. Mevcut okuma politikası bütün katalog satırını herkese açar. Taslaklar vitrinde gizlenir ancak API üzerinden okunabilir. Taslaklara gizli bilgi koymayın.

**Yazı tipleri** — Playpen Sans ve Manrope yerel WOFF2 dosyalarından yüklenir. Google Fonts kaynakları ve OFL lisansları `fonts/` dizinindeki lisans metinlerinde belirtilmiştir.

## GitHub Pages

Depo kökünden yayınlanacak şekilde düz HTML/CSS/JS kullanıldı. `.nojekyll` dosyası Jekyll işlemesini kapatır. Kökte `CNAME` dosyası `aytacabay.com` içerir; DNS GitHub Pages IP’lerine yönlendirilmelidir.

### HTTPS

GitHub Pages ayarlarında özel alan adının DNS ve sertifika durumunu kontrol edin. Sertifika hazır olduğunda **Enforce HTTPS** seçeneğini etkinleştirin. Yönetici girişi için HTTPS kullanın. Yerel testlerde gerçek hesap yerine sahte kimlik ve katalog yanıtları kullanın.
