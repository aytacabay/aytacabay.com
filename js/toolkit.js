// Public metadata is keyed by these stable IDs. Only local modules can run.
(() => {
  const groups = {
    image: ["Görsel", "Images"],
    media: ["Video ve ses", "Video & audio"],
    file: ["PDF ve dosya", "PDF & files"],
    text: ["Metin", "Text"],
    daily: ["Günlük", "Everyday"],
    apple: ["Apple", "Apple"],
    games: ["Oyunlar", "Games"]
  };
  const registry = [
    ["mime", "games", "play", "Sessiz Sinema", "Charades", "Konuşmadan canlandır. Süre dolmadan kaçını bileceksiniz?", "Act without a word. How many can you guess together?"],
    ["pisti", "games", "layout", "Pişti", "Pişti", "Kartları eşleştir, yerdeki tek karta pişti yap.", "Match ranks and capture a lone card for a bonus."],
    ["who", "games", "heart", "Kim Daha Çok?", "Who’s More Likely?", "İsimlerinizi gizlice seçin, cevapları birlikte açın.", "Pick a name in secret, then reveal both votes."],
    ["forehead", "games", "play", "Alnımdaki Ne?", "On My Forehead", "Telefonu alnına tut, ipuçlarını dinle ve tahmin et.", "Hold up your phone, listen to clues and guess."],
    ["forbidden", "games", "lines", "Yasaklı Kelimeler", "Forbidden Words", "Beş yasaklı sözcüğü kullanmadan anlat.", "Give clues without saying any of five forbidden words."],
    ["dare", "games", "heart", "Doğruluk mu Cesaret mi?", "Truth or Dare", "Sırayla bir soru ya da küçük bir meydan okuma seçin.", "Take turns choosing a question or a playful challenge."],
    ["know", "games", "heart", "Beni Ne Kadar Tanıyorsun?", "How Well Do You Know Me?", "Önce kendi cevabını yaz, sonra partnerin tahmin etsin.", "Write your answer and let your partner guess."],
    ["sketch", "games", "brush", "Çiz ve Bil", "Draw & Guess", "Gizli kelimeyi parmağınla çiz, partnerin bilsin.", "Draw the secret prompt for your partner to guess."],
    ["five", "games", "clock", "5 Saniye", "Five Seconds", "Aklına gelen üç örneği beş saniyede söyle.", "Name three things before five seconds run out."],
    ["never", "games", "heart", "Hiç Yapmadım", "Never Have I Ever", "Aynı deneyimi yaşadınız mı? Gizlice cevaplayın.", "Compare experiences one secret vote at a time."],
    ["hockey", "games", "play", "Hava Hokeyi", "Air Hockey", "İki parmak, iki kale. İlk beş golü atan kazanır.", "Two paddles, two goals. First to five wins."],
    ["mystery", "games", "search", "Dedektif İkilisi", "Detective Duo", "İpuçlarını birleştirin ve şüphelileri eleyin.", "Follow the clues together and rule out suspects."],

    ["links","daily","globe","Yararlı Links","Useful links","Başka ekiplerin araçlarını keşfet. Konuya veya eklenme tarihine göre filtrele.","Discover projects by other creators. Filter by topic or date added."],
    ["clouds","games","play","Bulut İkilisi","Cloud Duo","İki kişilik platform macerası. Kendi yıldızlarını topla ve arkadaşınla kapıya ulaş.","A two-player platformer. Grab your stars and reach the gate together."],
    ["karaoke","games","mic","Karaoke","Karaoke","Altyapını ve sözlerini aç, solo veya düet söyle, performansını kaydet.","Load your backing track and lyrics, sing solo or a duet and record your take."],
    ["match","games","heart","Aynı Frekansta","In Sync","Çiftler için sekiz tur. Birbirinizin seçimlerini tahmin edin.","Eight rounds for couples. See how well you can predict each other’s choices."],
    ["rally","games","play","Neon Raket","Neon Rally","İki kişilik raket maçı. Aynı ekranda ilk beş puanı sen al.","A two-player paddle duel on one screen. First to five wins."],
    ["pairs","games","layout","Hafıza Düellosu","Memory Duel","Sırayla iki kart açın. En çok çifti bulan kazanır.","Take turns flipping cards. Find the most pairs to win."],
    ["compress","image","photo","Fotoğraf sıkıştır","Compress images","Birden fazla fotoğrafı küçült, boyut farkını gör.","Shrink multiple images and compare file sizes."],
    ["video","media","film","Video dönüştür","Convert video","Çözünürlük ve kaliteyi ayarla, MP4 veya WebM olarak sıkıştır.","Change resolution and quality, compress to MP4 or WebM."],
    ["merge","file","files","PDF birleştir","Merge PDFs","Belgeleri sırala, tek PDF olarak indir.","Arrange documents and download one PDF."],
    ["notes","text","notebook","Not defterim","My notebook","Klasörler, Markdown, yapılacaklar ve otomatik kayıt. Bu cihazda.","Folders, Markdown, checklists and autosave on this device."],
    ["studio","apple","device","App Store Studio","App Store Studio","iPhone ve iPad için iki dilde mağaza görselleri ve uygulama ikonu hazırla.","Design iPhone and iPad screenshots in two languages and create an app icon."],
    ["photo","image","layers","Fotoğraf stüdyosu","Photo studio","Katman, filtre, metin, çizim ve şekillerle fotoğraflarını düzenle.","Edit photos using layers, filters, type, drawing and shapes."],
    ["erase","image","erase","Arka plan kaldır","Remove background","Konuyu cihazında ayır, şeffaf PNG indir.","Isolate the subject on your device and save a transparent PNG."],
    ["heic","apple","swap","HEIC → JPG / PNG","HEIC to JPG / PNG","iPhone fotoğraflarını topluca JPEG, PNG veya WebP yap.","Convert iPhone photos to JPEG, PNG or WebP in batches."],
    ["watermark","image","stamp","Filigran ekle","Watermark","Fotoğraflara yazı veya logo ekle. Konumu ve opaklığı ayarla.","Add text or a logo to photos. Adjust position and opacity."],
    ["collage","image","layout","Kolaj oluştur","Make a collage","Fotoğrafları tek karede birleştir. Izgara ve boşlukları seç.","Combine photos in a grid and set spacing and background."],
    ["document","file","scan","Belge tara","Scan a document","Köşeleri düzelt, okunaklı bir PDF veya JPG hazırla.","Straighten a photographed document and save a PDF or JPG."],
    ["ocr","text","scan","Görselden metin al","Image to text","Türkçe ve İngilizce yazıları tanı, seç ve kopyala.","Recognize, select and copy Turkish or English text."],
    ["gif","media","film","Videodan GIF","Video to GIF","Kısa bir anı seç, hızını ve boyutunu ayarla.","Pick a short clip and set its speed and size."],
    ["record","media","mic","Ses kaydet","Voice recorder","Mikrofondan kaydet, duraklat, dinle ve indir.","Record from the microphone, pause, listen and download."],
    ["join-audio","media","music","Ses birleştir","Join audio","Ses dosyalarını istediğin sırayla tek kayda dönüştür.","Arrange recordings and export one audio file."],
    ["join-video","media","film","Video birleştir","Join videos","Klipleri sırala ve tek video olarak kaydet.","Arrange clips and save as a single video."],
    ["currency","daily","cash","Döviz çevirici","Currency converter","TL, sterlin, euro ve dolar için günlük referans kurları.","Daily reference rates for TRY, GBP, EUR, USD and more."],
    ["whatsapp","daily","bubble","WhatsApp sohbeti","WhatsApp chat","Numarayı kaydetmeden mesaj ekranını aç.","Open a chat without saving the phone number."],
    ["uuid","daily","code","UUID oluştur","Generate UUIDs","Tek veya toplu UUID v4 üret.","Create one or many UUID v4 identifiers."],
    ["password","daily","lock","Parola oluştur","Password generator","Uzunluğu ve karakter gruplarını seç, yerel parola üret.","Choose length and character sets. Generate locally."],
    ["speak","text","volume","Sesli oku","Read aloud","Metni dinle, dil, ses, hız ve perde seç.","Listen with a choice of languages, voices, speed and pitch."],
    ["translate","text","globe","Çeviri","Translate","Desteklenen cihazlarda yerel çeviri veya isteğe bağlı dış bağlantı.","On-device translation where available or an optional external link."],
    ["ambience","daily","volume","Ortam TV","Ambient TV","10 hareketli manzara, hava efektleri ve 15 ortam sesiyle kendi karışımını oluştur.","Mix 15 ambient sounds with 10 animated scenes and weather effects."],
    ["sunrun","games","play","Güneş Koşusu","Sun Run","Sahilde zıpla, limonları topla ve deniz fenerine ulaş.","Jump along the coast, collect lemons and reach the lighthouse."],
    ["together","games","heart","İkimiz","Just us","İki kişi, bir ekran. Eğlenceli sorularla birbirinizi keşfedin.","Two players, one screen. Get to know each other through playful questions."],
    ["resize","image","size","Boyutlandır ve kırp","Resize & crop","Piksel ölçüsü gir, kadrajı seç veya fotoğrafı döndür.","Set dimensions in pixels, adjust the crop or rotate a photo."],
    ["edit","media","cut","Video düzenle","Edit video","Kes, kırp, döndür, sesi düzenle ve müzik ekle.","Trim, crop, rotate, adjust audio and add music."],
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
    ["timer","daily","clock","Odak sayacı","Focus timer","Manzara ve ortam sesi eşliğinde çalışma ve mola süreni ayarla.","Focus and take breaks with animated scenes and ambient sounds."]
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
      if(item.id==="links" && Array.isArray(pref.directory)) item.directory=pref.directory;
      items.push(item);
      available.delete(item.id);
    }
    return [...items,...Array.from(available.values(), item => ({...item}))];
  }
  window.Toolbox = {groups,registry,resolve};
})();
