/* ============================================================
   PULSE-FALLINGFORYOU.JS — situs berdenyut mengikuti lagunya.

   Analisis audio inti tetap: spektrum lagu dibaca sungguhan tiap
   frame lewat Web Audio API (dentuman bass, bentuk nada, warna
   cahaya). Perubahan besar di versi ini:

   1. BAR NADA MASUK KE DALAM TOMBOL — dulu lima bilah melayang
      di atas tombol musik (terasa "menggantung" aneh). Sekarang
      bilahnya MENEMPATI tombol itu sendiri: begitu lagu main,
      ikon not di dalam lingkaran tombol digantikan lima bilah
      equalizer yang menari — posisinya pasti tepat, tidak
      mengambang, dan tombolnya jadi "speaker mini".
   2. BUS GLOBAL ffPulse — data musik (energy, bass, mid, air,
      kick, warm, waktu lagu) dan event DENTUMAN dibagikan lewat
      window.ffPulse supaya modul lain (tirai pembuka, denyut
      per-section di sections-fallingforyou.js) bisa menari
      SATU IRAMA dengan data yang sama — inilah "selaras
      beneran": semua elemen membaca satu sumber denyut.
   3. Lingkar dentuman + selubung cahaya (verse sejuk lagoon /
      chorus hangat apricot) + pendar "LOVE" di akhir lagu tetap.

   Penanda waktu WARM_WINDOWS & LOVE TERUKUR dari berkas musik
   yang dipakai situs (221,49 detik, dianalisis offline), bukan
   tebakan. Jika CORS gagal, modul mundur anggun: musik tetap
   bunyi, hanya efek cahayanya diam. Reduced-motion: tidak jalan.
   ============================================================ */

