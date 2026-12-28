Folder assets/ — tempat file pendukung situs.

MUSIK LATAR
-----------
Simpan musik latar di sini dengan nama persis: song-loop.mp3
Situs otomatis memakai file ini begitu ada (sebelum ada, situs
memutar mirror publik yang sudah disiapkan — jadi musik tetap
jalan, hanya file repo lebih awet jangka panjang).

Cara upload lewat github.com:
1. Buka folder assets/ di repo, klik "Add file" -> "Upload files".
2. Drag file MP3 (mis. fallingforyou-loop.mp3), lalu rename
   jadi song-loop.mp3.
3. Klik "Commit changes".

Nama & setelan lagunya diatur di gallery-media.js bagian siteMusic.

OVERTURE TIRAI PEMBUKA
----------------------
Film tirai beludru "Malam Zamrud" diputar begitu passcode benar
(ditarik curtains-fallingforyou.js). Ada DUA varian — dipilih
otomatis sesuai orientasi layar:

1. curtain-overture.mp4 — varian LANDSCAPE 1920x1080 (HD).
   Mirror publiknya:
   https://envs.sh/GfdQwMqc.mp4   (2,9 MB)
   Download (klik kanan -> Save):
   https://envs.sh/GfdQwMqc.mp4
2. curtain-overture-portrait.mp4 — varian PORTRAIT 1080x1920,
   supaya di ponsel tirai TIDAK terpotong kiri-kanan (varian
   16:9 lama ter-crop parah di layar tegak sehingga animasinya
   nyaris tak terlihat).
   Mirror publiknya:
   https://envs.sh/iUKEoKLQ.mp4   (4,8 MB)
   Download: https://envs.sh/iUKEoKLQ.mp4

Situs membaca sumber berurutan per orientasi:
- file di assets/ (paling awet, self-hosted) dulu,
- lalu mirror publik HD di atas,
- lalu mirror lama https://envs.sh/nv8I4IB8.mp4 (720p).

Untuk membuat versi lokal aktif, upload kedua MP4 ke folder
assets/ lewat github.com ("Add file" -> "Upload files") dengan nama
PERSIS seperti di atas, lalu commit. JANGAN me-rename / memindah
file ini: path-nya dirujuk modulnya.

Durasi 7,2 detik, tanpa suara (lagu latar yang jadi iringannya),
"sarang" moov di depan (faststart) supaya langsung bisa diputar.
Kalau mau diganti video tirai lain: tirai gelap, terbuka ke sisi,
durasi sekitar 7 detik, muted, dan siapkan dua orientasi kalau
bisa.
