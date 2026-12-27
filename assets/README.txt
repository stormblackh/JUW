Folder assets/ — tempat file pendukung situs.

MUSIK LATAR
-----------
Simpan musik latar di sini dengan nama persis: song-loop.mp3
Situs otomatis memakai file ini begitu ada (sebelum ada, situs
memutar mirror publik yang sudah disiapkan — jadi musik tetap
jalan, hanya file repo lebih awet jangka panjang).

Cara upload lewat github.com:
1. Buka folder assets/ di repo, klik "Add file" → "Upload files".
2. Drag file MP3 (mis. fallingforyou-loop.mp3), lalu rename
   jadi song-loop.mp3.
3. Klik "Commit changes".

Nama & setelan lagunya diatur di gallery-media.js bagian siteMusic.

OVERTURE TIRAI PEMBUKA
----------------------
curtain-overture.mp4 — film tirai beludru "Malam Zamrud" yang
diputar begitu passcode benar (ditarik curtains-fallingforyou.js).
Sama seperti musik latar, sumbernya dibaca berurutan:
1. localAsset — file ini (paling awet, self-hosted). Selama file
   ini belum ada di repo, situs otomatis memakai mirror publik:
   https://envs.sh/nv8I4IB8.mp4
2. Untuk membuat versi lokal aktif, upload MP4-nya ke folder
   assets/ lewat github.com ("Add file" → "Upload files") dengan
   nama persis: curtain-overture.mp4, lalu commit.
JANGAN me-rename/memindah file ini: path-nya dirujuk modulnya.
Durasi 7,2 detik, 1280x720, tanpa suara (lagu latar yang jadi
iringannya). Dirender sinematik offline; kalau mau diganti video
tirai lain, cukup timpa file ini (dan/atau mirror-nya) dengan
MP4 baru bertanda sama (muted, ~7 detik, gelap di tepi).
