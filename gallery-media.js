/* ============================================================
   GALLERY-MEDIA.JS — pusat isi situs. Semua foto & video diatur
   di file ini, tidak perlu menyentuh file lain.

   CARA PAKAI:
   1. Share foto/video di Google Drive dengan izin "Anyone with
      the link".
   2. Salin File ID dari link share-nya — bagian panjang setelah
      "/d/" dan sebelum "/view".
      Contoh: https://drive.google.com/file/d/1AbCdEfGh.../view
                                 ^^^^^^^^^^^^^ ini File ID-nya
   3. Tempel File ID ke photoEntries / kidEntries / filmEntries di
      bawah, lalu isi width & height foto (buka infonya di Detail
      file, atau kasih perkiraan — dipakai untuk tata letak
      masonry supaya foto tidak ter-crop).

   FOTO MUNCUL DI 3 TEMPAT, SEMUA OTOMATIS:
   - 3 foto pertama  -> kipas polaroid di halaman pembuka
   - semua foto      -> galeri "Life Through Lenses"
   - kidEntries      -> dua pita conveyor (atas ke kiri, bawah ke
                        kanan) di section penutup

   LATAR HERO: satu foto di bawah (heroBackground) dipakai sebagai
   latar lembut section pertama — foto dari folder Drive "BG First".

   VIDEO SECTION FILM: ada dua slot di filmEntries, tiap slot punya
   judulnya sendiri (slot 1 "A Note from Us", slot 2 "Wedding from
   my POV") yang berganti sebagai judul section saat pindah frame.
   Videonya menyusul — begitu link/ID-nya diisi, kedua frame video
   otomatis aktif, ukurannya sama besar.
   Sumber video bisa:
   - id  : File ID Google Drive (butuh Worker streaming, lihat
           driveVideoProxyBaseUrl di bawah), atau
   - src : URL video lengkap (mis. hasil upload ke layanan hosting
           video) — dipakai apa adanya.
   ============================================================ */

/* Seluruh file dibungkus IIFE supaya nama-nama const di sini
   tidak bentrok dengan script.js di scope global. */
