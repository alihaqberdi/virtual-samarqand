# Kod qanday tuzilgan

Yig'ish bosqichi yo'q: brauzer `oyin/index.html` ni va undagi JavaScript modullarini o'zi yuklaydi. Har modulning vazifasi birinchi qatorida yozilgan, hammasining ro'yxati [MODULLAR.md](MODULLAR.md) da.

## Papkalar

| Papka | Ichida |
|---|---|
| `oyin/index.html` | sahifa, kompyuter tekshiruvi, modullar xaritasi (`id="nusxa-xarita"`) va yuklagich |
| `oyin/js/` | o'yin: haydash, kamera, tovush, poyga, xarita, ekrandagi belgilar |
| `oyin/mashinalar/` | mashina modellari (`.glb`) va o'lchamlari (`.json`) |
| `oyin/kuylar/` | radio kuylari, notalari va ularni eshitish sahifasi |
| `samarqand/js/` | shahar: bino, yo'l, daraxt, osmon |
| `samarqand/js/relyef/` | haqiqiy balandlik va yo'l yuzasi |
| `samarqand/js/kocha/` | to'liq ko'rinish: poyga ko'chasi, yorug'lik, soya, tun |
| `samarqand/js/registon/` | Registon maydoni va uch madrasa |
| `samarqand/js/joylar/` | boshqa batafsil joylar: Go'ri Amir, Ruhobod, Oqsaroy, Universitet bulvari. Har papkada `ula.js` (yengil: to'siqlari va yer balandligi) va `shakl.js` (yaqinlashganda yuklanadi), ro'yxati `royxat.js` da |
| `samarqand/js/sifat3/` | yengil ko'rinishdagi yo'l, daraxt va chiroqlar |
| `kutubxona/three/` | Three.js r160, o'zgartirilmagan. Yangilansa, `oyin/index.html` dagi xarita ham ko'riladi |
| `asboblar/` | mahalliy server va tekshiruv |

## Ikki ko'rinish

`G` tugmasi yoki manzildagi `&kocha=0` ko'rinishni almashtiradi. Har birining modullari `nusxa-xarita` da alohida turadi: `kocha` to'liq, `eski` yengil. Ba'zi modullar almashtirilgan: masalan `samarqand/js/city.js` so'ralsa, xarita `samarqand/js/relyef/city.js` ni beradi. Shuning uchun kodda uchragan yo'lni avval `imports` ro'yxatidan qidiring.

## O'yin moduli

`oyin/js/asosiy.js` sahna, mashina va kamerani quradi, keyin `MODULLAR` ro'yxatidagi modullarni bittalab ulaydi. Modul shunday ko'rinadi:

```js
export function ula(oyin) {          // oyin: sahna, mashina, shahar, hodisa va boshqalar
  return {
    kadr(dt) { },                    // har chizilgan kadrda
    qadam(dt) { },                   // fizikaning har qadamida (ixtiyoriy)
  };
}
```

Yangi modul qo'shish: faylni `oyin/js/` ga qo'ying, nomini `MODULLAR` ga va `nusxa-xarita` dagi `muz` va `oldin` ro'yxatlariga yozing.

## Nima qayerda o'zgartiriladi

| Kerak bo'lsa | Fayl |
|---|---|
| Mashinaning og'irligi, motori, burilishi | `oyin/js/sozlama.js`, `MASHINALAR` |
| Haydash fizikasi | `oyin/js/mashina.js` |
| Kamera | `oyin/js/kamera.js` |
| Poyga yo'li va to'siqlari | `oyin/js/yolak.js`, `HALQALAR` |
| Tovush | `oyin/js/tovush.js` |
| Kun vaqti va yorug'lik | `samarqand/js/kocha/vaqt.js`, `osmon.js` |

Koordinatalar: `x` sharqqa, `y` shimolga, metrda, boshi Registon markazida. Sahnada balandlik `y`, shimol `-z`.

## Sinash uchun manzil parametrlari

| Parametr | Ishi |
|---|---|
| `?maydon=1` | shaharsiz tekis maydon: fizikani sinash uchun |
| `?sinov=1` | mashina halqani o'zi yuradi, natija konsolga yoziladi |
| `?mashina=damas` | `damas`, `matiz`, `nexia1`, `nexia2` |
| `?kocha=0` | yengil ko'rinish |
| `?soat=2026-12-24T19:00` | kun vaqti |
| `?olcham=1920x1080` | rasm o'lchami |

Konsolda `__oyin.holat()` hozirgi tezlik, uzatma, joy va kadr vaqtini beradi.