(function musicPulse() {
    "use strict";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    /* ---- Penanda waktu TERUKUR dari berkas fallingforyou-loop.mp3
       (durasi 221,49s; dianalisis offline: envelope RMS per band).
       Chorus = energi penuh tertahan; "love" = puncak frasa vokal
       terakhir (205,73s) + ekor frasanya padam ~212s. Jendela
       diberi ujung-masuk ~2,5s agar perubahan warna menyapa
       sedikit SEBELUM chorus/seni kata terdengar. ---- */
    const WARM_WINDOWS = [
        [59.5, 96.5],    // chorus 1 (energi naik terukur di 61,4s)
        [172.5, 213.5],  // chorus 2 / finale (naik terukur di 174,3s)
    ];
    const WARM_EASE = 3.0;   // detik transisi masuk/keluar jendela
    const LOVE_RISE_AT = 204.4;   // mulai mengembang
    const LOVE_PEAK_AT = 205.73;  // puncak vokal terakhir (terukur)
    const LOVE_HOLD_TO = 212.4;   // ekor frasa terakhir padam
    const LOVE_FADE_BY = 216.6;   // cahaya mereda menyusul fade lagu

    /* ---- koneksi audio ---- */
    let audio = document.querySelector("body > audio");
    if (!audio) {
        document.addEventListener("DOMContentLoaded", () => {
            audio = document.querySelector("body > audio");
            if (audio) {
                audio.crossOrigin = "anonymous";
            }
        });
    } else {
        audio.crossOrigin = "anonymous";
    }

    /* Server & jaringan bisa mengecewakan dengan dua cara:
       (a) Error di TENGAH lagu — segarkan sumber DENGAN CORS
           tetap terpasang (sekali saja).
       (b) Error saat MEMUAT AWAL — kemungkinan izin CORS ditolak:
           coba sekali TANPA CORS — musik lebih penting daripada
           efek cahaya. */
    let midRescueDone = false;
    let corsFallbackDone = false;
    const onAudioError = () => {
        if (!audio || !audio.crossOrigin) {
            return;
        }
        if (audio.currentTime > 1) {
            if (midRescueDone) {
                return;
            }
            midRescueDone = true;
            window.setTimeout(() => {
                try {
                    audio.load();
                    audio.play().catch(() => {});
                } catch {
                    /* diam — script.js punya cadangan sendiri */
                }
            }, 0);
            return;
        }
        if (corsFallbackDone) {
            return;
        }
        try {
            const cur = audio.currentSrc || "";
            const last = (window.galleryMedia?.siteMusic?.remoteSrc || "").trim();
            if (!cur.startsWith("http") || !last || !cur.startsWith(last)) {
                return;
            }
            corsFallbackDone = true;
            audio.crossOrigin = null;
            audio.load();
            audio.play().catch(() => {});
        } catch {
            /* diam — musik diurus script.js */
        }
    };
    if (audio) {
        audio.addEventListener("error", onAudioError);
    } else {
        document.addEventListener("DOMContentLoaded", () => {
            audio?.addEventListener("error", onAudioError);
        }, { once: true });
    }

    /* ---- BUS GLOBAL: satu sumber denyut untuk seluruh situs ----
       Modul lain HANYA membaca dari sini, tidak menyentuh Web
       Audio. Fields diperbarui tiap frame; onBeat = daftar
       callback yang dipanggil setiap dentuman terdeteksi. */
    /* 40 pita frekuensi (log-spaced 45 Hz - 8 kHz) untuk pita
       gelombang galeri & keperluan modul lain. */
    const RIBBON_BANDS = 40;
    const RIBBON_BAND_HZ = [];
    (function buildRibbonBands() {
        const fMin = 45;
        const fMax = 8000;
        for (let i = 0; i < RIBBON_BANDS; i += 1) {
            const lo = fMin * Math.pow(fMax / fMin, i / RIBBON_BANDS);
            const hi = fMin * Math.pow(fMax / fMin, (i + 1) / RIBBON_BANDS);
            RIBBON_BAND_HZ.push([lo, hi]);
        }
    })();
    const ribbonBands = new Float32Array(RIBBON_BANDS);

    const beatListeners = new Set();
    window.ffPulse = {
        ok: () => false,          // true jika data hidup (lagu main)
        energy: 0,                // volume umum 0..1 (dihaluskan)
        bass: 0,                  // energi rendah 0..1
        mid: 0,                   // energi tengah 0..1
        air: 0,                   // energi atas / "hissing cymbal" 0..1
        kick: 0,                  // dentuman sesaat (meluruhan cepat)
        warm: 0,                  // posisi warna lagoon -> apricot 0..1
        time: 0,                  // posisi lagu (detik)
        bands: ribbonBands,       // spektrum 40 pita (naik cepat turun pelan)
        onBeat: null,             // (fn|null) callback dentuman
    };
    const fireBeat = (time) => {
        if (typeof window.ffPulse.onBeat === "function") {
            try {
                window.ffPulse.onBeat(time);
            } catch {
                /* jangan biarkan listener nakal mematikan denyut */
            }
        }
        for (const fn of beatListeners) {
            try {
                fn(time);
            } catch {
                /* abaikan */
            }
        }
    };

    /* ---- elemen visual (dibangun saat situs terbuka) ---- */
    let ctx = null;
    let analyser = null;
    let freq = null;
    let graphReady = false;
    let visualsBuilt = false;

    let toggle = null;
    let eq = null;
    let bars = [];
    let rings = [];
    let ringCursor = 0;
    let veilCool = null;
    let veilWarm = null;
    let bloom = null;

    const buildVisuals = () => {
        if (visualsBuilt) {
            return;
        }
        visualsBuilt = true;

        toggle = document.querySelector(".music-toggle");

        /* Equalizer MENEMPATI tombol musik: bilah-bilah kecil
           menggantikan ikon not begitu lagu bermain (dikendali-
           kan CSS: .music-toggle.is-playing). Tidak ada lagi
           elemen melayang di sekitar tombol. */
        if (toggle) {
            eq = document.createElement("span");
            eq.className = "ff-eq";
            eq.setAttribute("aria-hidden", "true");
            for (let i = 0; i < 5; i += 1) {
                const bar = document.createElement("span");
                eq.append(bar);
                bars.push(bar);
            }
            toggle.append(eq);

            /* Lingkaran dentuman: anak dari tombol, mengembang
               tiap bass menghentak. */
            for (let i = 0; i < 3; i += 1) {
                const ring = document.createElement("span");
                ring.className = "ff-beat-ring";
                ring.setAttribute("aria-hidden", "true");
                toggle.append(ring);
                rings.push(ring);
            }
        }

        /* Dua selubung cahaya: sejuk (lagoon) untuk verse, hangat
           (apricot) untuk chorus — naik dari horizon bawah layar
           seperti lampu lantai panggung. */
        veilCool = document.createElement("div");
        veilCool.className = "ff-veil ff-veil--cool";
        veilWarm = document.createElement("div");
        veilWarm.className = "ff-veil ff-veil--warm";

        /* Pendar "love" di akhir: satu cahaya besar yang hangat. */
        bloom = document.createElement("div");
        bloom.className = "ff-love-bloom";
        bloom.setAttribute("aria-hidden", "true");

        document.body.append(veilCool, veilWarm, bloom);
    };

    /* ---- util ---- */
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

    /* Nada hangat 0..1 pada suatu detik lagu. */
    const warmAt = (time) => {
        let value = 0;
        for (let i = 0; i < WARM_WINDOWS.length; i += 1) {
            const start = WARM_WINDOWS[i][0];
            const end = WARM_WINDOWS[i][1];
            const rise = smooth((time - (start - WARM_EASE)) / WARM_EASE);
            const fall = 1 - smooth((time - end) / WARM_EASE);
            value = Math.max(value, rise * fall);
        }
        return value;
    };

    /* Kurva pendar "love": naik ke puncak kata terakhir, menunggu
       ekor frasanya selesai, lalu ikut meredanya lagu. */
    const bloomAt = (time) =>
        smooth((time - LOVE_RISE_AT) / (LOVE_PEAK_AT - LOVE_RISE_AT)) *
        (1 - smooth((time - LOVE_HOLD_TO) / (LOVE_FADE_BY - LOVE_HOLD_TO)));

    /* ---- keadaan halus ---- */
    let energyS = 0;      // volume umum (sangat dihaluskan)
    let bassS = 0;
    let midS = 0;
    let airS = 0;
    let warmS = 0;        // posisi warna lagoon -> apricot
    let kick = 0;         // dentuman sesaat (meluruhan cepat)
    let lastBeatAt = -1e9;
    let bassHistory = new Float32Array(43);
    let bassCursor = 0;
    let bassFilled = false;
    let barState = [0, 0, 0, 0, 0];
    let warmClassOn = false;
    let zeroFrames = 0;
    let dead = false;     // CORS tercemar / graph tanpa data -> pensiun
    let lastTime = -1;
    let rafId = 0;
    let pollId = 0;

    const spawnRing = () => {
        if (!rings.length || document.hidden) {
            return;
        }
        const ring = rings[ringCursor];
        ringCursor = (ringCursor + 1) % rings.length;
        if (ring.getAnimations().length > 1) {
            return; // jangan menumpuk berlebihan pada satu ring
        }
        ring.animate(
            [
                { transform: "scale(1)", opacity: 0.55 },
                { transform: "scale(1.72)", opacity: 0 },
            ],
            {
                duration: 900,
                easing: "cubic-bezier(0.2, 0.55, 0.35, 1)",
            }
        );
    };

    const isPlaying = () =>
        !!audio && !audio.paused && audio.volume > 0.02 && audio.readyState > 1 && !document.hidden;

    /* perbarui bus global — dipanggil tiap frame (naik) dan saat
       istirahat (turun ke nol). */
    const publish = (live) => {
        const bus = window.ffPulse;
        bus.ok = live ? isPlaying : () => false;
        bus.energy = energyS;
        bus.bass = bassS;
        bus.mid = midS;
        bus.air = airS;
        bus.kick = kick;
        bus.warm = warmS;
        bus.time = lastTime < 0 ? 0 : lastTime;
    };

    const writeRest = () => {
        energyS += (0 - energyS) * 0.16;
        bassS += (0 - bassS) * 0.2;
        midS += (0 - midS) * 0.2;
        airS += (0 - airS) * 0.2;
        kick *= 0.82;
        for (let i = 0; i < ribbonBands.length; i += 1) {
            ribbonBands[i] *= 0.9; /* pita gelombang turun perlahan ke garis tengah */
        }
        barState = barState.map(() => 0);
        publish(false);
        if (eq) {
            for (let i = 0; i < bars.length; i += 1) {
                bars[i].style.transform = "scaleY(0.14)";
            }
        }
        if (veilCool) {
            veilCool.style.opacity = "0";
        }
        if (veilWarm) {
            veilWarm.style.opacity = "0";
        }
        if (bloom) {
            bloom.style.opacity = "0";
        }
    };

    const frame = (now) => {
        rafId = 0;

        if (dead || !graphReady) {
            writeRest();
            return;
        }

        if (!isPlaying()) {
            writeRest();
            schedulePoll();
            return;
        }

        const time = audio.currentTime;
        lastTime = time;

        analyser.getByteFrequencyData(freq);
        const binHz = ctx.sampleRate / analyser.fftSize;

        const bandAvg = (loHz, hiHz) => {
            const from = Math.max(1, Math.round(loHz / binHz));
            const to = Math.min(freq.length - 1, Math.round(hiHz / binHz));
            let sum = 0;
            for (let i = from; i <= to; i += 1) {
                sum += freq[i];
            }
            return sum / (to - from + 1) / 255;
        };

        const bass = bandAvg(30, 140);
        const mid = bandAvg(330, 1650);
        const air = bandAvg(3600, 9000);
        const energy = bandAvg(40, 9000);

        /* pita spektrum 40-band untuk modul lain (pita gelombang
           galeri): naik cepat, turun santai */
        for (let i = 0; i < RIBBON_BANDS; i += 1) {
            const raw = bandAvg(RIBBON_BAND_HZ[i][0], RIBBON_BAND_HZ[i][1]);
            const st = ribbonBands[i];
            ribbonBands[i] = raw > st
                ? st + (raw - st) * 0.5
                : st + (raw - st) * 0.14;
        }

        if (energy < 0.004) {
            zeroFrames += 1;
            if (zeroFrames > 360) {
                /* Spektrum kosong lama padahal lagu berjalan:
                   hampir pasti sumbernya tercemar CORS. Pensiun
                   dengan sopan; musik tetap bunyi. */
                dead = true;
                writeRest();
                return;
            }
        } else {
            zeroFrames = 0;
        }

        /* --- dentuman: puncak bass melampaui rata-rata terakhir ---
           Lagu ini dream-pop: bassnya TIDAK tajam (nilai dB
           terkompresi, variasi kecil). Ambang adaptif rendah
           (1,05x) + jeda minimum 480 ms yang pas dengan interval
           ketukan lagu (112 BPM = 534 ms). */
        const historyMean = (() => {
            let sum = 0;
            const n = bassFilled ? bassHistory.length : Math.max(1, bassCursor);
            for (let i = 0; i < n; i += 1) {
                sum += bassHistory[i];
            }
            return sum / n;
        })();
        bassHistory[bassCursor] = bass;
        bassCursor = (bassCursor + 1) % bassHistory.length;
        if (bassCursor === 0) {
            bassFilled = true;
        }

        const beat =
            bass > 0.22 &&
            bass > historyMean * 1.05 &&
            now - lastBeatAt > 480;
        if (beat) {
            lastBeatAt = now;
            kick = 1;
            spawnRing();
            fireBeat(time);
        }
        kick *= 0.88;

        /* --- nilai yang dihaluskan --- */
        energyS += (energy - energyS) * (energy > energyS ? 0.12 : 0.045);
        bassS += (bass - bassS) * (bass > bassS ? 0.35 : 0.12);
        midS += (mid - midS) * (mid > midS ? 0.3 : 0.1);
        airS += (air - airS) * (air > airS ? 0.3 : 0.1);
        const warm = warmAt(time);
        warmS += (warm - warmS) * 0.035;
        const bloomO = bloomAt(time);

        publish(true);

        /* --- selubung cahaya layar (intensitas dinaikkan) --- */
        const breath = energyS * 0.9 + kick * 0.45;
        veilCool.style.opacity = (clamp01(breath) * (1 - warmS) * 0.18).toFixed(3);
        veilWarm.style.opacity = (clamp01(breath) * warmS * 0.22 + bloomO * 0.12).toFixed(3);

        /* --- pendar "love" --- */
        bloom.style.opacity = (bloomO * 0.36).toFixed(3);
        bloom.style.transform = "scale(" + (0.86 + bloomO * 0.14).toFixed(3) + ")";

        /* --- bilah equalizer di dalam tombol musik:
               naik cepat, turun santai --- */
        const BANDS = [
            [55, 150],
            [150, 330],
            [330, 720],
            [720, 1650],
            [1650, 3600],
        ];
        for (let i = 0; i < bars.length; i += 1) {
            const raw = bandAvg(BANDS[i][0], BANDS[i][1]);
            const state = barState[i];
            const speed = raw > state ? 0.5 : 0.14;
            const next = state + (raw - state) * speed;
            barState[i] = next;
            const height = 0.14 + Math.pow(next, 0.85) * 0.86;
            bars[i].style.transform = "scaleY(" + height.toFixed(3) + ")";
        }

        /* --- kelas hangat untuk bilah & ring (dengan histeresis) --- */
        if (warmClassOn && warmS < 0.35) {
            warmClassOn = false;
        } else if (!warmClassOn && warmS > 0.55) {
            warmClassOn = true;
        }
        if (eq) {
            eq.classList.toggle("is-warm", warmClassOn);
        }
        if (toggle) {
            toggle.classList.toggle("ff-warm", warmClassOn);
        }

        rafId = window.requestAnimationFrame(frame);
    };

    const schedulePoll = () => {
        if (pollId) {
            return;
        }
        pollId = window.setInterval(() => {
            if (dead) {
                window.clearInterval(pollId);
                pollId = 0;
                return;
            }
            if (isPlaying() && !rafId) {
                window.clearInterval(pollId);
                pollId = 0;
                rafId = window.requestAnimationFrame(frame);
            }
        }, 700);
    };

    /* ---- nyalakan graph saat situs terbuka (dalam gestur klik
       passcode — AudioContext boleh langsung berlari) ---- */
    document.addEventListener("site:unlocked", () => {
        buildVisuals();

        if (!audio || graphReady || dead) {
            return;
        }
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) {
                return;
            }
            ctx = new AC();
            const ready = ctx.state === "running" ? Promise.resolve() : ctx.resume();
            ready.then(() => {
                if (!ctx || ctx.state !== "running" || !audio || !audio.isConnected) {
                    return;
                }
                try {
                    const source = ctx.createMediaElementSource(audio);
                    analyser = ctx.createAnalyser();
                    analyser.fftSize = 2048;
                    analyser.smoothingTimeConstant = 0.55;
                    source.connect(analyser);
                    analyser.connect(ctx.destination);
                    freq = new Uint8Array(analyser.frequencyBinCount);
                    graphReady = true;
                    if (!rafId) {
                        rafId = window.requestAnimationFrame(frame);
                    }
                } catch {
                    try {
                        ctx.close();
                    } catch {
                        /* abaikan */
                    }
                    ctx = null;
                }
            }).catch(() => {
                ctx = null;
            });
        } catch {
            ctx = null;
        }
    });
})();
