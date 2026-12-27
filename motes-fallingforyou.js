/* ============================================================
   MOTES-FALLINGFORYOU.JS — lapisan kedua kunang-kunang hangat.

   Pendamping script.js (driftDustMotes): motes asli bernada
   dingin (putih-sage-biru). Lapisan ini menambahkan percik
   hangat apricot/amber yang lebih jarang, lebih besar sebagian,
   dan melayang lebih lambat — seperti lampu kota yang blur di
   senja biru, suasana "Fallingforyou" — The 1975.

   Sengaja file terpisah supaya script.js (quiz, musik, player)
   tidak disentuh sama sekali. Tidak butuh perubahan HTML selain
   tag <script> ini; canvas dibuat sendiri di sini.
   ============================================================ */

(function driftWarmMotes() {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
        return;
    }

    const field = document.createElement("canvas");
    field.className = "dust-warm-field";
    field.setAttribute("aria-hidden", "true");
    document.body.appendChild(field);

    const context = field.getContext("2d");
    if (!context) {
        return;
    }

    /* Nada hangat dalam satu keluarga: apricot, amber, sedikit
       rose. Di atas kertas krem, nada yang sedikit lebih dalam
       & saturated justru terbaca sebagai kilat lampu — putih
       apricot pucat akan lenyap ke latar. */
    const PALETTE = [
        "224, 168, 106",
        "216, 148, 92",
        "228, 176, 120",
        "212, 144, 100"
    ];

    function makeSprite(radius, rgb) {
        const sprite = document.createElement("canvas");
        const size = Math.ceil(radius * 8);
        sprite.width = size;
        sprite.height = size;

        const spriteContext = sprite.getContext("2d");
        const half = size / 2;
        const gradient = spriteContext.createRadialGradient(half, half, 0, half, half, half);
        gradient.addColorStop(0, `rgba(${rgb}, 1)`);
        gradient.addColorStop(0.45, `rgba(${rgb}, 0.5)`);
        gradient.addColorStop(1, `rgba(${rgb}, 0)`);
        spriteContext.fillStyle = gradient;
        spriteContext.fillRect(0, 0, size, size);

        return { canvas: sprite, size };
    }

    const sprites = [];
    /* Radius paling besar jadi "bokeh" lampu luar fokus;
       jumlahnya paling sedikit supaya tidak berubah jadi gerimis. */
    [1.4, 2.4, 4.6].forEach((radius, index) => {
        const copies = index === 2 ? PALETTE.length / 2 : PALETTE.length;
        for (let i = 0; i < copies; i += 1) {
            sprites.push(makeSprite(radius, PALETTE[i % PALETTE.length]));
        }
    });

    let width = 0;
    let height = 0;
    let motes = [];

    function spawnMote(fromTop) {
        const depth = 0.4 + Math.random() * 0.6;
        return {
            baseX: Math.random() * width,
            baseY: fromTop ? -18 : Math.random() * height,
            sprite: sprites[Math.floor(Math.random() * sprites.length)],
            depth,
            /* Melayang hampir tanpa jatuh — seperti debu yang
               terapung di cahaya lampu, bukan hujan. */
            fall: (0.8 + Math.random() * 2.2) * depth,
            swayAmp: 10 + Math.random() * 26,
            swayFreq: (0.04 + Math.random() * 0.1) * Math.PI * 2,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.07 + Math.random() * 0.16,
            twinkleSpeed: 0.2 + Math.random() * 0.5,
            twinklePhase: Math.random() * Math.PI * 2,
        };
    }

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        field.width = Math.round(width * ratio);
        field.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);

        /* Sengaja jauh lebih jarang dari lapisan dingin
           (script.js): ini percik lampu, bukan salju. */
        const target = Math.min(16, Math.max(7, Math.round((width * height) / 80000)));
        while (motes.length < target) {
            motes.push(spawnMote(false));
        }
        motes.length = target;
    }

    window.addEventListener("resize", resize, { passive: true });
    resize();

    let previous = performance.now();
    let animationFrame = 0;

    function frame(now) {
        animationFrame = 0;
        if (document.hidden) {
            return;
        }

        const delta = Math.min(0.05, (now - previous) / 1000);
        previous = now;
        const elapsed = now / 1000;

        context.clearRect(0, 0, width, height);

        for (const mote of motes) {
            mote.baseY += mote.fall * delta;

            if (mote.baseY > height + 18) {
                Object.assign(mote, spawnMote(true));
                continue;
            }

            const x = mote.baseX + Math.sin(elapsed * mote.swayFreq + mote.phase) * mote.swayAmp;
            const twinkle = 0.7 + 0.3 * Math.sin(elapsed * mote.twinkleSpeed + mote.twinklePhase);

            context.globalAlpha = mote.alpha * twinkle;
            context.drawImage(
                mote.sprite.canvas,
                x - mote.sprite.size / 2,
                mote.baseY - mote.sprite.size / 2,
                mote.sprite.size,
                mote.sprite.size
            );
        }

        context.globalAlpha = 1;
        animationFrame = window.requestAnimationFrame(frame);
    }

    function startAnimation() {
        previous = performance.now();
        if (!animationFrame) {
            animationFrame = window.requestAnimationFrame(frame);
        }
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            if (animationFrame) {
                window.cancelAnimationFrame(animationFrame);
                animationFrame = 0;
            }
        } else {
            startAnimation();
        }
    });

    startAnimation();
})();
