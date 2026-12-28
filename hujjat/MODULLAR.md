# Modullar

Bu ro'yxat modullarning birinchi qatoridan yig'ilgan. Umumiy tuzilish [TUZILISH.md](TUZILISH.md) da.

## O'yin (`oyin/js/`)

| Fayl | Vazifasi |
|---|---|
| [`asosiy.js`](../oyin/js/asosiy.js) | O'yinning o'zi. Sahna, mashina, kamera, yo'lak va ko'rsatkichlarni ulaydi, window.__oyin ni beradi. Uni index.html ochadi |
| [`boshqaruv.js`](../oyin/js/boshqaruv.js) | Boshqaruv: hamma manba (klaviatura, kod, keyin sensorli ekran) shu yerda bitta holatga yig'iladi |
| [`chiroq.js`](../oyin/js/chiroq.js) | Mashina chiroqlari: tormoz bosilganda qizil, orqaga yurganda oq yonadi |
| [`effekt.js`](../oyin/js/effekt.js) | Shina izi, tutun, chang va egzoz. Rasm fayli yo'q: bulutcha kanvasda chiziladi |
| [`faro.js`](../oyin/js/faro.js) | Oldingi chiroq: qorong'ida mashina oldidagi yo'lni yoritadi |
| [`geympad.js`](../oyin/js/geympad.js) | Geympad. HAQIQIY PULTDA SINALMAGAN: navigator.getGamepads o'rniga soxta pult berib sinalgan |
| [`kabina.js`](../oyin/js/kabina.js) | Haydovchi o'rnidan ko'rinish: V tugmasi (yoki ekrandagi V belgisi) bilan almashadi |
| [`kamera.js`](../oyin/js/kamera.js) | Kamera |
| [`kocha-rang.js`](../oyin/js/kocha-rang.js) | Yangi ko'cha ko'rinishida (samarqand/js/kocha/) o'yinning o'z narsalari: rangi, nuri, tutuni, izi va joyi |
| [`kocha.js`](../oyin/js/kocha.js) | Yangi ko'cha ko'rinishining (shahar.kocha) qattiq narsalari |
| [`mashina.js`](../oyin/js/mashina.js) | Mashina: qo'lda yozilgan fizika (qat'iy qadam): motor, stsepleniye, besh uzatma, g'ildirak sirpanishi, burilish, to'qnashuv |
| [`model.js`](../oyin/js/model.js) | Mashina modeli |
| [`ochilish.js`](../oyin/js/ochilish.js) | Yangi ko'cha sahifasining ochilishi |
| [`piyoda.js`](../oyin/js/piyoda.js) | Piyoda yurish. F: mashinadan tushish va unga qayta o'tirish; WASD yoki strelka: yurish; W tez ikki marta (yoki Shift): yugurish |
| [`poyga.js`](../oyin/js/poyga.js) | Poyga: nazorat nuqtalari, aylanish vaqti, yo'lakka qaytish joyi va sahnadagi belgilar (darvozalar, yo'ldagi strelkalar) |
| [`qorovul.js`](../oyin/js/qorovul.js) | O'yin ichidagi qorovul: kadr sekinlashsa, sifatni pog'ona-pog'ona pasaytiradi |
| [`radio.js`](../oyin/js/radio.js) | radio. Uch kuy kod bilan yozilgan: dutor, do'mbira, nay. Tayyor yozuv yo'q |
| [`registon-kirish.js`](../oyin/js/registon-kirish.js) | Registonda haydash: kirish parvozi, erkin haydash, qaytish joylari, pastdagi maslahat |
| [`shahar.js`](../oyin/js/shahar.js) | Shahar sahnasi: Mini Samarqand modullaridan (samarqand/js/) qurilish bloklarini olib, mashina balandligidan qarashga moslab yig'adi |
| [`sharpa-yol.js`](../oyin/js/sharpa-yol.js) | Sharpaning tayyor aylanalari: haydovchi dastur yurgan (epchil), qo'lda tahrirlanmaydi |
| [`sharpa.js`](../oyin/js/sharpa.js) | Sharpa: eng yaxshi aylana o'yinchining yonida shaffof mashina bo'lib yuradi |
| [`sinov.js`](../oyin/js/sinov.js) | Sinov rejimi: mashina yo'lakni o'zi bosib o'tadi, kadr vaqti, chizish narxi, to'qnashuvlar va aylanish vaqti o'lchanadi |
| [`sozlama.js`](../oyin/js/sozlama.js) | Sozlanadigan sonlar. Tezlik, og'irlik, burilish, kamera, yo'lak va sifat shu faylda, nomi bilan |
| [`suv.js`](../oyin/js/suv.js) | Sayoz ariq. Mashina suvga kirsa sekinlashadi, suv sachraydi, «shaa» degan tovush chiqadi |
| [`tag.js`](../oyin/js/tag.js) | Mashinaning tagi. mashinalar/&lt;kalit>_tag.glb o'yinchining mashinasiga qo'shiladi: yonboshlaganda motor, kardan, ko'prik, truba ko'rinadi |
| [`tanlash.js`](../oyin/js/tanlash.js) | Boshlanish ekrani: mashinalar Registon maydonida turadi, orqasida uch peshtoq, pastda ikki yo'l: `W` Registon va `P` Poyga |
| [`tiqildi.js`](../oyin/js/tiqildi.js) | Tiqilib qolganda chiqish yo'li |
| [`toqnashuv.js`](../oyin/js/toqnashuv.js) | To'qnashuv: binolar va yodgorliklar izlari (poligonlar) katakli jadvalga solinadi, mashina doiralar bilan tekshiriladi |
| [`tosiqlar.js`](../oyin/js/tosiqlar.js) | Yo'ldagi to'siqlar |
| [`tovush.js`](../oyin/js/tovush.js) | tovush. Hammasi brauzerda hisoblab chiqariladi (WebAudio): tayyor yozuv yo'q |
| [`vaqt.js`](../oyin/js/vaqt.js) | Kecha-kunduz: T tugmasi haydab ketayotganda vaqtni almashtiradi: kunduz, shom, tun, yana kunduz |
| [`xarita.js`](../oyin/js/xarita.js) | Shahar xaritasi. `M`: o'yin to'xtaydi, butun shahar yuqoridan ko'rinadi; haydash paytida burchakda dumaloq kichik xarita |
| [`xavf.js`](../oyin/js/xavf.js) | Ag'anish xavfi: kamera.js, tovush.js va effekt.js bitta songa qaraydi, uchalasi bir vaqtda va bir xil kuchda gapiradi |
| [`yaqin.js`](../oyin/js/yaqin.js) | Yaqin izlar (tezlik hissi): mashina atrofidagi yo'l qoplamasi |
| [`yer.js`](../oyin/js/yer.js) | Mashina tagidagi yer: yuzasi, qiyaligi va notekisligi |
| [`yolak.js`](../oyin/js/yolak.js) | Poyga yo'lagi: city.json dagi yo'l bo'laklaridan yopiq halqa yig'adi, nazorat nuqtalari va avtopilot rejasini beradi |
| [`yuza.js`](../oyin/js/yuza.js) | Yo'l yuzasi tovush va kamera uchun. Manba bitta: fizikaning g'ildiraklari yurayotgan notekislik (yer.js -> mashina.ichki.yol) |

