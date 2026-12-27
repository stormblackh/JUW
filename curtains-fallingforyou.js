/* ============================================================
   CURTAINS-FALLINGFORYOU.JS — tirai beludru pembuka situs.

   Kainnya DIGAMBAR sungguhan di <canvas>. Prinsip yang membuat
   kain terlihat MAHAL (bukan gradasi bergaris):

   1. PLEAT DENGAN LEBAR BERBEDA-BEDA: fase lipatan dipetakan
      lewat pow(t, warp) + goyangan organik — bukan sin seragam
      yang mencetak strip. Lipatan MERAPAT ke tepi dalam saat
      kain ditarik (kain terkumpul seperti dikepal tangan).
   2. RIDGE-TROUGH: punggung lipatan dapat sheen spekular
      sempit (kilau satin); lembahnya diberi self-shadow tajam.
      Kontras inilah yang membedakan "beludru" dari "garis".
   3. KAIN MUNCUL SUDAH TERLIPAT dari balik pelmet (bagian atas
      rata disembunyikan pelmet + bayangannya) — kain tergantung
      dari rel, bukan strip yang tumbuh dari atas layar.
   4. CAHAYA PANGGUNG TERFOKUS & DATANG CEPAT: begitu celah
      membuka sedikit, berkas cahaya sudah menerjang (kurva
      pangkat menaikkan terang dini); garis cahaya bergelombang
      menempel di tepi dalam kain sejak tirai masih menutup.
      Intensitas ikut energi lagu (bus ffPulse) bila sudah siap.
   5. KEDALAMAN: vignette sidding yang menggelam saat kain
      terkumpul; sisa kain di tepi TETAP TERLIHAT sebagai ikat
      pleat rapat (± 7% lebar) lalu menyatu ke bayangan.
   6. PELMET: swag scallop dengan shading stroke MELLENGKUNG
      yang diblur lembut + bayangan jatuh ke kain — valance
      theater sungguhan yang menempel di rel.

   Koreografi buka 3,6 detik: menegang sekejap -> tarikan mewah
   -> glide melambat -> mengendur & mengayun tenang -> memudar.
   Reduced-motion: modul diam total.
   ============================================================ */

