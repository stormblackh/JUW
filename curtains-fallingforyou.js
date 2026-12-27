/* ============================================================
   CURTAINS-FALLINGFORYOU.JS — tirai pembuka situs.

   Alur: begitu kode sandi benar, script.js menyalakan titik-titik
   kunci lalu melepas event "site:unlocked" (musik latar mulai
   memudar masuk saat itu juga). Modul ini tidak menyentuh
   script.js sama sekali:

   1. "site:unlocked"  -> dua panel kain (navy-teal, TIGA lapis
      lipatan, sudut dalam melengkung, benang cahaya apricot di
      tepi) + bola cahaya hangat di tengah, memudar masuk DI
      BELAKANG dialog kunci. Karena dialog <dialog> berada di top
      layer, tirai tidak terlihat dulu — layar tetap gelap mulus
      tanpa kilatan. Sambil menunggu, kain bergoyak nyaris tak
      terlihat (terasa hidup, tidak lempeng).

   2. Dialog tertutup -> script.js menandai scene hero dengan
      kelas "is-active". MutationObserver di sini melihatnya dan
      membuka kedua tirai — bukan meluncur datar keluar layar,
      melainkan TERKUMPUL ke tepi seperti kain sungguhan ditarik
      tangan: lebarnya menciut sehingga lipatannya otomatis makin
      rapat, sedikit miring saat ditarik, lalu mengendur pelan
      di akhir gerak (2,35 detik, easing berat yang menghela).
      Bersamaan, bola cahaya tengah meledak lembut — cahaya
      panggung yang tumpah dari celah yang makin lebar.

   3. Hampir selesai -> seluruh overlay memudar pelan (1,15
      detik) lalu dihapus dari DOM. Sitas "naik ke panggung".

   Pengguna reduced-motion: modul ini diam total — proses buka
   situs kembali seperti semula (cukup memudar), tanpa tirai.
   ============================================================ */

(function unlockCurtains() {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
        return;
    }

    let overlay = null;
    let openTimer = 0;
    let fadeTimer = 0;

    const clearTimers = () => {
        window.clearTimeout(openTimer);
        window.clearTimeout(fadeTimer);
    };

    /* Langkah 1: tirai + cahaya tengah menutup layar (di balik
       dialog kunci). Cahaya diletakkan dulu supaya berada DI
       BELAKANG panel kain; ia hanya terlihat samar di celah —
       nanti meledak saat tirai membuka. */
    const showCurtains = () => {
        if (overlay) {
            return;
        }

        overlay = document.createElement("div");
        overlay.className = "unlock-curtains";
        overlay.setAttribute("aria-hidden", "true");

        const glow = document.createElement("span");
        glow.className = "unlock-curtain-glow";

        const panelLeft = document.createElement("span");
        panelLeft.className = "unlock-curtain-panel unlock-curtain-panel--left";
        const panelRight = document.createElement("span");
        panelRight.className = "unlock-curtain-panel unlock-curtain-panel--right";

        overlay.append(glow, panelLeft, panelRight);
        document.body.append(overlay);

        /* Dua frame supaya transisi opacity pasti jalan dari 0. */
        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                overlay?.classList.add("is-shown");
            });
        });
    };

    /* Langkah 3: kain tinggal gerip kecil di tepi + cahaya yang
       sudah melebar — semuanya memudar, overlay dibuang. */
    const fadeCurtains = () => {
        if (!overlay) {
            return;
        }
        overlay.classList.remove("is-shown");
        fadeTimer = window.setTimeout(() => {
            overlay?.remove();
            overlay = null;
        }, 1300);
    };

    /* Langkah 2: kain terkumpul ke tepi (animasi 2,35 detik di
       CSS); memudar mulai menjelang kain selesai mengendur. */
    const openCurtains = () => {
        if (!overlay) {
            return;
        }
        overlay.classList.add("is-open");
        openTimer = window.setTimeout(fadeCurtains, 2150);
    };

    document.addEventListener("site:unlocked", showCurtains, { once: true });

    const heroScene = document.querySelector(".hero-scene");
    if (heroScene) {
        const observer = new MutationObserver(() => {
            if (heroScene.classList.contains("is-active")) {
                observer.disconnect();
                openCurtains();
            }
        });
        observer.observe(heroScene, { attributes: true, attributeFilter: ["class"] });
    }

    /* Jaga-jaga: kalau somehow overlay masih ada saat halaman
       disembunyikan lama, jangan biarkan menggantung. */
    document.addEventListener("visibilitychange", () => {
        if (document.hidden && overlay && overlay.classList.contains("is-open")) {
            clearTimers();
            overlay.remove();
            overlay = null;
        }
    });
})();
