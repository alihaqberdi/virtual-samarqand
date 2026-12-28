# Hissa qo'shish

Bu loyiha hamma uchun ochiq. Dasturchi bo'lish shart emas. [English version below.](#in-english)

## Nima qila olasiz

| Nima | Qanday |
|---|---|
| Xato topdingiz | «Xato» issue oching: nima qildingiz, nima bo'ldi, qaysi brauzer va kompyuter |
| Fikringiz bor | «Taklif» issue oching: nima va nega. Avval shunga o'xshashi yo'qmi, qarang |
| Shaharni bilasiz | Haqiqiysiga o'xshamaydigan bino, ko'cha yoki daraxtni ayting: joyi va o'zingiz olgan surati bilan |
| Kod yozasiz | Pastdagi tartib bo'yicha |
| Model, kuy yoki tovush qilasiz | Avval issue oching: o'lchami va uslubini kelishamiz |

## Kod yuborish tartibi

1. Mayda tuzatishni darrov yuboring. Katta ishdan oldin issue oching va javobini kuting: shuni boshqa odam ham qilayotgan bo'lishi mumkin.
2. Omborni fork qiling va yangi branch oching.
3. `python asboblar/server.py` bilan oching, o'zgartiring va o'yinning o'zida sinang: to'liq ko'rinishda ham, yengilida ham (`G` tugmasi).
4. `python asboblar/tekshir.py` ni yurgizing, oxirida «toza» desin.
5. Pull request oching. Bitta pull request ichida bitta ish bo'lsin. Nima o'zgargani, nega va qanday sinaganingizni yozing. Ko'rinish o'zgargan bo'lsa, oldingi va keyingi suratini qo'ying.

Keyin nima bo'ladi: avtomatik tekshiruv yuradi, loyiha jamoasi ko'rib, izoh yozadi. `main` ga faqat loyiha egasi qo'shadi, saytga ham faqat u chiqaradi. Rad etilsa, sababi yoziladi.

## Qoidalar

1. **Ish o'zingizniki bo'lsin.** Boshqa o'yindan olingan model, rasm yoki tovush, internetdan topilgan surat yoki kuy qabul qilinmaydi. Ochiq litsenziyali narsa (CC0, CC BY, MIT) bo'lsa, manbasini `MANBALAR.md` ga yozing. «Notijorat» (NC) yoki «o'zgartirilmasin» (ND) sharti bor narsa bo'lmaydi.
2. **Sun'iy intellekt** ishlatsangiz bo'ladi, faqat pull request'da ayting. Kodni o'zingiz tushuning va sinang.
3. **Savdo belgilari yo'q.** Zavod belgisi, firma nomi va reklama qo'yilmaydi.
4. **Tarixiy binolar manba bilan.** O'lcham va ko'rinish suratdan, xaritadan yoki kitobdan olinadi, manbasi yoziladi. Taxmin qilingan joyi izohda «rekonstruksiya» deb belgilanadi. Arabiy yozuvga o'xshatib soxta xat chizilmaydi, o'rniga geometrik naqsh qo'yiladi.
5. **Hurmat.** Masjid, maqbara va qabristonni buzadigan yoki masxara qiladigan narsa qabul qilinmaydi. Haqorat, kamsitish va siyosiy tashviqot ham.
6. **Tez ochilsin, silliq yursin.** O'yin oddiy kompyuterda ham ishlashi kerak. Bitta model 300 KB, bitta rasm 250 KB dan oshmasin. Ochilguncha yuklanadigan hajmga 100 KB dan ko'p qo'shsangiz, sababini yozing.
7. **Tashqariga so'rov yo'q.** Reklama, kuzatuv va tashqi skript qo'shilmaydi. Yangi kutubxona faqat issue'da kelishilgandan keyin.
8. **Kod uslubi.** Oddiy JavaScript modullari, yig'ish bosqichi yo'q. Nomlar va izohlar o'zbekcha (lotin yozuvida), inglizcha ham bo'ladi. Birliklar: metr, soniya, kilogramm. Siqilgan yoki chalkashtirilgan kod qabul qilinmaydi.
9. **Shaxsiy narsa yo'q.** Parol, kalit, odamlarning yuzi yoki mashina raqami ko'ringan suratni qo'ymang.

## Huquqlar

Hissangiz loyihaning litsenziyasi bilan chiqadi: kod AGPL-3.0-or-later, model, rasm va kuy CC BY-SA 4.0, xarita ma'lumoti ODbL ([LITSENZIYALAR.md](LITSENZIYALAR.md)). Muallifligi sizda qoladi, ismingiz [HISSADORLAR.md](HISSADORLAR.md) ga yoziladi.

Pull request ochish bilan ikki narsani tasdiqlaysiz:

1. Ish o'zingizniki yoki uni yuborishga haqqingiz bor.
2. Loyiha egasi uni o'yinning boshqa nashrlarida ham (masalan, telefon do'konida yoki Steam'da) boshqa shartlar bilan ishlatishi mumkin: bepul, muddatsiz, butun dunyoda.

Ikkinchisi nega kerak: do'konlarning shartlari AGPL bilan to'g'ri kelmaydi, bu ruxsatsiz o'yin u yerga chiqolmaydi.

## Savol

Issue oching. O'zbekcha, ruscha yoki inglizcha yozsangiz bo'ladi. Xavfsizlikka oid xatoni ochiq yozmang: [SECURITY.md](SECURITY.md).

---

## In English

Bug reports, ideas, local knowledge of Samarkand, code, models and music are all welcome. Issues and pull requests can be in Uzbek, Russian or English.

1. Send small fixes right away. Open an issue before big work and wait for a reply.
2. Fork, branch, run `python asboblar/server.py`, test in the game in both the full and the light look (`G` key), then run `python asboblar/tekshir.py`.
3. One pull request, one change. Say what changed, why, and how you tested it. Add before and after pictures if the look changed.
4. Your own work only. No assets from other games, no pictures or music found online. CC0, CC BY and MIT material is fine with credit in `MANBALAR.md`; no NC or ND licenses.
5. AI tools are allowed: say so in the pull request, understand and test what you send.
6. No car maker logos, brand names or ads. Historic buildings need a source; mark guesses as reconstruction; never draw fake Arabic script. Treat mosques and tombs with respect.
7. Keep it fast: a model up to 300 KB, a picture up to 250 KB. No external requests, trackers or new libraries without agreement. No build step, no minified code.
8. Only the project owner merges to `main` and publishes to the site.

**Rights.** Your contribution is released under the project licenses: AGPL-3.0-or-later for code, CC BY-SA 4.0 for models, pictures and music, ODbL for map data. You keep your copyright. By opening a pull request you confirm that the work is yours or that you have the right to submit it, and you grant the project owner a perpetual, worldwide, royalty-free, non-exclusive license to also use it in other releases of the game under other terms (app store rules are not compatible with the AGPL).
