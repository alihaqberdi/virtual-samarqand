#!/usr/bin/env python3
"""Pull request yuborishdan oldingi tekshiruv. Hech narsani o'zgartirmaydi, qo'shimcha dastur kerak emas.

    python asboblar/tekshir.py

Ko'radi: fayllar o'qiladimi, har import qilingan fayl joyidami, hajmlar chegaradami, tashqi manzil, savdo belgisi, kalit yoki parol yo'qmi.
GitHub ham har pull request'da shuni yurgizadi. Kod uslubini tekshirmaydi.
"""
import json
import os
import posixpath
import re
import sys

ILDIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MATN = {".js", ".html", ".json", ".md", ".py", ".yml", ".yaml", ".txt", ".svg", ".css"}
CHEGARA = {".glb": 300, ".webp": 250, ".jpg": 250, ".png": 250, ".mp3": 1000, ".bin": 600, ".json": 700, ".js": 200}      # KB
KATTA = {"samarqand/js/registon/rasm/timpan-sherdor.webp": 800, "kutubxona/three/build/three.module.js": 1300,
         "samarqand/js/joylar/bulvar/rasm/qatlam.webp": 400, "samarqand/js/kocha/rasm-yol-1.webp": 300, "samarqand/js/kocha/rasm-yol-3.png": 1050}      # chegaradan katta bo'lishiga kelishilgan fayllar
MANZIL = ("https://www.openstreetmap.org/copyright", "http://www.w3.org/", "http://127.0.0.1:8772/")
TAQIQ = [
    (re.compile(r"\b(Chevrolet|Daewoo|UzAuto|General Motors)\b", re.I), "savdo belgisi"),
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY|\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}|\bAKIA[0-9A-Z]{16}\b|\bsk-[A-Za-z0-9_-]{20,}"), "kalit yoki parol"),
    (re.compile(r"\b[A-Z]:\\\\?Users\\\\?\w+|/home/\w+/"), "shaxsiy papka yo'li"),
]
IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}/[^'"]+)\1|\bnew\s+URL\(\s*(['"])(\.{1,2}/[^'"]+)\3\s*,\s*import\.meta\.url""")
SHARTLI = {"samarqand/js/sifat3/qor.js", "samarqand/js/sifat3/qish.js"}      # qor kuni: hali tayyor emas, faqat &qor=1 da so'raladi

xato = []
fayllar = {}
for papka, ichki, nomlar in os.walk(ILDIZ):
    ichki[:] = [d for d in ichki if d not in (".git", "node_modules", "__pycache__")]
    for nom in nomlar:
        yol = os.path.join(papka, nom)
        fayllar[os.path.relpath(yol, ILDIZ).replace(os.sep, "/")] = yol

matnlar = {}
for y, yol in sorted(fayllar.items()):
    tur, hajm = posixpath.splitext(y)[1].lower(), os.path.getsize(yol) / 1024
    if tur in CHEGARA and hajm > KATTA.get(y, CHEGARA[tur]):
        xato.append("%s: %.0f KB, chegara %d KB" % (y, hajm, KATTA.get(y, CHEGARA[tur])))
    if tur not in MATN and not posixpath.basename(y).startswith(".") and posixpath.basename(y) != "LICENSE" and tur not in CHEGARA:
        xato.append("%s: bunday tur kutilmagan, nega kerakligini pull request'da yozing" % y)
    if tur in MATN:
        with open(yol, "rb") as f:
            b = f.read()
        try:
            m = b.decode("utf-8")
        except UnicodeDecodeError:
            xato.append("%s: UTF-8 emas" % y)
            continue
        if m.startswith("\ufeff"):
            xato.append("%s: boshida BOM belgisi bor, UTF-8 (BOMsiz) qilib saqlang" % y)
        matnlar[y] = m
        if tur == ".json":
            try:
                json.loads(m)
            except ValueError as x:
                xato.append("%s: JSON buzuq: %s" % (y, x))

almash = set()
try:
    xarita = json.loads(re.search(r'id="nusxa-xarita">(.*?)</script>', matnlar["oyin/index.html"], re.S).group(1))
    for nom, k in xarita.items():
        almash |= {posixpath.normpath("oyin/" + e) for e in k["imports"] if e.startswith(".")}
        for e in list(k["imports"].values()) + k["oldin"] + [k["kirish"]]:
            z = posixpath.normpath("oyin/" + e.split("?")[0])
            if z not in fayllar and not (e.endswith("/") and any(f.startswith(z + "/") for f in fayllar)):
                xato.append("oyin/index.html, xarita «%s»: %s yo'q" % (nom, e))
except (KeyError, AttributeError, ValueError) as x:
    xato.append("oyin/index.html: modullar xaritasi o'qilmadi (%r)" % x)

for y, m in matnlar.items():
    if y == "asboblar/tekshir.py":
        continue
    for qoida, nima in TAQIQ:
        for q in qoida.finditer(m):
            xato.append("%s:%d: %s" % (y, m.count("\n", 0, q.start()) + 1, nima))
    if y.endswith((".js", ".html")) and not y.startswith("kutubxona/"):      # tayyor kutubxonaning o'z izohlarida havolalar bor
        for q in re.finditer(r"https?://[^\s'\"`)<>\\]+", m):
            if not q.group().startswith(MANZIL):
                xato.append("%s:%d: tashqi manzil: %s" % (y, m.count("\n", 0, q.start()) + 1, q.group()[:80]))
    if y.endswith(".js"):
        for q in IMPORT.finditer(m):
            if m[m.rfind("\n", 0, q.start()) + 1:q.start()].lstrip().startswith("//"):      # izohdagi namuna
                continue
            z = posixpath.normpath(posixpath.join(posixpath.dirname(y), (q.group(2) or q.group(4)).split("?")[0]))
            if z not in fayllar and z not in almash and z not in SHARTLI and not any(f.startswith(z + "/") for f in fayllar):
                xato.append("%s:%d: import qilingan fayl yo'q: %s" % (y, m.count("\n", 0, q.start()) + 1, z))

for q in xato:
    print("  " + q)
print("%d fayl, %.1f MB: %s" % (len(fayllar), sum(map(os.path.getsize, fayllar.values())) / 1e6, "toza" if not xato else "%d ta kamchilik" % len(xato)))
sys.exit(1 if xato else 0)
