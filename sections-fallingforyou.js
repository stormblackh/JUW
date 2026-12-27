/* ============================================================
   SECTIONS-FALLINGFORYOU.JS — tiap section menari sendiri-sendiri.

   Satu lagu, lima panggung. Semuanya membaca SATU sumber denyut
   (window.ffPulse dari pulse-fallingforyou.js) supaya iramanya
   identik — inilah "selaras beneran": dentuman yang sama yang
   menggetarkan tombol musik juga yang menyalakan tiap section,
   di detik yang sama. Tapi TARIANNYA berbeda di tiap panggung,
   seperti band yang mengganti instrumen tiap babak:

   1. HERO  — "sunrise halo": cahaya lembut di belakang judul
      bernapas mengikuti volume lagu (zamrud saat verse, champagne
      saat chorus), dan tiap dentuman menyapukan kilau cahaya
      melintasi bingkai-bingkai foto seperti kaca yang dilintasi
      lampu.
   2. SURAT — "detak amplop": dentuman memunculkan lingkaran
      cahaya yang mengembang dari dalam amplop, dan segel hatinya
      berpendar mengikuti nada tengah lagu.
   3. GALERI — "pita gelombang": garis tipis di belakang judul
      yang MENGHITUNG SPEKTRUM LAGU SUNGGUHAN — bentuk nadanya
      tergambar langsung, bukan animasi pura-pura. Warna garis
      ikut menghangat saat chorus.
   4. FILM  — "berkas proyektor": kerucut cahaya hangat dari atas
      yang berkedip halus mengikuti nada atas lagu (seperti
      proyektor film tua), dan sudut-sudut bingkai menyalak tiap
      dentuman.
   5. PENUTUP — "jantung berirama": HATI BERDETIK MENGIKUTI
      DETUMEN LAGU SUNGGUHAN (bukan animasi bebas), judul
      penutup berpendar hangat mengikuti volume, dan pada frasa
      vokal terakhir ("...love") seluruh layar mekar cahaya
      (dihandle pulse module).

   Semua elemen hanya hidup saat section-nya terlihat di layar
   (IntersectionObserver) dan memudar anggun saat musik berhenti.
   Warna tetap dalam satu keluarga baru: zamrud (verse) & champagne
   (chorus) — tidak ada warna asing, tidak norak.
   Reduced-motion: modul tidak jalan sama sekali.
   ============================================================ */