## Shahar: umumiy (`samarqand/js/`)

| Fayl | Vazifasi |
|---|---|
| [`city.js`](../samarqand/js/city.js) | Shahar to'qimasi: 8 000 ga yaqin oddiy bino, yo'llar, daraxtlar va ko'cha chiroqlari |
| [`data.js`](../samarqand/js/data.js) | city.json ni o'qish va tayyorlash (OpenStreetMap ma'lumotlari) |
| [`sky.js`](../samarqand/js/sky.js) | Osmon gumbazi va kun vaqti: quyosh/oy yo'nalishi, yorug'lik rangi, tuman, tungi rejim |
| [`terrain.js`](../samarqand/js/terrain.js) | Relyef (Afrosiyob tepaliklari), yer teksturasi va "maket" asosi |
| [`textures.js`](../samarqand/js/textures.js) | Barcha teksturalar kod bilan chiziladi (canvas): g'isht, koshin naqshlari, peshtoq bezaklari, yo'l va devorlar |
| [`util.js`](../samarqand/js/util.js) | Umumiy yordamchilar: tasodifiy sonlar, poligon geometriyasi, mesh yig'uvchi |

## Yer balandligi va yo'l yuzasi (`samarqand/js/relyef/`)

| Fayl | Vazifasi |
|---|---|
| [`bino.js`](../samarqand/js/relyef/bino.js) | js/sifat3/bino.js ning relyefli o'rinbosari: do'kon, darvoza va quvurlar binoning haqiqiy poydevoriga qarab turadi (poydevor.js), tagi esa o'z oldidagi yerga tushadi (nus |
| [`chiroq.js`](../samarqand/js/relyef/chiroq.js) | js/sifat3/chiroq.js ning relyefli o'rinbosari |
| [`city.js`](../samarqand/js/relyef/city.js) | js/city.js ning relyefli o'rinbosari: bino, daraxt, mashina va chiroq haqiqiy balandlikka o'tiradi |
| [`dala.js`](../samarqand/js/relyef/dala.js) | Bo'sh yer. Xaritada turi yozilmagan ochiq yer bir xil och qum rangida edi, haydovchi ko'zida plyajga o'xshardi |
| [`data.js`](../samarqand/js/relyef/data.js) | js/data.js ning o'rinbosari: yo'lning eni va holati samarqand/data/yol-holati.json dan (OpenStreetMap belgilari) |
| [`devor.js`](../samarqand/js/relyef/devor.js) | js/sifat3/devor.js ning relyefli o'rinbosari: osmondagi eshiklar yo'qoladi |
| [`guramir.js`](../samarqand/js/relyef/guramir.js) | Go'ri Amir, suratlar bilan solishtirilgan ikki tuzatish |
| [`holat.js`](../samarqand/js/relyef/holat.js) | Yo'l holatining ko'rinishi: fizika (relyef.js, qoplama va gadir) qaysi yuzani sezsa, ko'z ham shuni ko'radi |
| [`kes.js`](../samarqand/js/relyef/kes.js) | Tayyor yodgorlik guruhini tahrirlash: asl kod (js/monuments.js) o'zgarmaydi, qurilgan guruhidan ortiqcha uchburchaklar olinadi va o'rniga yangi bo'laklar qo'shiladi |
| [`manba.js`](../samarqand/js/relyef/manba.js) | Relyef ma'lumotining majburiy muallif yozuvi |
| [`maqbara.js`](../samarqand/js/relyef/maqbara.js) | Oqsaroy va Ruhobod maqbaralari: asl kod (monuments.js) ikkalasini oddiy g'isht quti va yarim shar qilib chizadi |
| [`masjid.js`](../samarqand/js/relyef/masjid.js) | Kichik masjidlar. Asl kod (city.js, monuments.js) har kichik masjidga suvalgan oddiy devor va TASODIFIY gumbaz qo'yadi |
| [`monuments-bol.js`](../samarqand/js/relyef/monuments-bol.js) | Asl js/monuments.js ning nusxasi (tools dasturi chiqargan, qo'lda o'zgartirilmaydi): shakllar aynan o'sha, faqat buildMonuments generator qilingan, har binodan keyin `yie |
| [`monuments.js`](../samarqand/js/relyef/monuments.js) | js/monuments.js ning relyefli o'rinbosari: yodgorliklar va maydon to'shamasi o'z joyining balandligiga ko'tariladi |
| [`nusxa.js`](../samarqand/js/relyef/nusxa.js) | js/sifat3/nusxa.js ning relyefli o'rinbosari |
| [`poydevor.js`](../samarqand/js/relyef/poydevor.js) | Bino poydevori qiyalikda |
| [`registon-devor.js`](../samarqand/js/relyef/registon-devor.js) | Registon madrasalarining ko'cha tomondagi devorlari |
| [`relyef.js`](../samarqand/js/relyef/relyef.js) | Shahar relyefi va yo'l holati: BITTA manba |
| [`terrain.js`](../samarqand/js/relyef/terrain.js) | js/terrain.js ning relyefli o'rinbosari |
| [`tirgak.js`](../samarqand/js/relyef/tirgak.js) | Tosh poydevor, tirgak. Qiyalikdagi uyning pastki tomonida poydevor ko'rinib qoladi: haqiqiy ko'chada u toshdan terilgan tirgak devor bo'ladi, uy devorining davomi emas |
| [`yol.js`](../samarqand/js/relyef/yol.js) | js/sifat3/yol.js ning relyefli o'rinbosari |

