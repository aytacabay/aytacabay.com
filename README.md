# aytacabay.com

Aytaç Abay için ücretsiz, statik bir uygulama vitrini. GitHub Pages üzerinde yayınlanacak şekilde hazırlandı. Alan adı henüz bağlanmadı.

## Ne var

- Ana sayfa: uygulama yoksa yalnızca **Aytaç Abay** yazısı görünür.
- Uygulama eklendiyse tam ekran, yatay kaydırmalı vitrin. Her uygulama bir slayttır.
- Uygulamaya tıklanınca detay sayfası açılır: adın altında gizlilik ve kullanım bağlantıları, hakkında metni, ekran görüntüleri, mağaza/indirme bağlantıları.
- Her uygulamanın kendi gizlilik politikası ve kullanım koşulları sayfası vardır. Bu sayfalar mağaza kaydına yapıştırılabilecek sabit adreslerdir:
  - `gizlilik.html?id=uygulama-adi`
  - `kosullar.html?id=uygulama-adi`
- Yönetim paneli: `admin.html`

Yönetim panelinde ad, kısa açıklama, hakkında metni, ikon, mağaza/indirme bağlantıları, ekran görüntüsü yükleme, gizlilik politikası ve kullanım koşulları eklenip düzenlenebilir. Uygulama silinebilir, vitrin sırası değiştirilebilir, taslak veya yayında olarak işaretlenebilir ve kaydetmeden genel sayfa önizlenebilir. Kayıttan sonra mağaza için sayfa adresleri panelde görünür. Vitrinde yalnızca yayında olan uygulamalar görünür.

## Yerel çalıştırma

```bash
python3 -m http.server 8080
```

Sonra tarayıcıda:

- Site: http://localhost:8080/
- Yönetim: http://localhost:8080/admin.html

## Veri nasıl saklanır

Yayındaki kaynak ücretsiz Supabase projesindeki `site_catalog` tablosudur. Ziyaretçiler bu kaydı okur. Yönetim paneli kaydettiğinde aynı kayıt güncellenir, böylece yeni uygulamalar herkese görünür.

Yönetim paneline `aytac.abay@outlook.com` veya `aytacabay0@gmail.com` ile giriş yapılır. İlk seferde **İlk hesabı oluştur** kullanılır. Başka hesaplar siteyi değiştiremez.

`data/apps.json` yedek kaynaktır. Supabase okunamazsa site bu dosyayı kullanır. Depo şu an boş bir liste ile gelir: `[]`.

Ekran görüntüleri dosya olarak yüklendiyse kayıt içinde gömülü durur. İsterseniz görselleri `assets/` altına koyup yol olarak da yazabilirsiniz.

## GitHub Pages

Depo kökünden yayınlanacak şekilde düz HTML/CSS/JS kullanıldı. `.nojekyll` dosyası Jekyll işlemesini kapatır. Özel alan adı ve GoDaddy ayarı bu aşamada yapılmadı.
