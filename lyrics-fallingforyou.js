/* ============================================================
   LYRICS-FALLINGFORYOU.JS — bisikan lirik "Fallingforyou".

   Satu baris lirik lagu muncul pelan-membudak di atas tombol
   musik, satu per satu mengikuti siklus lagu: verse, chorus,
   bridge — lalu hening di bagian instrumental (hening itu juga
   bagian dari ritme). Gaya: huruf tulisan tangan Caveat (sama
   dengan judul script hero), tinta apricot di bagian chorus dan
   lagoon di bagian verse — jadi warna bisikannya "mengikuti nada"
   lagu: hangat saat klimaks, sejuk saat hening.

   Cara menyelaraskan waktu: tiap baris punya titik muncul sebagai
   PECAHAN durasi lagu (0..1), bukan detik tetap. File musiknya
   sendiri adalah suntingan loop khusus (durasi bisa berubah) —
   dengan pecahan, jadwal menyesuaikan diri otomatis ke durasi
   file mana pun yang dipakai. Bisikan ini ambient, bukan karaoke:
   tidak ada klaim presisi per-kata; yang dikejar adalah rasa
   "websitenya ikut bernyanyi".

   Hanya jalan saat musik benar-benar berbunyi: pause, volume 0,
   atau tab tersembunyi -> bisikan memudar diam. Loop terdeteksi
   dari currentTime yang mengecil, lalu siklus baris dimulai lagi.
   script.js tidak disentuh sama sekali — elemen <audio> situs
   dibaca langsung dari DOM.
   ============================================================ */

(function fallingLyricWhispers() {
    "use strict";

    const whisper = document.createElement("p");
    whisper.className = "lyric-whisper";
    whisper.setAttribute("aria-hidden", "true");
    whisper.textContent = "";

    /* Daftar baris: t = titik muncul (pecahan durasi lagu),
       warm = nada emosinya hangat (apricot) atau sejuk (lagoon).
       Urutan mengikuti urutan lagunya. */
    const LINES = [
        { t: 0.028, warm: true,  text: "we started losing light" },
        { t: 0.105, warm: false, text: "I\u2019m so excited for the night" },
        { t: 0.225, warm: true,  text: "I think I\u2019m falling, I\u2019m falling for you" },
        { t: 0.400, warm: true,  text: "you look so alive" },
        { t: 0.480, warm: true,  text: "\u2019cause you\u2019re all I need" },
        { t: 0.585, warm: false, text: "feeling of your arms" },
        { t: 0.690, warm: true,  text: "and on this night, and in this light" },
        { t: 0.790, warm: true,  text: "I think I\u2019m falling, I\u2019m falling for you" },
    ];

    /* Berapa lama satu baris menetap (pecahan durasi) — di lagu
       3:41 kira-kira 12 detik: termasuk memudar masuk & keluar,
       teksnya "utuh" sekitar 8 detik. Cukup panjang untuk dibaca
       santai, cukup singkat untuk tidak jadi poster. */
    const HOLD_FRACTION = 0.055;

    let unlocked = false;
    let audio = null;
    let currentLine = -1;
    let lastTime = -1;
    const shownThisCycle = new Set();

    const hideWhisper = () => {
        if (currentLine !== -1) {
            currentLine = -1;
        }
        whisper.classList.remove("is-visible");
    };

    const showLine = (index) => {
        const line = LINES[index];
        whisper.textContent = line.text;
        whisper.classList.toggle("is-warm", line.warm);
        whisper.classList.add("is-visible");
        currentLine = index;
        shownThisCycle.add(index);
    };

    const findAudio = () => {
        if (!audio || !audio.isConnected) {
            audio = document.querySelector("body > audio");
        }
        return audio;
    };

    document.addEventListener("site:unlocked", () => {
        unlocked = true;
        if (!whisper.isConnected) {
            document.body.append(whisper);
        }
    });

    const tick = () => {
        if (!unlocked || !whisper.isConnected || document.hidden) {
            if (currentLine !== -1) {
                hideWhisper();
            }
            return;
        }

        const el = findAudio();
        if (!el) {
            return;
        }

        const playing = !el.paused && el.volume > 0.02 && el.readyState > 1;
        if (!playing) {
            if (currentLine !== -1) {
                hideWhisper();
            }
            lastTime = -1;
            return;
        }

        const duration = Number.isFinite(el.duration) ? el.duration : 0;
        if (!duration) {
            return;
        }

        const time = el.currentTime;

        /* Loop: currentTime loncat kecil-ke-bawah -> siklus baru,
           jadwal baris dimulai dari awal lagi. */
        if (lastTime >= 0 && time < lastTime - 0.5) {
            shownThisCycle.clear();
            hideWhisper();
        }
        lastTime = time;

        const fraction = time / duration;

        /* Cari baris yang jendela waktunya sedang terbuka. */
        let active = -1;
        for (let index = 0; index < LINES.length; index += 1) {
            const start = LINES[index].t;
            if (fraction >= start && fraction < start + HOLD_FRACTION) {
                active = index;
                break;
            }
        }

        if (active !== -1 && !shownThisCycle.has(active)) {
            showLine(active);
        } else if (active === -1 && currentLine !== -1) {
            /* Jendela baris sudah lewat -> bisikan memudar,
               memberi ruang hening sampai baris berikutnya. */
            hideWhisper();
        }
    };

    window.setInterval(tick, 400);
})();
