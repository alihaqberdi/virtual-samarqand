# Virtual Samarqand

A 3D copy of the centre of Samarkand, Uzbekistan, that runs in the browser. Drive around the Registan square and the real streets near it, or race if you want a game. Nothing to install.

**Site: [registon.haqdodiy.uz](https://registon.haqdodiy.uz)** (desktop, keyboard) · [O'zbekcha](README.md)

![Registan square at dusk](hujjat/rasm/registon.jpg)

- The three madrasas of the Registan are modelled at real size, their tile patterns are drawn by code.
- Gur-e-Amir, Ruhabad and Aksaray mausoleums built to measurements taken from photographs, and the University Boulevard with its paths, canals, fountains and the Amir Temur statue.
- Streets and buildings come from OpenStreetMap. Terrain and the position and height of more than 19,000 trees come from satellite data. Press `M` for the city map.
- Day, dusk and night, with the madrasas lit after dark.
- Four small cars that everyone in Uzbekistan knows. Hand-written physics with a manual gearbox.
- A 1.9 km street circuit with a ghost of your best lap.
- Three radio tunes written for dutar, dombra and nay. Listen to them with their scores in `oyin/kuylar/`.
- Plain JavaScript modules and Three.js, included in the repository. No build step.

## Run it locally

You need Python 3 and Chrome or Edge. It works offline.

```
git clone https://github.com/alihaqberdi/virtual-samarqand
cd virtual-samarqand
python3 asboblar/server.py
```

Open http://localhost:8000/oyin/, change a file, reload the page. The page checks your computer first and picks a lighter look if it is slow; the "Yengil | To'liq" (light | full) switch on the start screen or the `G` key changes it. The trees, the three mausoleums and the boulevard are only in the full look.

## Contribute

Names and comments in the code are in Uzbek (Latin script). You are welcome to write code comments, issues and pull requests in English. A short English version of the rules is at the end of [CONTRIBUTING.md](CONTRIBUTING.md#in-english). The code map is [hujjat/TUZILISH.md](hujjat/TUZILISH.md).

Most wanted: touch controls for phones, testing on Firefox, Safari and weak computers, more landmarks of Samarkand.

## License

Code: [AGPL-3.0-or-later](LICENSE). Models, textures and music: CC BY-SA 4.0. Map data: © OpenStreetMap contributors, ODbL. Details: [LITSENZIYALAR.md](LITSENZIYALAR.md), credits: [MANBALAR.md](MANBALAR.md).

This is an independent project. It is not affiliated with any car manufacturer; names belong to their owners.
