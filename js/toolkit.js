// Public metadata is keyed by these stable IDs. Only local modules can run.
(() => {
  const groups = {
    image: ["Görsel", "Images"],
    media: ["Video ve ses", "Video & audio"],
    file: ["PDF ve dosya", "PDF & files"],
    text: ["Metin", "Text"],
    daily: ["Günlük", "Everyday"]
  };
  const registry = [
    ["compress","image","photo","Fotoğraf sıkıştır","Compress images","Birden fazla fotoğrafı küçült, boyut farkını gör.","Shrink multiple images and compare file sizes."],
    ["video","media","film","Video dönüştür","Convert video","Çözünürlük ve kaliteyi ayarla, MP4 veya WebM olarak sıkıştır.","Change resolution and quality, compress to MP4 or WebM."],
    ["merge","file","files","PDF birleştir","Merge PDFs","Belgeleri sırala, tek PDF olarak indir.","Arrange documents and download one PDF."],
    ["resize","image","size","Boyutlandır ve kırp","Resize & crop","Piksel ölçüsü gir, kadrajı seç veya fotoğrafı döndür.","Set dimensions in pixels, adjust the crop or rotate a photo."],
    ["edit","media","cut","Video düzenle","Edit video","Klip kes, sesi kıs veya kendi müziğini ekle.","Trim a clip, mute the original or mix in your music."],
    ["audio","media","music","Ses dönüştür","Convert audio","Ses kes, videodan müzik çıkar. MP3, WAV ve M4A.","Trim audio or extract it from video. MP3, WAV and M4A."],
    ["convert","image","swap","Görsel dönüştür","Convert images","Fotoğrafları topluca JPG, PNG veya WebP yap.","Convert photos to JPG, PNG or WebP in batches."],
    ["paint","image","brush","Çizim tahtası","Paint","Boş tuvale veya bir görselin üzerine çiz, PNG kaydet.","Draw on a blank canvas or a photo and save as PNG."],
    ["pages","file","page","PDF sayfalarını düzenle","Organize PDF pages","Sayfa seç, sırala, döndür veya ayrı PDF’lere böl.","Select, reorder, rotate or split pages into PDFs."],
    ["photo-pdf","file","album","Görselden PDF","Images to PDF","Fotoğrafları sırala, A4 veya özgün oranla PDF hazırla.","Order photos and make an A4 or custom-fit PDF."],
    ["zip","file","zip","ZIP oluştur","Create ZIP","Dosyaları tek bir arşivde topla ve sıkıştır.","Pack and compress files into one archive."],
    ["note","text","pen","Metin editörü","Text editor","TXT veya Markdown aç, yaz, sözcükleri say ve kaydet.","Open TXT or Markdown, edit, count words and save."],
    ["clean","text","lines","Metin temizle","Clean text","Yinelenen satırları sil, boşlukları ve harfleri düzenle.","Remove duplicates, tidy spaces and change case."],
    ["json","text","code","JSON düzenle","Format JSON","Veriyi doğrula, girintile veya tek satıra indir.","Validate, indent or minify your data."],
    ["qr","daily","qr","QR kod oluştur","Create QR code","Bağlantı veya metinden indirilebilir QR kod üret.","Turn text or a link into a downloadable QR code."],
    ["scan","daily","scan","QR kod oku","Read QR code","Bir ekran görüntüsündeki kodu bağlantıyı açmadan oku.","Read a code in a screenshot without following the link."],
    ["color","daily","palette","Renk ve kontrast","Color & contrast","HEX ve RGB değerlerini bul, iki rengin kontrastını ölç.","Get HEX and RGB values and check the contrast of two colors."],
    ["percent","daily","percent","Yüzde hesapla","Percentage calculator","İndirim, zam ve yüzde değişimi hesapla.","Calculate discounts, increases and percentage changes."],
    ["date","daily","date","Gün farkı","Days between dates","İki tarih arasındaki günleri ve haftaları say.","Count days and weeks between two dates."],
    ["timer","daily","clock","Odak sayacı","Focus timer","Çalışma ve mola süreni belirle, geri sayımı başlat.","Set work and break lengths and start a countdown."]
  ].map(([id,group,icon,tr,en,infoTr,infoEn]) => ({id,group,icon,tr,en,infoTr,infoEn,visible:true,featured:false}));
  function resolve(settings) {
    const available = new Map(registry.map(item => [item.id,item]));
    const items = [];
    for (const pref of Array.isArray(settings) ? settings : []) {
      const base = available.get(pref?.id);
      if (!base) continue;
      const item = {...base, visible:pref.visible !== false, featured:pref.featured === true};
      if (Object.hasOwn(groups,pref.group)) item.group = pref.group;
      for (const key of ["tr","en","infoTr","infoEn"]) {
        const value = typeof pref[key] === "string" && pref[key].trim();
        if (value) item[key] = value.slice(0,key.startsWith("info") ? 140 : 48);
      }
      items.push(item);
      available.delete(item.id);
    }
    return [...items,...Array.from(available.values(), item => ({...item}))];
  }
  window.Toolbox = {groups,registry,resolve};
})();
