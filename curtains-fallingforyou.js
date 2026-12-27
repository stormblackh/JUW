/* ============================================================
   UNLOCK-CURTAINS-FALLINGFORYOU.JS — tirai pembuka situs.

   Alur: begitu kode sandi benar, script.js menyalakan titik-titik
   kunci lalu melepas event "site:unlocked" (musik latar mulai
   memudar masuk saat itu juga). Modul ini tidak menyentuh
   script.js sama sekali:

   1. "site:unlocked"  -> dua panel kain (navy-teal, lipatan
      halus, tepi dalam berpijar apricot) memudar masuk DI BELAKANG
      dialog kunci. Karena dialog <dialog> berada di top layer,
      tirai tidak terlihat dulu — layar tetap gelap mulus tanpa
      kilatan, lalu saat dialog memudar (0,38-0,83 detik) yang
      terlihat menembus adalah kainnya.

   2. Dialog tertutup -> script.js menandai scene hero dengan
      kelas "is-active". MutationObserver di sini melihatnya dan
      membuka kedua tirai ke tepi layar (1,7 detik, sedikit skew
      supaya terasa seperti kain ditarik) — persis saat animasi
      pembuka hero mulai dan musik sedang menguat. Sitas "naik ke
      panggung".

   3. Selesai -> seluruh overlay (tinggal lompat cahaya hangat
      di tengah) memudar lalu dihapus dari DOM.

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

    /* Langkah 1: tirai menutup layar (di balik dialog kunci). */
    const showCurtains = () => {
        if (overlay) {
            return;
        }

        overlay = document.createElement("div");
        overlay.className = "unlock-curtains";
        overlay.setAttribute("aria-hidden", "true");

        const panelLeft = document.createElement("span");
        panelLeft.className = "unlock-curtain-panel unlock-curtain-panel--left";
        const panelRight = document.createElement("span");
        panelRight.className = "unlock-curtain-panel unlock-curtain-panel--right";

        overlay.append(panelLeft, panelRight);
        document.body.append(overlay);

        /* Dua frame supaya transisi opacity pasti jalan dari 0. */
        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                overlay?.classList.add("is-shown");
            });
        });
    };

    /* Langkah 3: cahaya tengah ikut memudar, overlay dibuang. */
    const fadeCurtains = () => {
        if (!overlay) {
            return;
        }
        overlay.classList.remove("is-shown");
        fadeTimer = window.setTimeout(() => {
            overlay?.remove();
            overlay = null;
        }, 950);
    };

    /* Langkah 2: tirai membuka ke tepi. */
    const openCurtains = () => {
        if (!overlay) {
            return;
        }
        overlay.classList.add("is-open");
        /* 1,7 detik = durasi transisi panel; setelah itu hanya
           lompat cahaya yang tersisa -> memudar. */
        openTimer = window.setTimeout(fadeCurtains, 1750);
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
