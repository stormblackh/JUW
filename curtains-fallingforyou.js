/* ============================================================
   CURTAINS-FALLINGFORYOU.JS — overture pembuka situs (VIDEO).

   Tirai beludru DIGAMBAR OFFLINE menjadi film sinematik
   "Malam Zamrud" (assets/curtain-overture.mp4): dua panel beludru
   navy berlipat ditarik ke tepi dengan cahaya champagne yang
   tumbuh dari tengah, pelmet swag bertali emas, debu cahaya,
   grain film — lalu situs terbuka dari cahayanya.

   Mengapa video? Versi canvas terdahulu menggambar kain secara
   real-time (murahan demi 60fps) dan terbaca datar. Sebagai video,
   tiap frame dirender offline dengan pencahayaan berlapis —
   kompresi lipatan material, kilau nap beludru, occlusion pelmet,
   bloom, grain — sesuatu yang mustahil dihitung per-frame di
   browser. Hasilnya: pembuka yang terasa difilmkan, bukan
   digambar.

   Alur:
   1. Video diprabungakan (preload) sejak halaman kunci tampil —
      begitu passcode benar, filmnya sudah siap di cache.
   2. "site:unlocked" -> overlay muncul menutupi layar, video
      diputar (muted + playsinline, tanpa suara: lagu latar yang
      sudah berjalan menjadi satu-satunya suara).
   3. Video selesai -> overlay memudar panjang & lembut (1,4 dtk)
      -> situs terbuka dari cahaya panggungnya.
   4. Jika video gagal dimuat / autoplay ditolak / jaringan
      lambat (>8 dtk belum jalan) — overlay mundur dengan sopan;
      situs tetap terbuka normal seperti tidak ada overture.
   5. Reduced-motion: modul tidak jalan sama sekali.
   ============================================================ */

(function curtainOverture() {
    "use strict";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    /* Dua varian film, dipilih sesuai orientasi layar:
       - LANDSCAPE: file asli "Malam Zamrud" yang di-upscale ke
         1920x1080 (tanpa blok pixel di layar lebar).
       - PORTRAIT: render ulang film yang sama secara vertikal
         (1080x1920) supaya di ponsel tirainya TIDAK ter-crop —
         dulu video 16:9 di layar tegak memotong tirai ke
         tengah, animasinya nyaris tak terlihat.
       Tiap varian dibaca berurutan: file di repo dulu (paling
       awet, self-hosted), lalu mirror publik, lalu fallback lama.
       Upload sendiri: buka folder assets/ di github.com, "Add
       file" -> "Upload files", rename tepat seperti di bawah. */
    const LANDSCAPE_VIDEO_SOURCES = [
        "assets/curtain-overture.mp4",
        "https://envs.sh/GfdQwMqc.mp4",
        "https://envs.sh/nv8I4IB8.mp4",
    ];
    const PORTRAIT_VIDEO_SOURCES = [
        "assets/curtain-overture-portrait.mp4",
        "https://envs.sh/iUKEoKLQ.mp4",
        "https://envs.sh/GfdQwMqc.mp4",
    ];
    const isPortrait = window.matchMedia("(orientation: portrait)").matches;
    const VIDEO_SOURCES = isPortrait ? PORTRAIT_VIDEO_SOURCES : LANDSCAPE_VIDEO_SOURCES;

    let overlay = null;
    let video = null;
    let dismissed = false;
    let srcIndex = 0;
    let slowNetworkTimer = 0;
    let removeTimer = 0;

    const removeOverlay = () => {
        if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
        }
        overlay = null;
        video = null;
    };

    /* Sumber dibaca berurutan seperti musik latar: kalau yang
       pertama gagal (file repo belum diunggah / error jaringan),
       otomatis coba mirror. Habis semua -> mundur anggun. */
    const applySource = () => {
        if (!video) {
            return;
        }
        if (srcIndex >= VIDEO_SOURCES.length) {
            dismiss();
            return;
        }
        video.src = VIDEO_SOURCES[srcIndex];
        video.load();
    };

    /* Mundur anggun: overlay memudar lalu dilepas dari DOM. */
    const dismiss = () => {
        if (dismissed) {
            return;
        }
        dismissed = true;
        window.clearTimeout(slowNetworkTimer);
        if (!overlay) {
            return;
        }
        overlay.classList.add("is-open");
        window.clearTimeout(removeTimer);
        removeTimer = window.setTimeout(removeOverlay, 1700);
    };

    /* Bangun overlay + pramuat video sekali saja. <video preload>
       dipasang di DOM sejak awal supaya browser mulai menarik
       berkasnya selagi pengguna masih membaca halaman sandi. */
    const build = () => {
        overlay = document.createElement("div");
        overlay.className = "unlock-curtains";
        overlay.setAttribute("aria-hidden", "true");

        video = document.createElement("video");
        video.className = "curtain-film";
        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.setAttribute("disablepictureinpicture", "");
        video.setAttribute("disableremoteplayback", "");
        video.preload = "auto";
        /* Musik latar tetap jalan sendiri — film ini bisu.
           "error" = sumber ini gagal -> coba sumber berikutnya. */
        video.addEventListener("ended", dismiss);
        video.addEventListener("error", () => {
            srcIndex += 1;
            if (srcIndex >= VIDEO_SOURCES.length) {
                dismiss();
                return;
            }
            applySource();
            /* beri sumber baru jatah waktu yang adil */
            window.clearTimeout(slowNetworkTimer);
            slowNetworkTimer = window.setTimeout(() => {
                if (!dismissed && video && video.readyState < 3) {
                    dismiss();
                }
            }, 8000);
        });

        overlay.append(video);
        document.body.append(overlay);
        applySource();
    };

    document.addEventListener("site:unlocked", () => {
        if (!overlay || !video || dismissed) {
            return;
        }
        overlay.classList.add("is-shown");

        const giveUp = () => window.setTimeout(dismiss, 350);

        try {
            const played = video.play();
            if (played && typeof played.catch === "function") {
                played.catch(giveUp);
            }
        } catch {
            giveUp();
        }

        /* "playing" = frame pertama benar-benar diputar; kalau 5
           detik belum sampai situ (jaringan lambat), lewati film —
           pengguna tidak boleh menunggu untuk masuk situs. */
        video.addEventListener(
            "playing",
            () => window.clearTimeout(slowNetworkTimer),
            { once: true }
        );
        slowNetworkTimer = window.setTimeout(() => {
            if (!dismissed && video && video.readyState < 3) {
                dismiss();
            }
        }, 8000);
    });

    build();
})();