(function unlockCurtains() {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
        return;
    }

    /* ---------- konstanta koreografi ---------- */
    const OPEN_MS = 3800;
    const HOLD_MS = 700;            // kain menggantung setelah selesai
    const HOLD_BEFORE_MS = 1100;    // tarikan napas: kain menutup
                                     // sejenak dengan retakan cahaya
                                     // bernapas, SEBELUM ditarik
    const MIN_SHARE = 0.068;

    let overlay = null;
    let ctx = null;
    let rafId = 0;
    let openTimer = 0;
    let state = "off";         // off | shown | opening | done
    let startedAt = 0;
    let lastNow = 0;
    let elapsed = 0;

    let W = 0;
    let H = 0;
    let dpr = 1;

    let pull = 0;
    let pullVel = 0;
    let drift = 0;

    /* ---------- palet beludru ----------
       Lebih TERANG dari versi lama: beludru di bawah lampu
       panggung memantulkan cahaya — fasetnya harus jelas
       lebih cerah dari lembah gelapnya, kalau tidak seluruh
       kain terbaca sebagai wallpaper gelap. */
    const PALETTE = [];
    (function buildPalette() {
        const base = [58, 88, 106];
        for (let i = 0; i < 64; i += 1) {
            const s = 0.30 + (i / 63) * 1.02;
            PALETTE.push(
                "rgb(" +
                Math.min(255, Math.round(base[0] * s)) + "," +
                Math.min(255, Math.round(base[1] * s)) + "," +
                Math.min(255, Math.round(base[2] * s)) + ")"
            );
        }
    })();
    const shadeIdx = (s) => {
        const v = (s - 0.30) / 1.02;
        return v <= 0 ? 0 : v >= 1 ? 63 : Math.round(v * 63);
    };

    /* ---------- sprite debu-serat ---------- */
    function makeSparkSprite() {
        const c = document.createElement("canvas");
        c.width = 24;
        c.height = 24;
        const g = c.getContext("2d");
        const grad = g.createRadialGradient(12, 12, 0, 12, 12, 12);
        grad.addColorStop(0, "rgba(246, 220, 186, 1)");
        grad.addColorStop(0.5, "rgba(240, 196, 150, 0.5)");
        grad.addColorStop(1, "rgba(240, 196, 150, 0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 24, 24);
        return c;
    }

    let sparkSprite = null;
    let noisePattern = null;
    let sparks = [];
    /* tekstur serat: tile noise kecil yang di-overlay ke kain —
       grain beludru halus, kain punya mikrotekstur */
    function makeNoisePattern() {
        const c = document.createElement("canvas");
        c.width = 72;
        c.height = 72;
        const g = c.getContext("2d");
        const img = g.createImageData(72, 72);
        for (let i = 0; i < img.data.length; i += 4) {
            const v = 118 + Math.random() * 20;
            img.data[i] = v;
            img.data[i + 1] = v;
            img.data[i + 2] = v;
            img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        return ctx ? ctx.createPattern(c, "repeat") : null;
    }

    const spawnSparks = () => {
        sparks = [];
        for (let i = 0; i < 16; i += 1) {
            sparks.push({
                ox: (Math.random() - 0.5) * 1.4,
                oy: Math.random(),
                rise: 6 + Math.random() * 16,
                sway: 8 + Math.random() * 18,
                phase: Math.random() * Math.PI * 2,
                tw: 0.8 + Math.random() * 2.2,
                size: 4 + Math.random() * 7,
            });
        }
    };

    const musicEnergy = () => {
        const bus = window.ffPulse;
        if (bus && bus.ok && bus.ok()) {
            return bus.energy || 0;
        }
        return 0.18 + 0.08 * Math.sin(elapsed * 1.7);
    };

    /* ---------- koreografi tarikan ---------- */
    const smootherstep = (u) => {
        const v = u <= 0 ? 0 : u >= 1 ? 1 : u;
        return v * v * v * (v * (v * 6 - 15) + 10);
    };

    /* Tarikan didesain LUXURIOUS: fase utama memakan 80% garis
       waktu (perjalanan terlihat terus, tidak sekali cuat lalu
       parkir) — di tengah waktu, celah memang benar separuh. */
    const pullAt = (t) => {
        if (t <= 0) {
            return 0;
        }
        if (t < 0.06) {
            return -0.022 * smootherstep(t / 0.06);
        }
        if (t < 0.86) {
            const u = (t - 0.06) / 0.80;
            return -0.022 + 0.925 * smootherstep(u);
        }
        if (t < 0.97) {
            const u = (t - 0.86) / 0.11;
            return 0.903 + 0.056 * smootherstep(u);
        }
        const u = (t - 0.97) / 0.03;
        return 0.959 - 0.017 * Math.sin(u * Math.PI) * (1 - u * 0.4);
    };

    const resize = () => {
        if (!overlay) {
            return;
        }
        W = window.innerWidth;
        H = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        overlay.width = Math.round(W * dpr);
        overlay.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    /* cahaya celah — kurva pangkat supaya terang DATANG CEPAT */
    const gapLightOf = () => {
        const raw = (pull - 0.025) / 0.62;
        const g = Math.min(1, Math.max(0, raw));
        return Math.pow(g, 0.5);
    };

    /* ---------- satu panel beludru ---------- */
    const drawPanel = (dir, lagPx) => {
        const pwHalf = W * 0.5 * Math.max(1 - pull, MIN_SHARE);
        const gapLight = gapLightOf();
        const strip = Math.max(1.6, pwHalf / 380);
        /* Pleat beludru teater itu BESAR & chunky: 8 lipatan saat
           menutup, makin rapat saat terkumpul. Dibatasi lebar
           kain supaya ikat akhir tak tergerus jadi bubu pixel. */
        const foldCount = Math.min(
            8 + pull * 11 + Math.sin(elapsed * 0.4) * 0.4,
            pwHalf / (strip * 3)
        );
        const warp = 1 + pull * 0.55;
        const seed = dir < 0 ? 0 : 2.7;

        ctx.save();
        const c = (dir < 0 ? 1 : -1) * (lagPx / H);
        ctx.transform(1, 0, c, 1, 0, 0);

        const slack = Math.abs(lagPx) + 6;
        let xStart;
        let xEnd;
        if (dir < 0) {
            xStart = -slack;
            xEnd = pwHalf;
        } else {
            xStart = W - pwHalf;
            xEnd = W + slack;
        }
        const span = xEnd - xStart;
        const edgeX = dir < 0 ? pwHalf : xStart;

        /* bagian atas kain: rata & disembunyikan pelmet — kain
           MUNCUL SUDAH TERLIPAT dari balik valance */
        const topY = Math.max(40, pelmetHeight() * 0.92);
        ctx.fillStyle = PALETTE[shadeIdx(0.60)];
        ctx.fillRect(xStart, 0, span, topY + 2);

        for (let x = xStart; x < xEnd; x += strip) {
            const t = dir < 0
                ? Math.min(1, Math.max(0, x / pwHalf))
                : Math.min(1, Math.max(0, (x - (W - pwHalf)) / pwHalf));
            /* FASE LIPATAN: warp merapatkan pleat ke tepi dalam;
               wobble dua-frekuensi LAMBAT menggeser batas pleat
               (lebar tiap pleat jadi beda-beda — kain organik). */
            const tw = Math.pow(t, warp)
                + 0.45 * Math.sin(1.7 * t + seed)
                + 0.28 * Math.sin(3.3 * t + 1.9 + seed * 0.7);
            const phase = tw * foldCount * Math.PI * 2 + drift + seed * 3.1;

            /* KNIFE-PLEAT: faset datar lebar + garis tekukan
               GELAP & JEMBAR (10% lebar pleat) — chunky, terbaca
               jelas dari jauh, persis beludru panggung. */
            const frac = ((phase / (Math.PI * 2)) % 1 + 1) % 1;
            const d = Math.min(frac, 1 - frac);   // 0 di garis tekukan
            const facet = Math.pow(Math.min(1, d * 1.9), 0.5);
            /* crease dalam-hampir-hitam: kontras maksimum */
            const crease = d < 0.10 ? 0.16 + (d / 0.10) * 0.50 : 1;
            const sD = Math.abs(d - 0.24);
            const sheen = Math.pow(Math.max(0, 1 - sD * 3.6), 2) * (0.34 + gapLight * 0.18);
            const micro = 0.5 + 0.5 * Math.sin(phase * 3.1 + 1.2) * 0.5;
            /* variasi antar-pleat: faset tidak sama terang — ada
               pleat yang menangkap lebih banyak cahaya */
            const pleatVar = 1 + 0.07 * Math.sin(phase * 0.16 + seed * 0.7);

            let shade = (0.52 + 0.52 * facet) * (0.88 + 0.12 * micro) * crease * pleatVar + sheen;
            shade *= 0.93 + 0.07 * t;

            ctx.fillStyle = PALETTE[shadeIdx(shade)];
            ctx.fillRect(x, topY, strip + 0.8, H - topY);
        }

        /* grain serat beludru — tile noise overlay, sangat halus */
        if (noisePattern) {
            ctx.save();
            ctx.globalCompositeOperation = "overlay";
            ctx.globalAlpha = 0.16;
            ctx.fillStyle = noisePattern;
            ctx.fillRect(xStart, topY, span, H - topY);
            ctx.restore();
        }

        /* gelap menumpuk ke bawah — kurva landai, tepi bawah
           melembut (bukan potongan lurus tiba-tiba) */
        let grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(0.5, "rgba(0,0,0,0.08)");
        grad.addColorStop(0.85, "rgba(0,0,0,0.30)");
        grad.addColorStop(1, "rgba(0,0,0,0.38)");
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = grad;
        ctx.fillRect(xStart, 0, span, H);

        /* kilau lampu atas dari rel */
        grad = ctx.createLinearGradient(0, topY, 0, topY + Math.max(90, H * 0.12));
        grad.addColorStop(0, "rgba(206, 224, 232, 0.10)");
        grad.addColorStop(1, "rgba(206, 224, 232, 0)");
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = grad;
        ctx.fillRect(xStart, topY, span, Math.max(90, H * 0.12));

        /* ---- garis cahaya di tepi dalam — DIGAMBAR DI DALAM
           shear yang sama supaya MENEMPEL di kainnya saat kain
           miring ditarik (di luar shear garis ini mengambang
           lepas & terbaca sebagai irisan artifak). Gelombangnya
           pelan: kain menggantung, bukan sketsa tangan. ---- */
        const segs = 22;
        ctx.lineCap = "round";
        const buildEdgePath = () => {
            ctx.beginPath();
            for (let i = 0; i <= segs; i += 1) {
                const yy = (i / segs) * H;
                const wave =
                    Math.sin((i / segs) * Math.PI * 2.2 + drift * 0.3) * (2 + pull * 4) +
                    Math.sin((i / segs) * Math.PI * 5.5 + 1.1) * (0.8 + pull * 2);
                const xx = edgeX + wave * (dir < 0 ? 1 : -1);
                if (i === 0) {
                    ctx.moveTo(xx, yy);
                } else {
                    ctx.lineTo(xx, yy);
                }
            }
        };

        try {
            ctx.filter = "blur(4px)";
        } catch {
            /* filter tak didukung: stroke tajam pun cukup */
        }
        buildEdgePath();
        ctx.strokeStyle = "rgba(240, 196, 150, " + (0.26 + gapLight * 0.30).toFixed(3) + ")";
        ctx.lineWidth = 3 + gapLight * 16;
        ctx.stroke();
        ctx.filter = "none";

        buildEdgePath();
        ctx.strokeStyle = "rgba(244, 210, 164, " + (0.30 + gapLight * 0.36).toFixed(3) + ")";
        ctx.lineWidth = 1.5 + gapLight * 2;
        ctx.stroke();

        /* kicker: inti 1px paling terang — kabel cahaya klasik
           di tepi beludru yang menghadap lampu */
        buildEdgePath();
        ctx.strokeStyle = "rgba(252, 232, 196, " + (0.40 + gapLight * 0.40).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.globalCompositeOperation = "source-over";
        ctx.restore();
    };

    /* ---------- vignette samping: kedalaman panggung ---------- */
    const drawSideDepth = () => {
        const vw = Math.max(120, W * 0.16);
        const depth = 0.10 + pull * 0.32;
        ctx.globalCompositeOperation = "multiply";

        let grad = ctx.createLinearGradient(0, 0, vw, 0);
        grad.addColorStop(0, "rgba(0,0,0," + depth.toFixed(3) + ")");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, vw, H);

        grad = ctx.createLinearGradient(W - vw, 0, W, 0);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(1, "rgba(0,0,0," + depth.toFixed(3) + ")");
        ctx.fillStyle = grad;
        ctx.fillRect(W - vw, 0, vw, H);

        ctx.globalCompositeOperation = "source-over";
    };

    /* ---------- pelmet: valance scallop + trim ---------- */
    const pelmetHeight = () => Math.min(118, Math.max(64, H * 0.085));

    const drawPelmet = () => {
        const hp = pelmetHeight();
        const swagDepth = hp * 0.46;
        const swagW = Math.max(150, Math.min(220, W / 9));
        const n = Math.ceil(W / swagW);
        const swagY = (i) => hp + swagDepth * (0.55 + 0.45 * Math.sin(i * 2.1 + drift * 0.2));

        ctx.save();
        ctx.transform(1, 0, Math.sin(elapsed * 0.5) * 0.0035, 1, 0, 0);

        /* swag: drape yang menggantung dari band */
        ctx.beginPath();
        ctx.moveTo(-40, hp * 0.62);
        for (let i = 0; i <= n; i += 1) {
            const x0 = (i - 1) * swagW;
            ctx.quadraticCurveTo(x0 + swagW * 0.5, swagY(i), x0 + swagW, hp * 0.62);
        }
        ctx.lineTo(W + 40, 0);
        ctx.lineTo(-40, 0);
        ctx.closePath();

        const swagGrad = ctx.createLinearGradient(0, 0, 0, hp + swagDepth);
        swagGrad.addColorStop(0, "rgb(138, 164, 178)");
        swagGrad.addColorStop(0.55, "rgb(72, 100, 116)");
        swagGrad.addColorStop(1, "rgb(28, 46, 58)");
        ctx.fillStyle = swagGrad;
        ctx.fill();

        /* band atas valance: KAIN LEBIH TERANG sendiri (bukan
           palet kain utama) — valance panggung biasanya kain
           gading yang menangkap lampu atas */
        const bandGrad = ctx.createLinearGradient(0, 0, 0, hp * 0.63);
        bandGrad.addColorStop(0, "rgb(158, 180, 192)");
        bandGrad.addColorStop(1, "rgb(118, 144, 158)");
        ctx.fillStyle = bandGrad;
        ctx.fillRect(-40, 0, W + 80, hp * 0.63);

        /* kilau lipatan halus di band (rendah kontras, terang) */
        const strip = Math.max(2, W / 260);
        for (let x = -40; x < W + 40; x += strip) {
            const phase = (x / swagW) * Math.PI * 2 + drift * 0.35;
            const cosv = Math.cos(phase);
            const sheen = Math.pow(Math.max(0, cosv), 8) * 0.10;
            const lit = sheen + 0.05 * (0.5 + 0.5 * cosv);
            ctx.fillStyle = "rgba(232, 240, 242, " + lit.toFixed(3) + ")";
            ctx.fillRect(x, 0, strip + 0.8, hp * 0.63);
        }

        /* garis terang rel di puncak band — valance tergantung
           dari sesuatu yang menyala */
        ctx.fillStyle = "rgba(216, 230, 232, 0.16)";
        ctx.fillRect(-40, 0, W + 80, 2);

        /* shading swag MELLENGKUNG & DIBLUR lembut — volume
           kain tanpa garis lurus; bayangan di lekukan, kilau di
           puncak lengkung */
        try {
            ctx.filter = "blur(6px)";
        } catch {
            /* filter tak didukung: stroke tetap jalan tajam */
        }
        ctx.lineCap = "round";
        for (let i = 0; i <= n; i += 1) {
            const x0 = (i - 1) * swagW;
            ctx.beginPath();
            ctx.moveTo(x0, hp * 0.58);
            ctx.quadraticCurveTo(x0 + swagW * 0.5, swagY(i) - 8, x0 + swagW, hp * 0.58);
            ctx.strokeStyle = "rgba(0, 0, 0, 0.36)";
            ctx.lineWidth = 12;
            ctx.stroke();
        }
        try {
            ctx.filter = "blur(4px)";
        } catch {
            /* abaikan */
        }
        for (let i = 0; i <= n; i += 1) {
            const x0 = (i - 1) * swagW;
            ctx.beginPath();
            ctx.moveTo(x0 + swagW * 0.18, hp * 0.70);
            ctx.quadraticCurveTo(x0 + swagW * 0.5, swagY(i) - 24, x0 + swagW * 0.82, hp * 0.70);
            ctx.strokeStyle = "rgba(216, 228, 228, 0.12)";
            ctx.lineWidth = 7;
            ctx.stroke();
        }
        ctx.filter = "none";

        /* trim benang apricot mengikuti kurva scallop */
        ctx.beginPath();
        for (let i = 0; i <= n; i += 1) {
            const x0 = (i - 1) * swagW;
            if (i === 0) {
                ctx.moveTo(x0, hp * 0.62);
            }
            ctx.quadraticCurveTo(x0 + swagW * 0.5, swagY(i), x0 + swagW, hp * 0.62);
        }
        ctx.strokeStyle = "rgba(240, 196, 150, 0.04)";
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = "rgba(240, 214, 178, 0.46)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.restore();

        /* bayangan pelmet jatuh ke KAIN di bawah swag — gradien
           dimulai DI ATAS garis bayangan supaya TEPINYA masuk
           mulus (bukan hard edge persegi) */
        const shadowY = hp + swagDepth + 6;
        let shadow = ctx.createLinearGradient(0, shadowY - 34, 0, shadowY + 110);
        shadow.addColorStop(0, "rgba(0, 0, 0, 0)");
        shadow.addColorStop(0.28, "rgba(0, 0, 0, 0.42)");
        shadow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = shadow;
        ctx.fillRect(0, shadowY - 34, W, 144);
        ctx.globalCompositeOperation = "source-over";
    };

    /* ---------- cahaya panggung + berkas celah ---------- */
    const drawStageLight = () => {
        const gapLight = gapLightOf();
        const energy = musicEnergy();
        const cx = W * 0.5;
        const cy = H * 0.52;

        ctx.globalCompositeOperation = "lighter";

        /* RETAKAN CAHAYA: digambar SATU strip menerus (bukan
           bertingkat) lalu diberi kurva vertikal lewat
           destination-out — tidak ada garis step horizontal */
        const breathe = 0.85 + 0.15 * Math.sin(elapsed * 2.6);
        const seamA = Math.pow(Math.max(0, 1 - gapLight), 1.4) *
            (0.46 + energy * 0.20) * breathe;
        if (seamA > 0.01) {
            const seamW = 16 + gapLight * 80;
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx - seamW, 0, seamW * 2, H);
            ctx.clip();
            let sGrad = ctx.createLinearGradient(cx - seamW, 0, cx + seamW, 0);
            sGrad.addColorStop(0, "rgba(240, 196, 150, 0)");
            sGrad.addColorStop(0.5, "rgba(246, 222, 186, " + seamA.toFixed(3) + ")");
            sGrad.addColorStop(1, "rgba(240, 196, 150, 0)");
            ctx.fillStyle = sGrad;
            ctx.fillRect(cx - seamW, 0, seamW * 2, H);
            /* rampung: pudar mulus ke atas & bawah (sumber cahaya
               di tengah tinggi layar) — mulus, tanpa step */
            ctx.globalCompositeOperation = "destination-out";
            sGrad = ctx.createLinearGradient(0, 0, 0, H);
            sGrad.addColorStop(0, "rgba(0,0,0,0.62)");
            sGrad.addColorStop(0.16, "rgba(0,0,0,0)");
            sGrad.addColorStop(0.74, "rgba(0,0,0,0)");
            sGrad.addColorStop(1, "rgba(0,0,0,0.55)");
            ctx.fillStyle = sGrad;
            ctx.fillRect(cx - seamW, 0, seamW * 2, H);
            ctx.restore();
        }

        /* sumber cahaya terfokus — membesar mengikuti celah */
        const radius = Math.min(W, H) * (0.24 + gapLight * 0.50);
        const alpha = (0.16 + gapLight * 0.44 + energy * 0.18 * gapLight) * 0.9;
        let grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        grad.addColorStop(0, "rgba(240, 196, 150, " + alpha.toFixed(3) + ")");
        grad.addColorStop(0.42, "rgba(240, 196, 150, " + (alpha * 0.30).toFixed(3) + ")");
        grad.addColorStop(1, "rgba(240, 196, 150, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

        /* berkas kerucut di kolom celah — TIGA lapik bersarang
           (inti terang, tengah, tepi samar) supaya tepinya
           melembut, bukan poligon berbingkai keras */
        const gapHalf = Math.max(20, W * 0.5 * Math.max(1 - pull, MIN_SHARE));
        const beamA = gapLight * 0.34 + energy * 0.08 * gapLight;
        if (beamA > 0.012) {
            const layers = [
                [1.05, 1.85, 0.34],
                [0.72, 1.30, 0.42],
                [0.46, 0.86, 0.55],
            ];
            for (const [topK, botK, alphaK] of layers) {
                ctx.beginPath();
                ctx.moveTo(cx - gapHalf * topK, 0);
                ctx.lineTo(cx + gapHalf * topK, 0);
                ctx.lineTo(cx + gapHalf * botK, H);
                ctx.lineTo(cx - gapHalf * botK, H);
                ctx.closePath();
                grad = ctx.createLinearGradient(0, 0, 0, H);
                grad.addColorStop(0, "rgba(250, 208, 152, " + (beamA * alphaK * 0.85).toFixed(3) + ")");
                grad.addColorStop(0.75, "rgba(242, 194, 140, " + (beamA * alphaK * 0.45).toFixed(3) + ")");
                grad.addColorStop(1, "rgba(236, 184, 130, " + (beamA * alphaK * 0.2).toFixed(3) + ")");
                ctx.fillStyle = grad;
                ctx.fill();
            }
        }

        /* serat debu menangkap cahaya — HANYA di kolom celah,
           tidak di atas kain */
        const sparkSpan = Math.max(60, gapHalf * 2.6);
        for (const s of sparks) {
            const sx = cx + s.ox * sparkSpan + Math.sin(elapsed * s.tw + s.phase) * s.sway;
            if (Math.abs(sx - cx) > gapHalf * 1.7) {
                continue;
            }
            let sy = (s.oy * H - elapsed * s.rise) % H;
            if (sy < 0) {
                sy += H;
            }
            const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.tw * 1.6 + s.phase * 2.3);
            ctx.globalAlpha = Math.max(0.06, gapLight) * twinkle * 0.55;
            const sz = s.size * (0.8 + gapLight * 0.7);
            ctx.drawImage(sparkSprite, sx - sz / 2, sy - sz / 2, sz, sz);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
    };

    /* ---------- loop render ---------- */
    const frame = (now) => {
        rafId = 0;
        if (!overlay || !ctx) {
            return;
        }

        const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
        lastNow = now;
        elapsed += dt;
        drift += dt * (0.10 + pull * 0.35);

        let lagPx;
        if (state === "opening") {
            const t = Math.min(1, (now - startedAt) / OPEN_MS);
            const nextPull = pullAt(t);
            const v = (nextPull - pull) / dt;
            pullVel += (v - pullVel) * 0.35;
            pull = nextPull;

            if (t >= 1) {
                state = "done";
                window.clearTimeout(openTimer);
                openTimer = window.setTimeout(fadeCurtains, HOLD_MS);
            }
        } else {
            pullVel += (0 - pullVel) * 0.12;
        }

        lagPx = Math.max(-20, Math.min(20, pullVel * 26));
        if (state === "done") {
            const since = (now - startedAt - OPEN_MS) / 1000;
            lagPx += Math.sin(since * 7.4) * 16 * Math.exp(-since * 2.6);
        }

        ctx.clearRect(0, 0, W, H);
        drawPanel(-1, lagPx);
        drawPanel(1, lagPx);
        drawSideDepth();
        drawStageLight();
        drawPelmet();

        if (!document.hidden) {
            rafId = window.requestAnimationFrame(frame);
        }
    };

    const startLoop = () => {
        if (!rafId) {
            lastNow = 0;
            rafId = window.requestAnimationFrame(frame);
        }
    };

    /* ---------- daur hidup overlay ---------- */
    const showCurtains = () => {
        if (overlay || state !== "off") {
            return;
        }

        const canvas = document.createElement("canvas");
        canvas.className = "unlock-curtains";
        canvas.setAttribute("aria-hidden", "true");
        document.body.append(canvas);

        overlay = canvas;
        ctx = canvas.getContext("2d");
        if (!ctx) {
            overlay.remove();
            overlay = null;
            return;
        }

        sparkSprite = makeSparkSprite();
        spawnSparks();
        noisePattern = makeNoisePattern();
        resize();
        window.addEventListener("resize", resize, { passive: true });

        state = "shown";
        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                overlay?.classList.add("is-shown");
            });
        });
        startLoop();
    };

    const fadeCurtains = () => {
        if (!overlay) {
            return;
        }
        overlay.classList.add("is-open");
        window.setTimeout(() => {
            if (overlay) {
                overlay.remove();
            }
            overlay = null;
            ctx = null;
            window.removeEventListener("resize", resize);
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
        }, 1400);
    };

    const openCurtains = () => {
        if (!overlay || state !== "shown") {
            return;
        }
        state = "opening";
        /* tarikan napas: pullAt(t<0) = 0, jadi kain menutup &
           bergoyang dulu sambil retakan cahaya bernapas dengan
           intro lagu — baru kemudian ditarik */
        startedAt = performance.now() + HOLD_BEFORE_MS;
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

    document.addEventListener("visibilitychange", () => {
        if (!overlay) {
            return;
        }
        if (document.hidden) {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
        } else {
            startLoop();
        }
    });
})();
