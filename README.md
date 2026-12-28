# Virtual Samarqand

Samarqand markazining brauzerdagi 3D nusxasi. Registon maydonini va atrofidagi haqiqiy ko'chalarni mashinada kezasiz. Xohlasangiz, o'yin sifatida poyga ham qilasiz. Hech narsa o'rnatilmaydi.

**Sayt: [registon.haqdodiy.uz](https://registon.haqdodiy.uz)** (kompyuterda, klaviatura bilan) · [English](README.en.md)

![Registon maydoni, shom payti](hujjat/rasm/registon.jpg)

- **Registon.** Ulug'bek, Sherdor va Tillakori madrasalari haqiqiy o'lchamda, naqshlari kod bilan chizilgan.
- **Go'ri Amir, Ruhobod va Oqsaroy.** Uch maqbara suratlardan olingan o'lcham bilan qurilgan, tunda yoritiladi.
- **Universitet bulvari.** Yo'laklar, ariqlar, panjara, favvoralar va Amir Temur haykali.
- **Shahar.** Ko'cha va binolar OpenStreetMap xaritasidan, yer balandligi va 19 mingdan ortiq daraxtning joyi va bo'yi sun'iy yo'ldosh ma'lumotidan. `M` tugmasi butun xaritani ochadi: Bibixonim, Shohi Zinda, Siyob bozori.
- **Kunduz, shom va tun.** Tunda madrasalar yoritiladi, uylarning derazalari yonadi.
- **Mashinalar.** Damas, Matiz va ikki Nexia. Har birining og'irligi, motori va burilishi o'ziniki. Uzatma mexanik.
- **Poyga.** Kulolon ko'chalarida 1,9 km lik halqa, eng yaxshi aylanangiz yoningizda soya bo'lib yuradi.
- **Radio.** Dutor, do'mbira va nay uchun yozilgan uch kuy. Ularni notasi bilan alohida eshitish mumkin: `oyin/kuylar/`.

| Poyga ko'chasi | Tungi Registon |
|---|---|
| ![Poyga ko'chasi](hujjat/rasm/kocha.jpg) | ![Tungi Registon](hujjat/rasm/tun.jpg) |

| Go'ri Amir | Universitet bulvari |
|---|---|
| ![Go'ri Amir](hujjat/rasm/guramir.jpg) | ![Universitet bulvari](hujjat/rasm/bulvar.jpg) |

## Kompyuteringizda ochish

Kerak bo'ladigani: Python 3 va brauzer (Chrome yoki Edge). O'rnatish va yig'ish bosqichi yo'q, internet ham kerak emas.

```
git clone https://github.com/alihaqberdi/virtual-samarqand
cd virtual-samarqand
python3 asboblar/server.py
```

Windows'da `python3` o'rniga `python` yozing. Keyin brauzerda oching:

- http://localhost:8000/oyin/ shahar
- http://localhost:8000/oyin/kuylar/ kuylar

Faylni o'zgartirib, sahifani yangilasangiz, natijasi darrov ko'rinadi. Sahifa ochilishda kompyuterni o'zi tekshiradi va kuchsizroq bo'lsa, yengil ko'rinishni tanlaydi. Boshlanish ekranidagi «Yengil | To'liq» tanlovi yoki `G` tugmasi bilan almashtirasiz. Haqiqiy daraxtlar, uch maqbara va bulvar faqat to'liq ko'rinishda.

## Boshqaruv

| Klavish | Ishi |
|---|---|
| `W` `A` `S` `D` yoki strelkalar | gaz, burilish, tormoz |
| Bo'sh joy | stsepleniye |
| `C` | qo'l tormozi |
| `V` | haydovchi o'rnidan ko'rish |
| `M` | shahar xaritasi |
| `T` | kunduz, shom, tun (to'liq ko'rinishda) |
| `G` | to'liq yoki yengil ko'rinish (boshlanish ekranida) |
| `K`, `N` | radio, hamma tovushni o'chirish |
| `R`, `Esc` | joyiga qaytish, mashina tanlash |

## Hozirgi holati

Tayyor: Registon maydoni, Go'ri Amir, Ruhobod, Oqsaroy, Universitet bulvari, Kulolon poyga halqasi, butun markazning ko'chalari, daraxtlari va xaritasi. Bibixonim, Shohi Zinda va boshqa yodgorliklar hozircha soddaroq ko'rinishda.

Ma'lum kamchiliklar: Go'ri Amir oldidagi past devor tunda ortiqcha yorug', Ruhobod atrofidagi maysaning cheti ko'rinadi, yangi joyga birinchi yaqinlashganda rasm yarim soniyagacha to'xtashi mumkin.

Rejada: Bibixonim, Siyob bozori va Shohi Zindani ham shunday batafsil qilish, telefonda boshqarish, piyoda yurish.

## Hissa qo'shing

Loyiha hamma uchun ochiq. Dasturchi bo'lish shart emas: xato topish, mahallangizdagi binoni to'g'rilash yoki yaxshi fikr ham hissa. Tartibi va qoidalari [CONTRIBUTING.md](CONTRIBUTING.md) da, kodning xaritasi [hujjat/TUZILISH.md](hujjat/TUZILISH.md) da.

Hozir eng kerakli yordam:

- telefonda boshqarish (hozir faqat klaviatura va geympad);
- Firefox, Safari va kuchsizroq kompyuterlarda sinash;
- shahar joylari: Bibixonim, Siyob bozori, Shohi Zinda;
- sizning mahallangiz: xaritada yo'q yoki haqiqiysiga o'xshamaydigan joylar.

## Litsenziya

Kod: [AGPL-3.0](LICENSE). Model, naqsh va kuylar: CC BY-SA 4.0. Xarita ma'lumoti: © OpenStreetMap hissadorlari, ODbL. Qisqasi: oling, o'rganing, o'zgartiring, lekin o'zgartirganingiz ham ochiq qolsin va manbasi yozilsin. Batafsil: [LITSENZIYALAR.md](LITSENZIYALAR.md), manbalar: [MANBALAR.md](MANBALAR.md).

Mustaqil loyiha: avtomobil ishlab chiqaruvchilari bilan aloqasi yo'q, nomlar egalariga tegishli.
