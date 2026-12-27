/* ============================================================
   PULSE-FALLINGFORYOU.JS — situs berdenyut mengikuti lagunya.

   Bisikan lirik sudah pensiun: teks lirik memang sulit selaras
   dengan suntingan lagu, dan yang diminta sebenarnya bukan teks,
   melainkan "sesuatu yang kreatif" yang menari bersama suara.
   Modul ini membaca suara lagu SUNGGUHAN lewat Web Audio API:
   spektrum yang sedang berbunyi dianalisis tiap frame. Jadi
   dentuman, bentuk nada, dan warna cahayanya tidak mungkin
   meleset — ia mengikuti gelombang audionya sendiri, bukan
   jadwal tebakan. (Tetap ada dua penanda WAKTU yang dipakai, dan
   keduanya TERUKUR dari berkas musik yang persis dipakai situs,
   bukan dikira-kira — lihat WARM_WINDOWS dan LOVE di bawah.)

   Yang lahir dari spektrum:
   1. DENTUMAN — puncak energi bass memicu lingkaran halus yang
      mengembang dari tombol musik, dan seluruh layar berdenyut
      samar lewat selubung cahaya (veil) di bawah layar.
   2. BENTUK NADA — lima bilah kecil (equalizer) melayang di
      atas tombol musik; tingginya lima rentang frekuensi lagu
      yang benar-benar sedang berbunyi.
   3. WARNA NADA — dua chorus lagu (terukur: 59,5-96,5 detik dan
      172,5-213,5 detik) menghangatkan selubung dari lagoon ke
      apricot; verse kembali sejuk. Cahayanya "menyanyi" hangat
      saat klimaks, sejuk saat hening.
   4. "LOVE" DI AKHIR — dari analisis spektrum berkas yang sama:
      frasa vokal terakhir lagu memuncak di 205,7 detik lalu
      padam di sekitar 212 detik. Tepat di situ layar sekali lagi
      berpendar hangat — cahaya besar yang mengembang pelan,
      seperti kata terakhir lagu dinyanyikan untuk yang
      diundang. Terjadi sekali tiap putaran lagu (lagu di-loop).

   Syarat teknis: analisis frekuensi hanya mungkin lewat Web
   Audio API; untuk sumber lintas domain (mirror envs.sh) berkas
   harus bisa di-CORS — header access-control-allow-origin: *
   sudah diverifikasi ada di mirror itu. Jika suatu hari CORS
   gagal, modul mundur dengan anggun: musik tetap bunyi normal,
   hanya efek cahayanya yang diam. Pengguna reduced-motion:
   modul tidak jalan sama sekali.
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
       sedikit SEBELUM chorus/seni kata terdengar — seperti
       musisi yang mengambil napas dulu. ---- */
    const WARM_WINDOWS = [
        [59.5, 96.5],    // chorus 1 (energi naik terukur di 61,4s)
        [172.5, 213.5],  // chorus 2 / finale (naik terukur di 174,3s)
    ];
    const WARM_EASE = 3.0;   // detik transisi masuk/keluar jendela
    const LOVE_RISE_AT = 204.4;   // mulai mengembang
    const LOVE_PEAK_AT = 205.73;  // puncak vokal terakhir (terukur)
    const LOVE_HOLD_TO = 212.4;   // ekor frasa terakhir padam
    const LOVE_FADE_BY = 216.6;  // cahaya mereda menyusul fade lagu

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
        /* Harus dipasang SEBELUM src diisi (src baru diterapkan
           saat passcode benar), supaya pengambilan berkas sudah
           menyertakan izin CORS sejak awal. */
        audio.crossOrigin = "anonymous";
    }

    /* Server & jaringan bisa mengecewakan dengan dua cara:
       (a) Error di TENGAH lagu (koneksi blip, dsb.) — segarkan
           sumber DENGAN CORS tetap terpasang: musik lanjut
           (dari awal), visual tetap hidup. Sekali saja.
       (b) Error saat MEMUAT AWAL (currentTime belum pernah
           maju) — kemungkinan besar izin CORS ditolak server:
           coba sekali TANPA CORS — musik lebih penting daripada
           efek cahaya. (Tanpa ini, audio "tercemar" justru
           keluar hening lewat graph Web Audio.) */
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

        /* Equalizer: lima bilah melayang di atas tombol musik. */
        eq = document.createElement("div");
        eq.className = "ff-eq";
        eq.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 5; i += 1) {
            const bar = document.createElement("span");
            eq.append(bar);
            bars.push(bar);
        }

        /* Lingkaran dentuman: anak dari tombol musik, jadi
           posisinya otomatis menempel di tombol itu sendiri. */
        toggle = document.querySelector(".music-toggle");
        if (toggle) {
            for (let i = 0; i < 3; i += 1) {
                const ring = document.createElement("span");
                ring.className = "ff-beat-ring";
                ring.setAttribute("aria-hidden", "true");
                toggle.append(ring);
                rings.push(ring);
            }
        }

        /* Dua selubung cahaya: sejuk (lagoon) untuk verse, hangat
           (apricot) untuk chorus — keduanya naik dari horizon
           bawah layar seperti lampu lantai panggung. */
        veilCool = document.createElement("div");
        veilCool.className = "ff-veil ff-veil--cool";
        veilWarm = document.createElement("div");
        veilWarm.className = "ff-veil ff-veil--warm";

        /* Pendar "love" di akhir: satu cahaya besar yang hangat. */
        bloom = document.createElement("div");
        bloom.className = "ff-love-bloom";
        bloom.setAttribute("aria-hidden", "true");

        document.body.append(veilCool, veilWarm, bloom, eq);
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
                { transform: "scale(0.94)", opacity: 0.55 },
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

    const writeRest = () => {
        energyS += (0 - energyS) * 0.16;
        kick *= 0.82;
        barState = barState.map(() => 0);
        if (eq) {
            eq.classList.remove("is-live");
            for (let i = 0; i < bars.length; i += 1) {
                bars[i].style.transform = "scaleY(0.16)";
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
        if (lastTime >= 0 && time < lastTime - 0.5) {
            /* lagu di-loop: jadwal hangat tidak perlu reset
               karena semuanya fungsi dari currentTime. */
        }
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
        const energy = bandAvg(40, 9000);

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

        /* --- dentuman: puncak bass melampaui rata-rata terakhir --- */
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

        /* Lagu ini dream-pop: bassnya TIDAK tajam seperti kick drum
           pop biasa — nilainya rata (~0,78-0,90, variasi hanya ~9%)
           karena getByteFrequencyData sudah memampatkan rentang
           dinamis ke skala dB. Ambang 1,38x tidak akan pernah
           terpicu. Solusi: ambang adaptif jauh lebih rendah (1,05x)
           + gap minimum 480ms yang pas dengan interval ketukan
           lagu (112 BPM = 534ms), jadi dentuman tetap "mengikuti
           lagu" tanpa menembak dua kali pada ketukan yang sama. */
        const beat =
            bass > 0.22 &&
            bass > historyMean * 1.05 &&
            now - lastBeatAt > 480;
        if (beat) {
            lastBeatAt = now;
            kick = 1;
            spawnRing();
        }
        kick *= 0.88;

        /* --- denyut & warna yang dihaluskan --- */
        energyS += (energy - energyS) * (energy > energyS ? 0.12 : 0.045);
        const warm = warmAt(time);
        warmS += (warm - warmS) * 0.035;
        const bloomO = bloomAt(time);

        const breath = energyS * 0.9 + kick * 0.45;
        veilCool.style.opacity = (clamp01(breath) * (1 - warmS) * 0.12).toFixed(3);
        veilWarm.style.opacity = (clamp01(breath) * warmS * 0.15 + bloomO * 0.10).toFixed(3);

        bloom.style.opacity = (bloomO * 0.30).toFixed(3);
        bloom.style.transform = `scale(${(0.86 + bloomO * 0.14).toFixed(3)})`;

        /* --- bilah equalizer: naik cepat, turun santai --- */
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
            const height = 0.16 + Math.pow(next, 0.85) * 0.84;
            bars[i].style.transform = `scaleY(${height.toFixed(3)})`;
        }

        /* --- kelas hangat untuk bilah & ring (dengan histeresis) --- */
        if (warmClassOn && warmS < 0.35) {
            warmClassOn = false;
        } else if (!warmClassOn && warmS > 0.55) {
            warmClassOn = true;
        }
        eq.classList.toggle("is-live", true);
        eq.classList.toggle("is-warm", warmClassOn);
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
                if (!ctx || ctx.state !== "running" || !audio.isConnected) {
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
                    /* graph gagal dibangun: pastikan musik tetap
                       terdengar lewat elemen audio biasa. */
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
