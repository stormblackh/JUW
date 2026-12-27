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
   3. Tempel File ID ke photoEntries / videoEntries / film di
      bawah, lalu isi width & height foto (buka infonya di
      Detail file, atau kasih perkiraan — dipakai untuk tata
      letak masonry supaya foto tidak ter-crop).

   FOTO MUNCUL DI 3 TEMPAT, SEMUA OTOMATIS:
   - 3 foto pertama  -> kipas polaroid di halaman pembuka
   - semua foto      -> galeri "Through the Years"
   - maks. 20 foto   -> pita foto yang bergerak di penutup
   ============================================================ */

/* Seluruh file dibungkus IIFE supaya nama-nama const di sini
   tidak bentrok dengan script.js di scope global. */
(function () {
"use strict";

const drivePhotoUrl = (fileId) =>
    `https://lh3.googleusercontent.com/d/${fileId}=w1600`;

// URL Cloudflare Worker untuk streaming video dari Google Drive.
// Kalau Worker belum di-deploy, biarkan kosong ("") — galeri video
// dan film akan menampilkan catatan pengisian, foto tetap jalan.
const driveVideoProxyBaseUrl = "";
const driveVideoUrl = (fileId) =>
    driveVideoProxyBaseUrl ? `${driveVideoProxyBaseUrl.replace(/\/+$/, "")}/video/${fileId}` : "";
const driveVideoPosterUrl = (fileId) =>
    `https://lh3.googleusercontent.com/d/${fileId}=w1000`;

/* ----- FOTO -------------------------------------------------
   Urutan penting: 3 foto pertama jadi sampul pembuka.
   Dua cara mengisi:
   - id     : File ID Google Drive (cara utama, di bawah).
   - src    : URL foto lengkap apa pun (mis. link hosting lain).
   alt dipakai untuk aksesibilitas, isi singkat saja. */
const photoEntries = [
    // { id: "FILE_ID_FOTO_1", width: 1080, height: 1350, alt: "Foto prewedding 1" },
    // { id: "FILE_ID_FOTO_2", width: 1080, height: 1080, alt: "Foto prewedding 2" },
    // { id: "FILE_ID_FOTO_3", width: 1080, height: 720, alt: "Foto keluarga" },
    // { src: "https://contoh.com/foto.jpg", width: 1200, height: 800, alt: "Foto contoh" },
];

/* ----- VIDEO PENDEK -----------------------------------------
   Sama seperti foto, tapi lewat Worker. label muncul sebagai
   keterangan kartu video di galeri. */
const videoEntries = [
    // { id: "FILE_ID_VIDEO_1", label: "Video undangan" },
];

/* ----- FILM UTAMA (section "Special Message") --------------- */
const filmEntry = {
    id: "",      // File ID video utama
    src: "",     // atau URL video lengkap (salah satu saja)
    poster: "",  // File ID / URL foto sampul film (opsional)
};

/* ----- LATAR HALAMAN KUNCI (opsional) -----------------------
   Isi URL foto apa pun (mis. foto prewedding) untuk dijadikan
   latar gelap di halaman "Enter a passcode". Kosongkan "" untuk
   memakai gradasi hijau-biru. */
const lockBackground = "";

/* ----- MUSIK LATAR (mulai otomatis setelah passcode benar) ---
   Sumber lagu dibaca berurutan: kalau yang pertama gagal,
   otomatis pakai yang berikutnya.
   1. localAsset — file MP3 langsung di repo ini (paling awet,
      self-hosted). Cara isi: buka repo di github.com, masuk
      folder assets, klik "Add file → Upload files", upload
      "fallingforyou-loop.mp3" lalu RENAME jadi "song-loop.mp3",
      commit. Sebelum file itu ada, web pakai mirror di bawah.
   2. remoteSrc — mirror publik file yang sama.
   Lagunya "Fallingforyou" — The 1975 versi loop mulus (ujung
   lagu di-crossfade-kan ke intro di studio). Kosongkan keduanya
   ("") untuk mematikan musik sama sekali. */
const siteMusic = {
    localAsset: "assets/song-loop.mp3",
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

const videos = videoEntries
    .filter((entry) => entry && typeof entry.id === "string" && entry.id)
    .map((entry, index) => ({
        src: driveVideoUrl(entry.id),
        poster: driveVideoPosterUrl(entry.id),
        label: entry.label || `Putar video kenangan ${index + 1}`,
    }));

window.galleryMedia = {
    photos,
    videos,
    film: {
        src: filmEntry.src || (filmEntry.id ? driveVideoUrl(filmEntry.id) : ""),
        poster: filmEntry.poster
            ? (filmEntry.poster.startsWith("http") ? filmEntry.poster : drivePhotoUrl(filmEntry.poster))
            : "",
    },
    streamConfigured: Boolean(driveVideoProxyBaseUrl),
    lockBackground: typeof lockBackground === "string" ? lockBackground : "",
    siteMusic: siteMusic && typeof siteMusic === "object" ? siteMusic : null,
};
})();
