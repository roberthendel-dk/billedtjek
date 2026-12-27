# Tredjepartsbiblioteker

Hentet fra npm 27.12.2026. `c2pa-web.js` og `pako.min.js` er samlet til én fil med esbuild 0.28.2. Resten er uændret.

| Mappe | Navn og version | Licens | Kilde |
|---|---|---|---|
| `vendor/exifreader/` | ExifReader 4.59.0 | MPL-2.0 | https://github.com/mattiasw/ExifReader |
| `vendor/c2pa/` | @contentauth/c2pa-web 0.17.5 og C2PA-tillidslister | MIT | https://github.com/contentauth/c2pa-js og https://github.com/c2pa-org/conformance-public. Den ældre liste (`ITL-`) er fra https://github.com/contentauth/verify-site |
| `vendor/mediainfo/` | mediainfo.js 0.3.9 | BSD-2-Clause | https://github.com/buzz/mediainfo.js |
| `vendor/ffmpeg/` | @ffmpeg/ffmpeg 0.13.0 og @ffmpeg/core 0.13.0 | MIT (ffmpeg) og GPL-2.0-or-later (kerne/) | https://github.com/ffmpegwasm/ffmpeg.wasm, også kildekode til kernen |
| `vendor/mediabunny/` | Mediabunny 1.66.8 | MPL-2.0 | https://github.com/Vanilagy/mediabunny |
| `vendor/tesseract/` | tesseract.js 7.0.0, tesseract.js-core 7.0.0, sprogdata dan og eng 1.0.0 | Apache-2.0, npm-pakkerne med sprogdata angiver MIT | https://github.com/naptha/tesseract.js |
| `vendor/leaflet/` | Leaflet 1.9.4 | BSD-2-Clause | https://github.com/Leaflet/Leaflet |
| `vendor/suncalc/` | SunCalc 2.1.4 | BSD-2-Clause | https://github.com/mourner/suncalc |
| `vendor/tz-lookup/` | tz-lookup 6.1.25 | CC0-1.0 | npm: tz-lookup |
| `vendor/libheif/` | libheif-js 1.23.7 | LGPL-3.0 | https://github.com/catdad-experiments/libheif-js |
| `vendor/utif/` | utif2 4.1.0 og pako 3.0.3 | MIT (pako: se LICENSE-pako) | npm: utif2 og pako |
| `vendor/pdfmake/` | pdfmake 0.3.16 med skrifttypen Roboto | MIT | https://github.com/bpampuch/pdfmake |
| `vendor/pdfjs/` | pdfjs-dist 6.5.438, legacy-udgaven (PDF.js) | Apache-2.0 | https://github.com/mozilla/pdf.js |
| `vendor/mozjpeg/` | @jsquash/jpeg 1.6.0 (MozJPEG) | Apache-2.0 | https://github.com/jamsinclair/jSquash |

## SHA-256