## To'liq ko'rinish (`samarqand/js/kocha/`)

| Fayl | Vazifasi |
|---|---|
| [`daraxt.js`](../samarqand/js/kocha/daraxt.js) | Ko'cha: daraxtlar. Shoxi kod bilan o'sadi (tana, shox, novda), tanasining pasti oqlangan. Fasl: qishda yalang'och, yozda har bargi alohida yaproq |
| [`halqa.js`](../samarqand/js/kocha/halqa.js) | Kulolon poyga halqasining ko'chasi (1,93 km) haqiqiy balandlikda: yo'l, bordyur, yer tasmasi, devor, darvoza, uy, daraxt, o't, simyog'och, turgan mashina |
| [`mashina-boyoq.js`](../samarqand/js/kocha/mashina-boyoq.js) | Mashina bo'yog'i: to'rt mashinaning yangi ko'cha ko'rinishidagi sirtlari |
| [`naqsh.js`](../samarqand/js/kocha/naqsh.js) | Ko'cha: sirt naqshlari. Hammasi kod bilan, videokartada bir marta chiziladi (yuklab olingan rasm yo'q) |
| [`ochil.js`](../samarqand/js/kocha/ochil.js) | Ochilish: sahifa qotmasdan ochilishi uchun ikki narsa |
| [`osmon.js`](../samarqand/js/kocha/osmon.js) | Ko'cha: osmon va quyosh. Osmon rangi havodagi yorug'lik sochilishidan hisoblanadi (Reley, chang, ozon), bulutlari shovqindan |
| [`ot.js`](../samarqand/js/kocha/ot.js) | Ko'cha: yer ustidagi mayda hayot. Yaqinda haqiqiy o't tuplari (har tuki alohida, eni 2-3 mm, uzunligi 2-7 sm), bordyur va ariqda quruq barg |
| [`oyin.js`](../samarqand/js/kocha/oyin.js) | Yangi ko'cha ko'rinishi o'yinda. shaharQur: oyin/js/shahar.js dagi bilan bir xil nom, kirish va ro'yxat, ustiga bitta maydon: kocha (shakli va o'lchov birliklari  da) |
| [`soya.js`](../samarqand/js/kocha/soya.js) | Ko'cha: quyosh soyasi xaritalari |
| [`tasvir.js`](../samarqand/js/kocha/tasvir.js) | Ko'cha: bitta kadrning bosqichlari |
| [`turgan.js`](../samarqand/js/kocha/turgan.js) | Ko'cha: ko'cha chetida turgan mashinalar |
| [`uy.js`](../samarqand/js/kocha/uy.js) | Ko'cha: ko'cha bo'yidagi uylar, devor, darvoza va do'kon oldi |
| [`uylar.js`](../samarqand/js/kocha/uylar.js) | Ko'cha: oddiy uylar va hovli devorlari avtomatik |
| [`uzoq-yollar.js`](../samarqand/js/kocha/uzoq-yollar.js) | Yangi ko'cha ko'rinishida (js/kocha/) halqadan uzoqdagi ko'chalar |
| [`vaqt.js`](../samarqand/js/kocha/vaqt.js) | Kun vaqtlari va yer rasmining tusi (burchak.js dan ajratilgan, o'yin burchakning o'zini yuklamaydi) |
| [`yadro.js`](../samarqand/js/kocha/yadro.js) | Ko'cha, yadro: hamma materialga umumiy yorug'lik qoidasi |
| [`yer.js`](../samarqand/js/kocha/yer.js) | Ko'cha: yo'l sirti, bordyur, ariq, yo'lak va yer |
| [`yodgor.js`](../samarqand/js/kocha/yodgor.js) | Ko'cha: Registon binolarining sirti |

## Registon (`samarqand/js/registon/`)

| Fayl | Vazifasi |
|---|---|
| [`binolar.js`](../samarqand/js/registon/binolar.js) | Registonning uch madrasasi: yangi, haqiqiy hajmli shakl |
| [`maydon-naqsh.js`](../samarqand/js/registon/maydon-naqsh.js) | Registon maydonining o'z naqshlari: g'isht, marmar, supa devori, terrakota plitka, mayda tosh, maysa, gulzor, girih lavha |
| [`maydon.js`](../samarqand/js/registon/maydon.js) | Registon maydoni va atrofi: g'isht to'shama, Sherdor va Tillakori supasi, zinalar, janubiy tomosha joyi, ikki tekis yo'l (mashina uchun), maysazor, gulzor, chiroq, o'rind |
| [`naqsh.js`](../samarqand/js/registon/naqsh.js) | Registon naqshlari: yuklovchi. Rasmlar oldindan chizib qo'yilgan (rasm/&lt;nom>.webp), bu yerda hech narsa hisoblanmaydi |
| [`shakl-qism.js`](../samarqand/js/registon/shakl-qism.js) | Registon binolarining umumiy qismlari: lavha, tokcha, arqon ustun, minora va qalpog'i, qovurg'ali gumbaz, muqarnasli yarim gumbaz, marmar etak, eshik |
| [`shakl-ravoq.js`](../samarqand/js/registon/shakl-ravoq.js) | Registon: ravoq egri chizig'i. Ikki yoy: pastdagisi yelkada tik boshlanadi, yuqoridagisi deyarli to'g'ri va o'qda o'tkir uch qiladi |
| [`shakl-sherdor.js`](../samarqand/js/registon/shakl-sherdor.js) | Sherdor |
| [`shakl-tana.js`](../samarqand/js/registon/shakl-tana.js) | Registon binolarining umumiy tanasi: yon devor (panjarali darchalar bilan), peshtoqcha, hovli (hujralar va to'rt peshtoqcha), past g'isht gumbaz |
| [`shakl-tillakori.js`](../samarqand/js/registon/shakl-tillakori.js) | Tillakori |
| [`shakl-ulugbek.js`](../samarqand/js/registon/shakl-ulugbek.js) | Ulug'bek |
| [`shakl-yigish.js`](../samarqand/js/registon/shakl-yigish.js) | Registon binolari: shakl yig'uvchi. Hamma yuzalar material nomi bo'yicha bitta to'rga yig'iladi (chizish buyrug'i kam bo'lsin), UV metrda |
| [`ula.js`](../samarqand/js/registon/ula.js) | Registonning yangi ko'rinishini ko'chaga ulash |

## Yengil ko'rinish (`samarqand/js/sifat3/`)

| Fayl | Vazifasi |
|---|---|
| [`bino.js`](../samarqand/js/sifat3/bino.js) | Uylarning pastki qavati, sifat 3. Devorlar faqat tekstura edi: haydovchi yonidan o'tganda ko'cha bo'sh ko'rinardi |
| [`chiroq.js`](../samarqand/js/sifat3/chiroq.js) | Ko'cha chiroqlari va simyog'ochlar, sifat 2 |
| [`daraxt.js`](../samarqand/js/sifat3/daraxt.js) | Daraxtlar, sifat 3. Toj silliq ko'pburchak edi: haydovchi tepasida osilib turganda "o'yinchoq" ekani bilinardi |
| [`devor.js`](../samarqand/js/sifat3/devor.js) | Devor yuzasi va gumbaz bo'yni naqshi, sifat 3 |
| [`nusxa.js`](../samarqand/js/sifat3/nusxa.js) | Shahar sifati 2: ko'p nusxali buyumlar (simyog'och, chiroq, soyabon) uchun umumiy yordamchilar |
| [`sifat.js`](../samarqand/js/sifat3/sifat.js) | Shahar sifati 3: tayyor qurilgan Mini Samarqand sahnasini haydovchi ko'ziga yaxshilaydi |
| [`yer.js`](../samarqand/js/sifat3/yer.js) | Yer, sifat 2: terrain.js dagi yer rasmi (84 sm/piksel) o'zgarmaydi, ustiga yaqindan ko'rinadigan dona qo'shiladi (tuproqda tosh, o'tda ko'kat) |
| [`yol.js`](../samarqand/js/sifat3/yol.js) | Yo'llar, sifat 2. Joyi, eni va balandligi city.js dagi buildRoads bilan bir xil (o'yin fizikasi, shina izi va mayda narsalar shunga bog'langan) |
| [`yoruglik.js`](../samarqand/js/sifat3/yoruglik.js) | Yorug'lik va osmon, sifat 2 |
| [`yuza.js`](../samarqand/js/sifat3/yuza.js) | Shahar sifati 2: yo'l va yer uchun umumiy shovqin teksturasi va shader bo'laklari |
