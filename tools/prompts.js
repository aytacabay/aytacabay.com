// Each row keeps a prompt and its translation together.
const deck=s=>s.trim().split("\n").map(line=>line.split("|"));
export const words=deck(`
Şemsiye|Umbrella
Teleskop|Telescope
Buzdolabı|Fridge
Paten|Skates
Bavul|Suitcase
Diş fırçası|Toothbrush
Mikrofon|Microphone
Keman|Violin
Zürafa|Giraffe
Ahtapot|Octopus
Tavşan|Rabbit
Salyangoz|Snail
Arı|Bee
Balina|Whale
Timsah|Crocodile
Penguen|Penguin
Kaktüs|Cactus
Uçurtma|Kite
Dalgıç|Diver
Ressam|Painter
Fotoğrafçı|Photographer
Aşçı|Chef
Astronot|Astronaut
Kuaför|Hairdresser
Şelale|Waterfall
Dondurma|Ice cream
Pusula|Compass
Salıncak|Swing
Helikopter|Helicopter
Çalar saat|Alarm clock
Şömine|Fireplace
Deniz feneri|Lighthouse
Denizaltı|Submarine
Paraşüt|Parachute
Kardan adam|Snowman
Tornavida|Screwdriver
Vantilatör|Fan
Çamaşır makinesi|Washing machine
Kutu açacağı|Can opener
Sihirbaz|Magician
Kanguru|Kangaroo
Robot|Robot
Korsan|Pirate
Tren|Train
Zeytin ağacı|Olive tree
Piknik sepeti|Picnic basket
Yelkenli|Sailboat
Yanardağ|Volcano
`);
export const actions=deck(`
Rüzgârda şemsiye açmak|Opening an umbrella in the wind
Gece sessizce cips yemek|Eating chips quietly at night
Uykuda yürümek|Sleepwalking
Valizi zorla kapatmak|Forcing a suitcase shut
Arıdan kaçmak|Running from a bee
Dolmuşu kaçırmak|Missing the bus
Kediyi yıkamak|Giving a cat a bath
Yanan tostu kurtarmak|Saving burnt toast
Tek ayağa çorap giymek|Putting on a sock while balancing
Donmuş arabayı çalıştırmak|Starting a frozen car
Kalabalıkta arkadaş aramak|Looking for a friend in a crowd
Kaygan zeminde dans etmek|Dancing on a slippery floor
Sıcak kumda yürümek|Walking on hot sand
Çadır kurmak|Pitching a tent
Film izlerken korkmak|Getting scared during a movie
Kaybolan lensi bulmak|Looking for a lost contact lens
Bir bebeği uyutmak|Rocking a baby to sleep
Bavul bandında beklemek|Waiting at baggage claim
Balık tutarken suya düşmek|Falling in while fishing
Asansörde takılı kalmak|Getting stuck in a lift
Karaokede sözleri unutmak|Forgetting the lyrics at karaoke
Sürpriz hediyeyi gizlemek|Hiding a surprise gift
Dondurmayı düşürmek|Dropping an ice cream
Kapalı kapıyı iterek açmaya çalışmak|Pushing a pull door
`);
export const forbidden=deck(`
Kahve,kupa,kafein,süt,çekirdek,sabah|Coffee,cup,caffeine,milk,bean,morning
Tatil,deniz,yaz,otel,izin,plaj|Holiday,sea,summer,hotel,leave,beach
Sinema,film,bilet,perde,mısır,oyuncu|Cinema,movie,ticket,screen,popcorn,actor
Pasta,mum,doğum günü,kremalı,dilim,tatlı|Cake,candle,birthday,cream,slice,sweet
Şemsiye,yağmur,ıslanmak,açmak,güneş,damla|Umbrella,rain,wet,open,sun,drop
Kütüphane,kitap,sessiz,okumak,raf,ödünç|Library,book,quiet,read,shelf,borrow
Taksi,sarı,şoför,ücret,araba,durak|Taxi,yellow,driver,fare,car,ride
Pusula,yön,kuzey,iğne,harita,güney|Compass,direction,north,needle,map,south
Balon,hava,uçmak,şişirmek,patlamak,parti|Balloon,air,fly,inflate,pop,party
Düğün,gelin,damat,nikâh,evlenmek,yüzük|Wedding,bride,groom,marriage,ring,ceremony
Pizza,peynir,hamur,İtalya,dilim,fırın|Pizza,cheese,dough,Italy,slice,oven
Fotoğraf,çekmek,kamera,poz,anı,albüm|Photo,take,camera,pose,memory,album
Gitar,tel,çalmak,müzik,akor,pena|Guitar,string,play,music,chord,pick
Saat,zaman,dakika,saniye,kol,akrep|Clock,time,minute,second,watch,hour
Bavul,seyahat,kıyafet,havalimanı,tekerlek,çanta|Suitcase,travel,clothes,airport,wheel,bag
Yıldız,gökyüzü,gece,parlak,ay,kaymak|Star,sky,night,bright,moon,shooting
Bisiklet,pedal,tekerlek,sürmek,kask,gidon|Bicycle,pedal,wheel,ride,helmet,handlebar
Ayna,yüz,bakmak,cam,yansıma,banyo|Mirror,face,look,glass,reflection,bathroom
Pazar,meyve,sebze,alışveriş,tezgâh,satıcı|Market,fruit,vegetable,shopping,stall,seller
Kardan adam,kış,havuç,beyaz,soğuk,top|Snowman,winter,carrot,white,cold,ball
Denizaltı,su,gemi,dalmak,derin,okyanus|Submarine,water,ship,dive,deep,ocean
Piknik,sepet,park,örtü,yemek,çimen|Picnic,basket,park,blanket,food,grass
Kedi,miyav,pati,kuyruk,köpek,bıyık|Cat,meow,paw,tail,dog,whiskers
Telefon,aramak,mesaj,ekran,şarj,konuşmak|Phone,call,message,screen,charge,talk
`);
export const five=deck(`
Kırmızı meyve|Red fruits
Ada ülkesi|Island countries
Kahvaltılık|Breakfast foods
Banyoda bulunan eşya|Things in a bathroom
K ile başlayan isim|Names beginning with K
Yazın yapılan aktivite|Summer activities
Deniz canlısı|Sea creatures
Yolculuğa götürdüğün eşya|Things to pack
Topla oynanan spor|Ball sports
Kahve çeşidi|Types of coffee
Korku filminde duyulan ses|Sounds in a horror film
Tatlı çeşidi|Desserts
Sarı nesne|Yellow objects
İlk buluşma mekânı|First date locations
Uçamayan kuş|Flightless birds
Mutfak aleti|Kitchen utensils
Film türü|Movie genres
Kışlık kıyafet|Winter clothes
Yaylı çalgı|String instruments
Kıbrıs’ta şehir|Towns in Cyprus
Kokusu güzel şey|Things that smell good
Markette unuttuğun şey|Things you forget at the store
Geç kalma bahanesi|Excuses for being late
Çölde görebileceğin şey|Things in a desert
Yavaş hayvan|Slow animals
Avrupa başkenti|European capitals
M harfiyle başlayan yiyecek|Foods starting with M
Çantada kaybolan şey|Things that get lost in a bag
Peynir çeşidi|Types of cheese
İki kişilik oyun|Games for two
`);
export const who=deck(`
Tatilde valizi en son kim hazırlar?|Who packs at the last minute?
Issız adada kim daha uzun dayanır?|Who would survive longer on an island?
Kim bir kediyle sohbet eder?|Who would chat with a cat?
Filmin sonunu kim daha erken tahmin eder?|Who predicts the ending first?
Kim daha çok fotoğraf çeker?|Who takes more photos?
Bir şarkıyı kim gün boyu mırıldanır?|Who hums the same tune all day?
Kim başka şehre aniden taşınabilir?|Who might move cities on a whim?
Kim daha iyi sır tutar?|Who is better at keeping secrets?
Kamp ateşini kim yakar?|Who would light the campfire?
Kim daha iyi sürpriz hazırlar?|Who plans better surprises?
Kim daha çok alarm kurar?|Who sets more alarms?
Kim bir anda dans etmeye başlar?|Who starts dancing out of nowhere?
Kumandayı kim kaybeder?|Who loses the remote?
Yeni bir tarif denemeye kim daha hevesli?|Who is keener to try a new recipe?
Kim uzay yolculuğuna gönüllü olur?|Who would volunteer for space travel?
Kim yolu sormadan bulur?|Who finds the way without asking?
Kim restoranda hep aynı şeyi söyler?|Who orders the same dish every time?
Kim eski mesajları tekrar okur?|Who rereads old messages?
Kim film izlerken önce uyur?|Who falls asleep first during a movie?
Kim önce barışma adımı atar?|Who makes up first?
`);
export const never=deck(`
Yanlış kişiye mesaj gönderdim.|I’ve texted the wrong person.
Doğum günü sürprizini önceden anladım.|I’ve guessed a birthday surprise.
Yemek yaparken duman alarmını çalıştırdım.|I’ve set off the smoke alarm while cooking.
Bir şarkıyı yıllarca yanlış söyledim.|I’ve sung a line wrong for years.
Kendi kendime çiçek aldım.|I’ve bought myself flowers.
Bir günde bütün sezonu izledim.|I’ve watched a whole season in one day.
Bir yabancıyı tanıdığım biri sandım.|I’ve mistaken a stranger for a friend.
Güneş doğana kadar sohbet ettim.|I’ve talked until sunrise.
Yolumu kaybedip güzel bir yer keşfettim.|I’ve found a lovely place by getting lost.
Tek başıma sinemaya gittim.|I’ve gone to the movies alone.
Sessiz bir yerde gülme krizine girdim.|I’ve had the giggles in a quiet place.
Birine şiir yazdım.|I’ve written a poem for someone.
Güneş gözlüğümü başımdayken aradım.|I’ve looked for sunglasses on my head.
Yanlış otobüse bindim.|I’ve boarded the wrong bus.
Yağmurda dans ettim.|I’ve danced in the rain.
Bir hediyeyi kendime saklamak istedim.|I’ve wanted to keep a gift I bought for someone.
Bir sahneye çıkıp şarkı söyledim.|I’ve sung on stage.
Bir yarışmada ödül kazandım.|I’ve won a prize in a competition.
`);
export const know=deck(`
En sevdiğim kahvaltılık ne?|What’s my favorite breakfast food?
En sık kullandığım kelime ne?|Which word do I use the most?
Bir günlüğüne hangi mesleği denerdim?|What job would I try for a day?
Sence hangi şehirde yaşamak isterim?|What city would I love to live in?
Çocukken en sevdiğim oyun neydi?|What was my favorite childhood game?
Beni en hızlı ne güldürür?|What makes me laugh fastest?
Tatilde ilk yapmak istediğim şey ne?|What’s the first thing I want to do on vacation?
Bir süper gücüm olsa ne olurdu?|Which superpower would I choose?
En sevdiğim tatlı hangisi?|What’s my favorite dessert?
Evde en sevmediğim iş ne?|What chore do I dislike most?
En çok hangi filmi tekrar izledim?|Which film have I rewatched most?
Hangi hayvanı sahiplenmek isterdim?|Which pet would I adopt?
En sevdiğim mevsim ne?|What’s my favorite season?
İlk birlikte yediğimiz yemek neydi?|What was our first meal together?
Stresli bir günde beni ne rahatlatır?|What helps me unwind after a hard day?
Birlikte tekrar gitmek istediğim yer neresi?|Where would I like to go again with you?
Şu an öğrenmek istediğim beceri ne?|What skill do I want to learn now?
Bana göre güzel bir akşam nasıl başlar?|How does my ideal evening begin?
`);
export const truth=deck(`
En komik yanlış anlaşılmanı anlat.|Tell your funniest misunderstanding.
Hangi küçük jesti unutamıyorsun?|What small gesture has stayed with you?
İlk tanışmamızda seni ne şaşırtmıştı?|What surprised you when we first met?
En gereksiz alışverişin neydi?|What’s the most pointless thing you’ve bought?
Bir günlüğüne görünmez olsan ne yapardın?|What would you do if invisible for a day?
Birlikte hangi çılgınlığı denemek isterdin?|What wild idea should we try together?
Beni ilk kez ne zaman özledin?|When did you first miss me?
Kimse görmezken yaptığın komik bir şey ne?|What silly thing do you do when alone?
Çocukken inandığın tuhaf bir şeyi anlat.|What strange thing did you believe as a kid?
Hangi günümüzü tekrar yaşamak isterdin?|Which day together would you relive?
Benim hangi huyum sana geçti?|What habit have you picked up from me?
Birlikte yaşlanınca nasıl olacağımızı düşünüyorsun?|How do you picture us growing old together?
`);
export const dares=deck(`
Bir çay kaşığına ödül konuşması yap.|Give an award speech to a teaspoon.
Beni üç kelimeyle öv.|Compliment me in three words.
Hava durumunu opera gibi sun.|Sing the weather report like an opera.
Bir yastığa reklam filmi çekiyormuş gibi yap.|Act out an ad for a pillow.
Birlikte ilk tanışmamızı canlandır.|Act out our first meeting.
Bir dakika boyunca bana yeni bir takma ad bulup kullan.|Make up a nickname for me and use it for a minute.
Bir astronot gibi beş adım at.|Take five steps like an astronaut.
Gözlerin kapalı bir kalp çiz.|Draw a heart with your eyes closed.
Etraftaki bir nesneyi haber spikeri gibi anlat.|Describe an object like a newsreader.
15 saniye boyunca robot dansı yap.|Do a robot dance for 15 seconds.
İkimiz için iki satırlık şiir uydur.|Make up a two-line poem about us.
Bu akşama bir film adı ve slogan bul.|Give tonight a movie title and tagline.
`);