```
95df1be27ad4a45f498855baadd2050de1e3e0aa04ed2a23fc3ff79c60fa4ca3  vendor/c2pa/C2PA-TRUST-LIST.pem
619fc492f0784279d4b13894fadba0ff3c37b734e3d80e28e84774acd332b938  vendor/c2pa/C2PA-TSA-TRUST-LIST.pem
dfe328032e56f98b83f27f48a3642314124568b9f71ff471dffabf9b307c65d5  vendor/c2pa/ITL-allowed.pem
db57e50b9bd4e4c786cbb91f38fd85e2af6a9d5412438a8cddcc42688df07ae5  vendor/c2pa/ITL-anchors.pem
1044c30a906b0c9cbe28b4a4c0002ca56a718f0ae22b9af83238543a07d0e718  vendor/c2pa/ITL-store.cfg
965978c332ecabd724dbfd0429da5a35e4609d803d1900b3e72e66e3776f696c  vendor/c2pa/c2pa-web.js
9d5211fdf3722864c2fb8c66cb7f4d8ce4c22eb0c27092bb5b1b4df3cf39ed1b  vendor/c2pa/c2pa_bg.wasm
45162c40ac14021630ce67928feb338ad1ff6c31dceb3a3bebde946d0dc83b2d  vendor/c2pa/c2pa_worker.js
7038aee3c4f356005e0d551ea3cf872775e75c7f51314ace8e5b0243eb9a71db  vendor/exifreader/exif-reader.js
31050bfeffe3ab0ab1dad8bd44c95bb5c14b3bc73e51153c4f2dc2ff011f5d8c  vendor/ffmpeg/classes.js
53b578a37608cc798e304443ee36c71a4b498d37f974100275f180f3ca626cf7  vendor/ffmpeg/const.js
2e6d9030ebc9409bb3e8e36e8a486e9e1470775a01f86b64e21358a0ea45dc64  vendor/ffmpeg/errors.js
ed884b3c6ecfd31ee5804d6307b30a403b6226cb7c4d130ad542fb27762c2bbf  vendor/ffmpeg/index.js
3768cf6956aed622263e073851e8fbda70fc18edf6b4daa66d04ae55ed262b5f  vendor/ffmpeg/kerne/ffmpeg-core.js
835a6df221f059011db44c2d3a77bdfc3028518e505e9deb05c380ccc6fd5996  vendor/ffmpeg/kerne/ffmpeg-core.wasm
72f80e6fd44fcd18b55c9a0deb3bc70b9bb37480cf969045ca4521f5a11300f5  vendor/ffmpeg/types.js
a097503d8b263d5f646aa80d017954eace025bfc60c8dd2cd898ebf151661d38  vendor/ffmpeg/utils.js
2255b0560983ad8df20fb0514b13105ee5a99cefa37fb2cab99aa378a07de2fc  vendor/ffmpeg/worker.js
066daca850d8ffbef007af00b06eac0015728dee279c51f3cb6c716df7c42edf  vendor/leaflet/images/layers-2x.png
1dbbe9d028e292f36fcba8f8b3a28d5e8932754fc2215b9ac69e4cdecf5107c6  vendor/leaflet/images/layers.png
00179c4c1ee830d3a108412ae0d294f55776cfeb085c60129a39aa6fc4ae2528  vendor/leaflet/images/marker-icon-2x.png
574c3a5cca85f4114085b6841596d62f00d7c892c7b03f28cbfa301deb1dc437  vendor/leaflet/images/marker-icon.png
264f5c640339f042dd729062cfc04c17f8ea0f29882b538e3848ed8f10edb4da  vendor/leaflet/images/marker-shadow.png
a7837102824184820dfa198d1ebcd109ff6d0ff9a2672a074b9a1b4d147d04c6  vendor/leaflet/leaflet.css
db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a  vendor/leaflet/leaflet.js
ec22b8b60ac056c354d476168e5e27e8f7db92250a0b6f607a96e52ff11db926  vendor/libheif/libheif.js
9bf5bc3831018db9c8a44772afe4bdd4580d958564284178de141985606e3ede  vendor/libheif/libheif.wasm
e3792bdb58f6ea8de3d74a30b380057661a7621447a54df21090a0b3c8da8d8b  vendor/mediabunny/mediabunny.min.mjs
8849ed8de015e78349a262f08ea9995ae67aa2af5678f80c011cb7e8117c46bd  vendor/mediainfo/MediaInfoModule.wasm
a463efc10879bb520be4bcc12a9a4b3cf80820512af838a7d6757ef0c4fc3e11  vendor/mediainfo/mediainfo.js
a6836b2d03d4fdda64b4aef380e6298d7421c070e7e1e4cf13ec129df7aa0b5e  vendor/mozjpeg/mozjpeg_dec.js
a7c4b12169817e779ff4af137981393ae924944e167ad1bd95747c9199162d3e  vendor/mozjpeg/mozjpeg_dec.wasm
93d3b28a4c9d3278acbbe0e23ff244ec3a6bfb13e51647b87eea311a8d747694  vendor/mozjpeg/mozjpeg_enc.js
24d4177f1c4963e2058b107189249651c61fdef125570e79b1dfb63c8bb49326  vendor/mozjpeg/mozjpeg_enc.wasm
28badb36711234eadc7b7e02fbf645de1a33ded496db18fb975fd82d888a35e4  vendor/pdfmake/pdfmake.min.js
f3db5ac36ce8c9a6a3f55d5d00c2a0e21a3d7698db149dff22f4e670ffcfd5c4  vendor/pdfmake/vfs_fonts.js
522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42  vendor/pdfjs/pdf.min.mjs
b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31  vendor/pdfjs/pdf.worker.min.mjs
c6d9b43a0ff321751f5c8bb8149328036b3114ab538682ca9e94d72c1a30dd7c  vendor/suncalc/index.js
eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680  vendor/tesseract/kerne/tesseract-core-lstm.wasm.js
861a536cf9ef8e63cb644d57bab39c388f37f7d6b6f60024b741c5f6b39a59b3  vendor/tesseract/kerne/tesseract-core-relaxedsimd-lstm.wasm.js
c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38  vendor/tesseract/kerne/tesseract-core-simd-lstm.wasm.js
6af1a07c22894b728ebc75f0fd0c8519eca002cfab6da903eb4d62e24f163abc  vendor/tesseract/sprog/dan.traineddata.gz
45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91  vendor/tesseract/sprog/eng.traineddata.gz
64871d76c75609fd5413b88a8171e2ef40deedd77d5875ba23df104b2d05eb29  vendor/tesseract/tesseract.esm.min.js
576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d  vendor/tesseract/worker.min.js
906852259d2157fa80d44eaa8c170ab731ae6497a0a0a066452b79a43125c8d4  vendor/tz-lookup/tz.js
290e83d171a73f604b2d1723861b0b55ba7308f79a8bb594360e627474fb30d1  vendor/utif/UTIF.js
a5777d35bff1b0977512318ba0744bbccf590481de670c1f28ee270b71872fcb  vendor/utif/pako.min.js
```