(function () {
"use strict";

const drivePhotoUrl = (fileId) =>
    `https://lh3.googleusercontent.com/d/${fileId}=w1600`;

// URL Cloudflare Worker untuk streaming video dari Google Drive.
// Kalau Worker belum di-deploy, biarkan kosong ("") — video "A
// Note from Us" lewat File ID belum bisa diputar; video dengan
// URL lengkap (src) tetap jalan.
const driveVideoProxyBaseUrl = "";
const driveVideoUrl = (fileId) =>
    driveVideoProxyBaseUrl ? `${driveVideoProxyBaseUrl.replace(/\/+$/, "")}/video/${fileId}` : "";

/* ----- FOTO GALERI "LIFE THROUGH LENSES" ---------------------
   Urutan penting: 3 foto pertama jadi sampul pembuka.
   Dua cara mengisi:
   - id     : File ID Google Drive (cara utama, di bawah).
   - src    : URL foto lengkap apa pun (mis. link hosting lain).
   alt dipakai untuk aksesibilitas, isi singkat saja. */
const photoEntries = [
    { id: "1RQJvHHbjWYI58tslzGozcG7yOtSSrAh-", width: 960, height: 540, alt: "Kenangan 1" },
    { id: "1ZTdZs2on_ViVftX3oGp41vDhUP8DJcOk", width: 960, height: 1281, alt: "Kenangan 2" },
    { id: "1YFZUaaADTW8u-xlLT7kqC6CshdskNC7D", width: 960, height: 960, alt: "Kenangan 3" },
    { id: "1GjXpARd0d5BGyDxNrd-WOFnNvt0if8fh", width: 960, height: 1281, alt: "Kenangan 4" },
    { id: "1MiIQyHZRW1_c2FqS9sjD86TYMYQOa0qL", width: 960, height: 720, alt: "Kenangan 5" },
    { id: "1w3fUu3_xqLDmFYz1K17pYOyfnghqG-WR", width: 960, height: 1281, alt: "Kenangan 6" },
    { id: "1_dWYodLoU311ibEBE5XqXzpLeDBfs29g", width: 960, height: 720, alt: "Kenangan 7" },
    { id: "1I1cpdKqGc-NmIfoXZshww_9cmNnBh4sS", width: 960, height: 720, alt: "Kenangan 8" },
    { id: "1GYbtlYxswvtFayx-eQevxTf9hwRFkB2X", width: 960, height: 639, alt: "Kenangan 9" },
    { id: "1biG6j44SEYn-_dUznyeX2OiqihhVoJEP", width: 720, height: 1242, alt: "Kenangan 10" },
    { id: "19hkr2HQiT4uqjEi_MIxmrBzMEo86_pWL", width: 960, height: 960, alt: "Kenangan 11" },
    { id: "1b87p451spwjXPZ0yZqwFRKJUsEuChRVt", width: 720, height: 1082, alt: "Kenangan 12" },
    { id: "1QMVyBtipyJUGshdzeYMayKWg7Ng88xZ8", width: 960, height: 720, alt: "Kenangan 13" },
    { id: "1AMh2oFoSjcjxwBXdyrmeNDmACH5pUn_-", width: 960, height: 639, alt: "Kenangan 14" },
    { id: "1TgvPWPUeKwVi_pnFT3Z0zg1Hk2N6XQiy", width: 960, height: 720, alt: "Kenangan 15" },
    { id: "1RoG6BejlDXeJqGcqBI_c6ZOxHuA_P3ce", width: 960, height: 720, alt: "Kenangan 16" },
    { id: "1zomViupk7v8Q-zg0IJcH4rcLb7Gem2Il", width: 960, height: 720, alt: "Kenangan 17" },
    { id: "1ZZq4kTKv3qBL3cc1f0fiN25l_epDHXru", width: 960, height: 540, alt: "Kenangan 18" },
    { id: "1o0avIgtqUu7d0xnna9v3zKo9_eoW-kdN", width: 960, height: 540, alt: "Kenangan 19" },
    { id: "1DjtRdMHccmbu426WoeUAKr_4fk4wudMv", width: 960, height: 543, alt: "Kenangan 20" },
    { id: "1rq3Udj7NToguSn0G6zTfgAPrdKtbIIV3", width: 960, height: 720, alt: "Kenangan 21" },
    { id: "1EAOIzqAJAvbVKiA8n8fCEcSo_KLGBySo", width: 960, height: 960, alt: "Kenangan 22" },
    { id: "1RctuvOue2yXaHrjCGmAt9-3scqgD-btY", width: 960, height: 603, alt: "Kenangan 23" },
    { id: "1OEj1egTozvN5FBf0ADpJpx69OPQsLci8", width: 960, height: 540, alt: "Kenangan 24" },
    { id: "1UW21F4dAi0MS9-S7IlszGiwd_JG26t0C", width: 960, height: 720, alt: "Kenangan 25" },
    { id: "1l_xa4UraHN8gGdl-Y8uFqH9CWtZdwrY1", width: 960, height: 720, alt: "Kenangan 26" },
    { id: "1epXsybWKBtSenUgiqrOaN6wrtvR8uksh", width: 960, height: 720, alt: "Kenangan 27" },
    { id: "1sExop_tXNBYdpVmUnerAJvpuX5ZJFZip", width: 960, height: 720, alt: "Kenangan 28" },
    { id: "1m1Q3MFlwSist13ULhAtIqZbhbJyy7Zsw", width: 960, height: 1281, alt: "Kenangan 29" },
    { id: "1r9pOFpeLR-xZ_c2oIgCUc2KftXKYu-o1", width: 960, height: 1281, alt: "Kenangan 30" },
    { id: "1V04A8n-ohRgiHhhenUUZKmN3dHCNPBn7", width: 960, height: 720, alt: "Kenangan 31" },
    { id: "10_4XoEHPwHsrk0uSVPykuK5reH0V_vL1", width: 960, height: 720, alt: "Kenangan 32" },
    { id: "1aNyMDbsB_YZnlJfEkcXKJ0kGsZ7suDU6", width: 960, height: 720, alt: "Kenangan 33" },
    { id: "1CNvGVCnJYWCc-YYwtwLbn-4PmLZl0YKa", width: 960, height: 1281, alt: "Kenangan 34" },
    { id: "1CtA8L39vxRjx2WYoePUGHvMpsVT9GcET", width: 960, height: 1266, alt: "Kenangan 35" },
    { id: "1QaMlF6_Xpf0htzUXo1BFOsy_zEp2qElJ", width: 960, height: 1125, alt: "Kenangan 36" },
    { id: "1zqHAN-VVpf-w9LnEaZaoJyW7OybPLm35", width: 960, height: 750, alt: "Kenangan 37" },
    { id: "1T73zkGSpfKdCyzxPN0-GDxvZIuTsWOZZ", width: 960, height: 960, alt: "Kenangan 38" },
    { id: "13tMtodFglJiRpJ3_EEJ_MWpLtuf7UAUc", width: 960, height: 789, alt: "Kenangan 39" },
    { id: "12jXN_yDLbH5ueWooZ-17_rZUef5SZ_FY", width: 960, height: 624, alt: "Kenangan 40" },
    { id: "1aRpIAk0G_F76i3kyQbK5POtGR2Ipnmxl", width: 960, height: 807, alt: "Kenangan 41" },
    { id: "1BRO12nV7tBJJxNX5pgNOCNMv0m2aRFQW", width: 960, height: 534, alt: "Kenangan 42" },
    { id: "1XXljK1lAC0aj4Neo3Jy-xfX3RjgJaHJg", width: 960, height: 540, alt: "Kenangan 43" },
    { id: "1dWPKfGtkDIl5kpgASxvQPkKHT7iKH8Md", width: 960, height: 576, alt: "Kenangan 44" },
    { id: "1joG2b33fwlg0eyfT6Y06r5wHxv59yNVl", width: 960, height: 927, alt: "Kenangan 45" },
    { id: "1Y3kN49M3JKZ9sUl6aZIZUHBJQBdof5W4", width: 960, height: 1281, alt: "Kenangan 46" },
    { id: "1C-YQtFmgx1fu7Vax5tJ6ZQCDivYaqWF6", width: 960, height: 720, alt: "Kenangan 47" },
    { id: "16d3IXKnD8bNcZBn-2k5SKjxVCKKurlSN", width: 960, height: 1281, alt: "Kenangan 48" },
];

/* ----- FOTO KIDS ---------------------------------------------
   Isi pita conveyor section penutup: baris atas bergerak ke
   kiri, baris bawah ke kanan. Foto-foto ini dari folder Drive
   "Kids". */
const kidEntries = [
    { id: "1si8_LChqieZLGfKLvihD9ajMsPoLAu3M", width: 960, height: 1281, alt: "Kids 1" },
    { id: "1vMzUNVEPsVpRzzGGEim5o4gHd5DxxyX8", width: 960, height: 1281, alt: "Kids 2" },
    { id: "1O_919G5kRkUQaBVdfpgKvtGsBaCDaXHR", width: 960, height: 1281, alt: "Kids 3" },
    { id: "1bu1_T5_AvBNuPe8HjKeh8xujy80r2Jdm", width: 960, height: 1281, alt: "Kids 4" },
    { id: "1nZxmZigDLrQl3tyXId2s20b9_MRx1duv", width: 960, height: 720, alt: "Kids 5" },
    { id: "1WuDp2g5ismiobFXaYZxLODRn15RTZsko", width: 960, height: 540, alt: "Kids 6" },
    { id: "14RQARhkBIdr4kWVTm2J5RVqPbXd9_HT3", width: 960, height: 720, alt: "Kids 7" },
];

/* ----- VIDEO SECTION FILM (dua slot) ---------------------------
   Tiap slot punya JUDULNYA SENDIRI (title) — judul inilah yang
   tampil sebagai judul section saat slot itu aktif, dan berganti
   dengan animasi huruf yang lembut (bukan slide) saat pindah
   frame. Slot 1: "A Note from Us". Slot 2: "Wedding from my POV".
   Isi id (File ID Google Drive, butuh Worker streaming) atau src
   (URL video lengkap) begitu videonya siap; poster opsional. */
const filmEntries = [
    { title: "A Note from Us", id: "", src: "", poster: "", label: "Note 1" },
    { title: "Wedding from my POV", id: "", src: "", poster: "", label: "Note 2" },
];

/* ----- LATAR HERO (opsional) ----------------------------------
   Foto lembut di belakang section pertama — dari folder Drive
   "BG First". Kosongkan "" untuk memakai kertas polos. */
const heroBackground = "127EEF2gI0HWmXkV0XVAZMpNodctQUkw7";

/* ----- LATAR HALAMAN KUNCI (opsional) -------------------------
   Isi URL foto apa pun untuk latar gelap halaman passcode.
   Sekarang kosong: gradasi malam zamrud sudah cukup. */
const lockBackground = "";

/* ----- MUSIK LATAR (mulai otomatis setelah passcode benar) ---
   Sumber lagu dibaca berurutan: kalau yang pertama gagal,
   otomatis pakai yang berikutnya.
   1. localAsset — file MP3 langsung di repo ini (paling awet,
      self-hosted).
   2. remoteSrc — mirror publik file yang sama.
   Lagunya "Fallingforyou" — The 1975 versi loop mulus. Kosongkan
   keduanya ("") untuk mematikan musik sama sekali. */
const siteMusic = {
    localAsset: "assets/fallingforyou-loop.mp3",
    remoteSrc: "https://envs.sh/D3g9Vlcx.mp3",
    title: "Fallingforyou",
    artist: "The 1975",
};

/* ============================================================
   Di bawah ini jangan perlu diubah — proses data di atas. */

const photos = photoEntries
    .filter((entry) => entry && (typeof entry.id === "string" && entry.id || typeof entry.src === "string" && entry.src))
    .map((entry, index) => ({
        src: entry.id ? drivePhotoUrl(entry.id) : entry.src,
        localPath: `img/gallery/foto-${String(index + 1).padStart(3, "0")}`,
        alt: entry.alt || `Foto kenangan ${index + 1}`,
        width: Number(entry.width) || 1000,
        height: Number(entry.height) || 1000,
    }));

const kidsPhotos = kidEntries
    .filter((entry) => entry && (typeof entry.id === "string" && entry.id || typeof entry.src === "string" && entry.src))
    .map((entry, index) => ({
        src: entry.id ? drivePhotoUrl(entry.id) : entry.src,
        alt: entry.alt || `Foto kenangan ${index + 1}`,
        width: Number(entry.width) || 1000,
        height: Number(entry.height) || 1000,
    }));

const films = (Array.isArray(filmEntries) ? filmEntries : [])
    .filter((entry) => entry && typeof entry === "object")
    .map((entry) => ({
        src: (typeof entry.src === "string" && entry.src) ||
            (typeof entry.id === "string" && entry.id ? driveVideoUrl(entry.id) : ""),
        poster: entry.poster
            ? (String(entry.poster).startsWith("http") ? entry.poster : drivePhotoUrl(entry.poster))
            : "",
        title: typeof entry.title === "string" ? entry.title : "",
        label: typeof entry.label === "string" && entry.label ? entry.label : "",
    }));

window.galleryMedia = {
    photos,
    kidsPhotos,
    films,
    streamConfigured: Boolean(driveVideoProxyBaseUrl),
    heroBackground: typeof heroBackground === "string" && heroBackground
        ? `https://lh3.googleusercontent.com/d/${heroBackground}=w1920`
        : "",
    lockBackground: typeof lockBackground === "string" ? lockBackground : "",
    siteMusic: siteMusic && typeof siteMusic === "object" ? siteMusic : null,
};
})();