(function sectionPulse() {
    "use strict";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    const bus = window.ffPulse;
    if (!bus) {
        return;
    }

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

    /* =========================================================
       Bangun elemen DOM tiap panggung (sekali saja)
       ========================================================= */
    let heroHalo = null;
    let heroHaloCool = null;
    let heroHaloWarm = null;
    let glints = [];
    let stage = null;
    let seal = null;
    let ripplesLive = 0;
    let ribbon = null;
    let ribbonLine = null;
    let beam = null;
    let corners = [];
    let heart = null;
    let closingTitle = null;

    const buildHero = () => {
        const title = document.querySelector(".hero-title");
        if (!title) {
            return;
        }
        heroHalo = document.createElement("span");
        heroHalo.className = "ff-hero-halo";
        heroHalo.setAttribute("aria-hidden", "true");
        heroHaloCool = document.createElement("span");
        heroHaloCool.className = "ff-hero-halo-cool";
        heroHaloWarm = document.createElement("span");
        heroHaloWarm.className = "ff-hero-halo-warm";
        heroHalo.append(heroHaloCool, heroHaloWarm);
        title.append(heroHalo);

        /* kilau kaca: sarung transparan menempel di tiap bingkai
           foto; di dalamnya "sheen" yang disapukan tiap dentuman */
        document.querySelectorAll(".hero-photo-frame").forEach((frame) => {
            const glint = document.createElement("span");
            glint.className = "ff-glint";
            glint.setAttribute("aria-hidden", "true");
            const sheen = document.createElement("span");
            sheen.className = "ff-glint-sheen";
            glint.append(sheen);
            frame.append(glint);
            glints.push(sheen);
        });
    };

    const buildInterlude = () => {
        stage = document.querySelector(".message-stage");
        seal = document.querySelector(".message-envelope-seal");
    };

    const buildGallery = () => {
        const title = document.querySelector("#gallery-title");
        if (!title) {
            return;
        }
        const NS = "http://www.w3.org/2000/svg";
        ribbon = document.createElementNS(NS, "svg");
        ribbon.classList.add("ff-ribbon");
        ribbon.setAttribute("aria-hidden", "true");
        ribbon.setAttribute("viewBox", "0 0 100 92");
        ribbon.setAttribute("preserveAspectRatio", "none");
        ribbonLine = document.createElementNS(NS, "polyline");
        ribbonLine.classList.add("ff-ribbon-line");
        ribbon.append(ribbonLine);
        title.prepend(ribbon);
    };

    const buildFilm = () => {
        const frame = document.querySelector(".film-frame");
        if (!frame) {
            return;
        }
        beam = document.createElement("span");
        beam.className = "ff-beam";
        beam.setAttribute("aria-hidden", "true");
        frame.append(beam);
        corners = Array.from(frame.querySelectorAll(".film-corner"));
    };

    const buildClosing = () => {
        heart = document.querySelector(".closing-heart");
        closingTitle = document.querySelector(".closing-title");
        if (heart) {
            /* JS mengambil alih detak jantung dari CSS (animation
               heart-beat dimatikan via kelas) — jantung nanti
               berdetak mengikuti dentuman lagu yang asli. */
            heart.classList.add("ff-heart-live");
        }
    };

    buildHero();
    buildInterlude();
    buildGallery();
    buildFilm();
    buildClosing();

    /* =========================================================
       Pelacak section yang sedang terlihat
       ========================================================= */
    const scenes = {
        hero: document.querySelector(".hero-scene"),
        interlude: document.querySelector(".interlude-scene"),
        gallery: document.querySelector(".gallery-scene"),
        film: document.querySelector(".film-scene"),
        closing: document.querySelector(".closing-scene"),
    };

    const visible = {
        hero: false,
        interlude: false,
        gallery: false,
        film: false,
        closing: false,
    };
    let anyVisible = false;
    let lastActiveAt = 0;

    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                const key = Object.keys(scenes).find(
                    (k) => scenes[k] === entry.target
                );
                if (!key) {
                    continue;
                }
                visible[key] = entry.isIntersecting;
            }
            anyVisible = Object.values(visible).some(Boolean);
            if (anyVisible) {
                lastActiveAt = performance.now();
                startLoop();
            }
        },
        { threshold: 0.25, rootMargin: "-8% 0px -8% 0px" }
    );

    for (const key of Object.keys(scenes)) {
        if (scenes[key]) {
            observer.observe(scenes[key]);
        }
    }

    /* =========================================================
       Aksi dentuman (dipanggil pulse module saat bass menghentak)
       ========================================================= */
    let lastGlintAt = -1e9;
    let lastRippleAt = -1e9;
    let lastCornerAt = -1e9;
    let beatBoost = 0;

    const sweepGlints = (now) => {
        if (now - lastGlintAt < 1050) {
            return;
        }
        lastGlintAt = now;
        glints.forEach((sheen, i) => {
            sheen.animate(
                [
                    { transform: "translateX(-135%) skewX(-12deg)" },
                    { transform: "translateX(135%) skewX(-12deg)" },
                ],
                {
                    duration: 760,
                    delay: i * 110,
                    easing: "cubic-bezier(0.3, 0.5, 0.3, 1)",
                    fill: "none",
                }
            );
        });
    };

    const spawnRipple = (now) => {
        if (!stage || now - lastRippleAt < 620 || ripplesLive >= 3) {
            return;
        }
        lastRippleAt = now;
        ripplesLive += 1;
        const ripple = document.createElement("span");
        ripple.className = "ff-ripple";
        ripple.setAttribute("aria-hidden", "true");
        if (bus.warm > 0.5) {
            ripple.classList.add("is-warm");
        }
        stage.append(ripple);
        const anim = ripple.animate(
            [
                {
                    transform: "translate(-50%, -50%) scale(0.30)",
                    opacity: 0.55,
                },
                {
                    transform: "translate(-50%, -50%) scale(2.05)",
                    opacity: 0,
                },
            ],
            {
                duration: 1000,
                easing: "cubic-bezier(0.18, 0.6, 0.35, 1)",
            }
        );
        anim.onfinish = () => {
            ripple.remove();
            ripplesLive = Math.max(0, ripplesLive - 1);
        };
        anim.oncancel = () => {
            ripplesLive = Math.max(0, ripplesLive - 1);
        };
    };

    const pulseCorners = (now) => {
        if (!corners.length || now - lastCornerAt < 620) {
            return;
        }
        lastCornerAt = now;
        corners.forEach((corner, i) => {
            corner.animate(
                [
                    { transform: "scale(1)" },
                    { transform: "scale(1.28)" },
                    { transform: "scale(1)" },
                ],
                {
                    duration: 430,
                    delay: i * 60,
                    easing: "ease-out",
                }
            );
        });
    };

    let lastHeartBeatAt = -1e9;

    const pulseHeart = (now) => {
        if (!heart || now - lastHeartBeatAt < 400) {
            return;
        }
        lastHeartBeatAt = now;
        heart.animate(
            [
                { transform: "scale(1)" },
                { transform: "scale(1.085)" },
                { transform: "scale(0.985)" },
                { transform: "scale(1)" },
            ],
            {
                duration: 560,
                easing: "cubic-bezier(0.32, 0, 0.35, 1)",
            }
        );
    };

    const onBeat = (time) => {
        const now = performance.now();
        beatBoost = 1;
        if (visible.hero) {
            sweepGlints(now);
        }
        if (visible.interlude) {
            spawnRipple(now);
        }
        if (visible.film) {
            pulseCorners(now);
        }
        if (visible.closing) {
            pulseHeart(now);
        }
    };

    bus.onBeat = onBeat;

    /* =========================================================
       Loop render (jalan hanya saat ada section terlihat)
       ========================================================= */
    let rafId = 0;
    let lastNow = 0;
    let elapsed = 0;
    let ribbonFrameSkip = 0;
    let lastSealGlow = -1;
    let lastTitleGlow = -1;
    let restLevel = 0; // 1 = semua visual di posisi istirahat

    /* pita galeri: warna zamrud -> champagne */
    const lerpColor = (a, b, t) =>
        "rgb(" +
        Math.round(a[0] + (b[0] - a[0]) * t) + "," +
        Math.round(a[1] + (b[1] - a[1]) * t) + "," +
        Math.round(a[2] + (b[2] - a[2]) * t) + ")";
    const LAGOON = [122, 196, 168];
    const APRICOT = [226, 196, 142];

    const RIBBON_POINTS = 56;
    const RIBBON_STATE = new Float32Array(RIBBON_POINTS);

    const drawRibbon = () => {
        if (!ribbon || !ribbonLine || !bus.bands) {
            return;
        }
        ribbonFrameSkip = (ribbonFrameSkip + 1) % 2;
        if (ribbonFrameSkip) {
            return;
        }
        const bands = bus.bands;
        const n = bands.length;
        const parts = [];
        for (let i = 0; i < RIBBON_POINTS; i += 1) {
            /* peta titik pita -> pita frekuensi (log-ish) */
            const f = Math.pow(i / (RIBBON_POINTS - 1), 1.35) * (n - 1);
            const i0 = Math.floor(f);
            const v0 = bands[i0] || 0;
            const v1 = bands[Math.min(n - 1, i0 + 1)] || 0;
            const raw = v0 + (v1 - v0) * (f - i0);
            /* naik cepat turun pelan — ekor cahaya yang menetap */
            const state = RIBBON_STATE[i];
            RIBBON_STATE[i] = raw > state
                ? state + (raw - state) * 0.55
                : state + (raw - state) * 0.12;
            const x = (i / (RIBBON_POINTS - 1)) * 100;
            /* taper di ujung: amplitudo meruncing ke garis tengah
               di kiri-kanan — garis "melarut", bukan terpotong
               mendadak di tepi margin */
            const taper = Math.pow(
                Math.sin((i / (RIBBON_POINTS - 1)) * Math.PI),
                0.45
            );
            const y = 46 - RIBBON_STATE[i] * 40 * taper; /* viewBox 0 0 100 92 */
            parts.push(x.toFixed(2) + "," + y.toFixed(2));
        }
        ribbonLine.setAttribute("points", parts.join(" "));
        ribbonLine.setAttribute(
            "stroke",
            lerpColor(LAGOON, APRICOT, clamp01(bus.warm))
        );
        const op = clamp01(
            0.24 + bus.energy * 0.55 + beatBoost * 0.18
        );
        ribbonLine.setAttribute("stroke-opacity", op.toFixed(3));
    };

    const frame = (now) => {
        rafId = 0;
        const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
        lastNow = now;
        elapsed += dt;
        beatBoost *= Math.pow(0.032, dt); // luruh cepat (paruh ~0.25s)

        const live = bus.ok();
        if (live) {
            restLevel += (0 - restLevel) * 0.12;
            lastActiveAt = now;
        } else {
            restLevel += (1 - restLevel) * (dt * 1.8);
        }

        const e = live ? clamp01(bus.energy) : 0;
        const warm = live ? clamp01(bus.warm) : 0;
        const mid = live ? clamp01(bus.mid) : 0;
        const air = live ? clamp01(bus.air) : 0;

        /* --- HERO: halo di belakang judul bernapas --- */
        if (heroHalo && visible.hero) {
            heroHaloCool.style.opacity = (
                (0.15 + e * 0.38 + beatBoost * 0.12) * (1 - warm)
            ).toFixed(3);
            heroHaloWarm.style.opacity = (
                (0.17 + e * 0.44 + beatBoost * 0.14) * warm
            ).toFixed(3);
        }

        /* --- SURAT: segel hati berpendar mengikuti nada tengah --- */
        if (seal && visible.interlude) {
            const v = mid * (0.45 + warm * 0.55);
            if (Math.abs(v - lastSealGlow) > 0.035) {
                lastSealGlow = v;
                seal.style.textShadow =
                    "0 0 " +
                    (8 + 24 * v).toFixed(1) +
                    "px rgba(216, 186, 132, " +
                    (0.22 + 0.55 * v).toFixed(3) +
                    ")";
            }
        }

        /* --- GALERI: pita gelombang spektrum --- */
        if (ribbon && visible.gallery) {
            drawRibbon();
            ribbon.style.opacity = restLevel > 0.98 ? "0" : "";
        }

        /* --- FILM: berkas proyektor berkedip mengikuti nada atas --- */
        if (beam && visible.film) {
            const flicker =
                0.86 +
                0.10 * Math.sin(elapsed * 34) +
                0.05 * Math.sin(elapsed * 61 + 1.7);
            beam.style.opacity = (
                (0.42 + air * 0.9 + beatBoost * 0.06) * flicker * (1 - restLevel)
            ).toFixed(3);
        }

        /* --- PENUTUP: cahaya judul mengikuti lagu --- */
        if (closingTitle && visible.closing) {
            const v = e * (0.35 + warm * 0.65);
            if (Math.abs(v - lastTitleGlow) > 0.03) {
                lastTitleGlow = v;
                closingTitle.style.textShadow =
                    "0 0 " +
                    (20 + 30 * v).toFixed(0) +
                    "px rgba(220, 192, 147, " +
                    (0.15 + 0.34 * v).toFixed(3) +
                    "), 0 0 " +
                    (12 + 18 * v).toFixed(0) +
                    "px rgba(122, 196, 168, " +
                    (0.10 + 0.10 * (1 - warm)).toFixed(3) +
                    ")";
            }
        }

        /* lanjut loop hanya kalau masih ada yang hidup di layar */
        const settling = now - lastActiveAt < 1600 && restLevel < 0.995;
        if (anyVisible || settling) {
            rafId = window.requestAnimationFrame(frame);
        } else {
            /* pastikan semuanya pulang ke posisi istirahat */
            if (heroHalo) {
                heroHaloCool.style.opacity = "0";
                heroHaloWarm.style.opacity = "0";
            }
            if (ribbonLine) {
                ribbonLine.setAttribute("stroke-opacity", "0");
            }
            if (beam) {
                beam.style.opacity = "0";
            }
            lastNow = 0;
        }
    };

    const startLoop = () => {
        if (!rafId) {
            rafId = window.requestAnimationFrame(frame);
        }
    };

    document.addEventListener("visibilitychange", () => {
        if (document.hidden && rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
        } else if (!document.hidden) {
            startLoop();
        }
    });
})();
