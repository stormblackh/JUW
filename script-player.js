/* ============================================================
   SCRIPT-PLAYER.JS — pemutar video, section "A Note from Us",
   quiz gerbang film (bagian conveyor/viewer/musik pindah ke script-effects.js),
   video player custom, dan visibilitas film.

   Dipisahkan dari script.js supaya tiap file fokus dan ramping;
   urutan muat: gallery-media.js -> script.js -> script-player.js
   (semua defer, jadi window.galleryMedia & window.FILM_QUIZZES
   sudah tersedia saat file ini jalan).
   ============================================================ */

/* galleryMedia & FILM_QUIZZES sudah dideklarasikan di script.js
   (satu lingkungan leksikal global untuk semua skrip defer);
   di sini cukup dipakai langsung tanpa deklarasi ulang. */

function formatPlayerTime(time) {
    if (!Number.isFinite(time) || time < 0) {
        return "00:00";
    }

    const seconds = Math.floor(time);
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function bindCustomPlayer(player) {
    const video = player.querySelector("video");
    const playButton = player.querySelector(".player-play");
    const seek = player.querySelector(".player-seek");
    const timeLabel = player.querySelector(".player-time");
    const muteButton = player.querySelector(".player-mute");
    const volume = player.querySelector(".player-volume");
    const speedButton = player.querySelector(".player-speed");
    const fullscreenButton = player.querySelector(".player-fullscreen");
    const errorMessage = player.querySelector(".player-error");

    if (
        !(video instanceof HTMLVideoElement) ||
        !(playButton instanceof HTMLButtonElement) ||
        !(seek instanceof HTMLInputElement) ||
        !(timeLabel instanceof HTMLElement) ||
        !(muteButton instanceof HTMLButtonElement) ||
        !(volume instanceof HTMLInputElement) ||
        !(speedButton instanceof HTMLButtonElement) ||
        !(fullscreenButton instanceof HTMLButtonElement) ||
        !(errorMessage instanceof HTMLElement)
    ) {
        throw new Error("Custom video player controls are incomplete.");
    }

    player.tabIndex = 0;
    player.setAttribute("role", "group");
    player.setAttribute("aria-label", video.getAttribute("aria-label") || "Video player");
    player.setAttribute(
        "aria-keyshortcuts",
        "Space K J L ArrowLeft ArrowRight ArrowUp ArrowDown M F Home End"
    );
    video.tabIndex = -1;

    const centerIndicator = document.createElement("span");
    centerIndicator.className = "player-center-indicator";
    centerIndicator.setAttribute("aria-hidden", "true");
    player.prepend(centerIndicator);

    const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2];
    let controlsHideTimer = 0;
    let feedbackTimer = 0;
    let landscapeLocked = false;

    function scheduleControlsHide() {
        window.clearTimeout(controlsHideTimer);
        controlsHideTimer = window.setTimeout(() => {
            const activeElement = document.activeElement;
            const controlHasFocus =
                activeElement instanceof HTMLElement &&
                activeElement !== player &&
                player.contains(activeElement);
            if (!controlHasFocus) {
                player.classList.add("controls-hidden");
            }
        }, 2000);
    }

    function revealControls() {
        player.classList.remove("controls-hidden");
        scheduleControlsHide();
    }

    function flashCenterIndicator() {
        player.classList.add("show-center-feedback");
        window.clearTimeout(feedbackTimer);
        feedbackTimer = window.setTimeout(() => {
            player.classList.remove("show-center-feedback");
        }, 650);
    }

    function updateControls() {
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        const currentTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
        const isMuted = video.muted || video.volume === 0;
        const isFullscreen = document.fullscreenElement === player;
        const speedLabel = `${Number(video.playbackRate.toFixed(2))}×`;
        playButton.classList.toggle("is-playing", !video.paused);
        playButton.setAttribute("aria-label", video.paused ? "Putar video" : "Jeda video");
        muteButton.classList.toggle("is-muted", isMuted);
        muteButton.setAttribute(
            "aria-label",
            isMuted ? "Aktifkan suara" : "Matikan suara"
        );
        fullscreenButton.classList.toggle("is-fullscreen", isFullscreen);
        volume.value = video.muted ? "0" : String(video.volume);
        seek.value = duration ? String(Math.round((currentTime / duration) * 1000)) : "0";
        seek.style.setProperty(
            "--seek-progress",
            `${duration ? (currentTime / duration) * 100 : 0}%`
        );
        timeLabel.textContent = `${formatPlayerTime(currentTime)} / ${formatPlayerTime(duration)}`;
        speedButton.textContent = speedLabel;
        speedButton.setAttribute("aria-label", `Playback speed: ${speedLabel}`);
        player.classList.toggle("is-paused", video.paused);
        centerIndicator.dataset.icon = video.paused ? "play" : "pause";
        fullscreenButton.setAttribute(
            "aria-label",
            isFullscreen ? "Keluar dari layar penuh" : "Layar penuh"
        );
    }

    function showPlaybackError(message) {
        errorMessage.textContent = message;
        errorMessage.hidden = false;
    }

    function showOrientationFallback() {
        const message = "Rotasi otomatis tidak didukung. Putar HP ke posisi landscape untuk video lebih luas.";
        showPlaybackError(message);
        window.setTimeout(() => {
            if (errorMessage.textContent === message) {
                errorMessage.hidden = true;
            }
        }, 4500);
    }

    async function lockLandscapeOnMobile() {
        if (!window.matchMedia("(pointer: coarse) and (orientation: portrait)").matches) {
            return;
        }

        const orientation = window.screen.orientation;
        if (typeof orientation?.lock !== "function") {
            showOrientationFallback();
            return;
        }

        try {
            await orientation.lock("landscape");
            if (document.fullscreenElement === player) {
                landscapeLocked = true;
            } else if (typeof orientation.unlock === "function") {
                orientation.unlock();
            }
        } catch {
            showOrientationFallback();
        }
    }

    function unlockLandscape() {
        if (!landscapeLocked) {
            return;
        }

        const orientation = window.screen.orientation;
        if (typeof orientation?.unlock === "function") {
            orientation.unlock();
        }
        landscapeLocked = false;
    }

    function showVideoLoadError() {
        const source = video.currentSrc || video.src;
        if (video.error?.code === HTMLMediaElement.MEDIA_ERR_SRC_NOT_SUPPORTED) {
            showPlaybackError(
                "This video format is not supported. Use an MP4 encoded with H.264 video and AAC audio."
            );
            return;
        }

        if (source.startsWith("https://")) {
            showPlaybackError(
                "Video Drive tidak dapat dimuat melalui Worker. Periksa deployment Worker, izin file Drive, dan URL sumber."
            );
            return;
        }

        showPlaybackError("Alamat Worker streaming belum diatur di gallery-media.js.");
    }

    function showStreamingPlaybackError() {
        const sourceAtStart = video.currentSrc || video.src;
        if (!sourceAtStart.startsWith("https://")) {
            return;
        }

        window.setTimeout(() => {
            if (
                video.currentSrc === sourceAtStart &&
                video.readyState < HTMLMediaElement.HAVE_METADATA
            ) {
                showVideoLoadError();
            }
        }, 2500);
    }

    function togglePlayback() {
        if (video.paused) {
            if (!video.currentSrc && !video.src) {
                showPlaybackError("Alamat Worker streaming belum diatur di gallery-media.js.");
                return;
            }
            video.play().catch((error) => {
                if (error instanceof DOMException && error.name === "NotAllowedError") {
                    if (video.classList.contains("film-video") && video.dataset.autoplayAttempt === "true") {
                        video.dataset.autoplayAttempt = "false";
                        restoreFilmCover(video);
                        errorMessage.hidden = true;
                        return;
                    }
                    showPlaybackError("Autoplay diblokir browser. Tekan tombol Putar untuk memulai film.");
                    return;
                }
                showPlaybackError("Video tidak dapat diputar. Periksa deployment Worker dan izin file di Google Drive.");
            });
        } else {
            video.pause();
        }
    }

    function changePlaybackRate(direction) {
        const currentIndex = playbackRates.findIndex(
            (rate) => Math.abs(rate - video.playbackRate) < 0.001
        );
        const index = currentIndex < 0 ? playbackRates.indexOf(1) : currentIndex;
        const nextIndex = Math.max(0, Math.min(playbackRates.length - 1, index + direction));
        video.playbackRate = playbackRates[nextIndex];
        updateControls();
        flashCenterIndicator();
    }

    playButton.addEventListener("click", togglePlayback);
    speedButton.addEventListener("click", () => {
        const currentIndex = playbackRates.findIndex(
            (rate) => Math.abs(rate - video.playbackRate) < 0.001
        );
        video.playbackRate = playbackRates[(currentIndex + 1) % playbackRates.length];
        updateControls();
    });

    player.addEventListener("click", (event) => {
        if (event.detail === 0) {
            return;
        }

        if (event.target === video) {
            togglePlayback();
        }
        player.focus({ preventScroll: true });
        revealControls();
    });

    player.addEventListener("pointermove", revealControls, { passive: true });
    player.addEventListener("pointerenter", revealControls, { passive: true });
    player.addEventListener("pointerleave", scheduleControlsHide, { passive: true });
    player.addEventListener("focusin", () => {
        player.classList.remove("controls-hidden");
        window.clearTimeout(controlsHideTimer);
        if (document.activeElement === player) {
            scheduleControlsHide();
        }
    });
    player.addEventListener("focusout", () => {
        window.setTimeout(() => {
            if (!player.contains(document.activeElement)) {
                scheduleControlsHide();
            }
        }, 0);
    });

    seek.addEventListener("input", () => {
        if (Number.isFinite(video.duration)) {
            video.currentTime = (Number(seek.value) / 1000) * video.duration;
        }
    });

    muteButton.addEventListener("click", () => {
        video.muted = !video.muted;
        updateControls();
    });

    player.addEventListener("keydown", (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) {
            return;
        }

        const target = event.target;
        const isRangeNavigation = target instanceof HTMLInputElement &&
            target.type === "range" &&
            (event.key.startsWith("Arrow") || event.key === "Home" || event.key === "End");
        const isButtonSpace = event.key === " " && target instanceof HTMLButtonElement;
        if (isRangeNavigation || isButtonSpace) {
            return;
        }

        const key = event.key.toLowerCase();
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        let handled = true;

        if (key === " " || key === "k") {
            togglePlayback();
        } else if (key === "arrowleft" || key === "arrowright" || key === "j" || key === "l") {
            if (!duration) {
                return;
            }
            const direction = key === "arrowleft" || key === "j" ? -1 : 1;
            const amount = key === "j" || key === "l" ? 10 : 5;
            video.currentTime = Math.max(0, Math.min(duration, video.currentTime + direction * amount));
        } else if (key === "arrowup" || key === "arrowdown") {
            const direction = key === "arrowup" ? 1 : -1;
            video.volume = Math.max(0, Math.min(1, video.volume + direction * 0.05));
            video.muted = video.volume === 0;
            updateControls();
        } else if (key === "m") {
            muteButton.click();
        } else if (key === "f") {
            fullscreenButton.click();
        } else if (key === "home" && duration) {
            video.currentTime = 0;
        } else if (key === "end" && duration) {
            video.currentTime = duration;
        } else if (key === "<") {
            changePlaybackRate(-1);
        } else if (key === ">") {
            changePlaybackRate(1);
        } else {
            handled = false;
        }

        if (handled) {
            revealControls();
            event.preventDefault();
            event.stopPropagation();
        }
    });

    volume.addEventListener("input", () => {
        video.volume = Number(volume.value);
        video.muted = video.volume === 0;
        updateControls();
    });

    fullscreenButton.addEventListener("click", async () => {
        if (document.fullscreenElement === player) {
            document.exitFullscreen().catch(() => {
                showPlaybackError("Mode layar penuh tidak dapat ditutup.");
            });
        } else if (player.requestFullscreen) {
            try {
                await player.requestFullscreen();
            } catch {
                showPlaybackError("Mode layar penuh tidak tersedia di browser ini.");
                return;
            }
            await lockLandscapeOnMobile();
        } else {
            showPlaybackError("Mode layar penuh tidak didukung browser ini.");
        }
    });

    video.addEventListener("play", () => {
        errorMessage.hidden = true;
        if (video.classList.contains("film-video")) {
            video.dataset.autoplayAttempt = "false";
        }
        document.querySelectorAll(".custom-video-player video").forEach((otherVideo) => {
            if (otherVideo !== video && otherVideo instanceof HTMLVideoElement) {
                otherVideo.pause();
            }
        });
        updateControls();
        flashCenterIndicator();
        revealControls();
    });
    video.addEventListener("pause", () => {
        updateControls();
        flashCenterIndicator();
        scheduleControlsHide();
    });
    ["timeupdate", "durationchange", "loadedmetadata", "volumechange", "ratechange"].forEach((eventName) => {
        video.addEventListener(eventName, updateControls);
    });

    video.addEventListener("loadedmetadata", () => {
        errorMessage.hidden = true;
    });
    video.addEventListener("error", showVideoLoadError);
    video.addEventListener("loadstart", showStreamingPlaybackError);
    if (video.currentSrc) {
        showStreamingPlaybackError();
    }
    if (!galleryMedia.streamConfigured) {
        showPlaybackError("Alamat Worker streaming belum diatur di gallery-media.js.");
    }
    document.addEventListener("fullscreenchange", () => {
        updateControls();
        if (document.fullscreenElement !== player) {
            unlockLandscape();
        }
    });
    updateControls();
}

document.querySelectorAll("[data-custom-player]").forEach((player) => {
    if (!(player instanceof HTMLElement)) {
        return;
    }
    const video = player.querySelector("video");
    if (video instanceof HTMLVideoElement) {
        video.dataset.streamConfigured = String(Boolean(galleryMedia.streamConfigured));
    }
    bindCustomPlayer(player);
});

/* ===== "A Note from Us": dua frame video seukuran besar di satu
   section. Tiap frame punya sampul + pemutar sendiri; slot yang
   belum diisi menampilkan kartu "video menyusul" yang rapi. ===== */

const filmScene = document.querySelector(".film-scene");

if (!(filmScene instanceof HTMLElement)) {
    throw new Error("The film section is missing.");
}

const filmConfigs = Array.isArray(window.galleryMedia?.films)
    ? window.galleryMedia.films
    : [];

const filmFrames = Array.from(document.querySelectorAll(".film-frame")).map((frameEl, slot) => {
    if (!(frameEl instanceof HTMLElement)) {
        throw new Error("A film frame is missing.");
    }
    const video = frameEl.querySelector(".film-video");
    const player = frameEl.querySelector(".film-player");
    const wrapper = frameEl.querySelector(".film-video-wrapper");
    const cover = frameEl.querySelector(".film-cover");
    const empty = frameEl.querySelector(".film-empty");
    if (
        !(video instanceof HTMLVideoElement) ||
        !(player instanceof HTMLElement) ||
        !(wrapper instanceof HTMLElement) ||
        !(cover instanceof HTMLButtonElement)
    ) {
        throw new Error("A film player is missing.");
    }
    const config = filmConfigs[slot] || {};
    const configured = typeof config.src === "string" && config.src.startsWith("https://");
    return { frameEl, video, player, wrapper, cover, empty, config, configured, slot };
});

/* Autoplay film ditolak browser: sampulnya dikembalikan ke posisi
   semula dengan tombol putar besar (frame-nya dicari dari videonya,
   jadi berlaku untuk kedua slot). */
function restoreFilmCover(video) {
    const player = video.closest(".film-player");
    const frame = video.closest(".film-frame");
    const cover = frame ? frame.querySelector(".film-cover") : null;
    if (player instanceof HTMLElement) {
        player.hidden = true;
    }
    if (cover instanceof HTMLButtonElement) {
        cover.hidden = false;
        cover.classList.add("needs-user-play");
    }
}

function openFilmPlayer(film, focusPlayer, isAutoplay = false) {
    if (!film.configured) {
        return;
    }

    const poster = film.cover.querySelector("img");
    film.video.dataset.autoplayAttempt = String(isAutoplay);
    film.cover.hidden = true;
    film.player.hidden = false;

    if (poster instanceof HTMLImageElement) {
        film.video.poster = poster.currentSrc || poster.src;
    }
    if (film.config.src && film.video.src !== film.config.src) {
        film.video.src = film.config.src;
        film.video.load();
    }

    if (focusPlayer) {
        film.player.focus({ preventScroll: true });
    }

    const playButton = film.player.querySelector(".player-play");
    if (!(playButton instanceof HTMLButtonElement)) {
        throw new Error("The film player play button is missing.");
    }
    playButton.click();
}

filmFrames.forEach((film) => {
    if (!film.configured) {
        film.wrapper.hidden = true;
        if (film.empty instanceof HTMLElement) {
            film.empty.hidden = false;
            /* Catatan kartu kosong versi tamu: teks teknis di
               index.html hanya petunjuk untuk pengelola di
               sumbernya — tamu melihat baris yang ramah. */
            const emptyNote = film.empty.querySelector(".media-empty-note");
            if (emptyNote) {
                emptyNote.textContent = "Film dari kami untuk kalian \u2014 segera hadir.";
            }
        }
        return;
    }

    if (typeof film.config.poster === "string" && film.config.poster) {
        const poster = document.createElement("img");
        poster.src = film.config.poster;
        poster.alt = "";
        poster.loading = "lazy";
        poster.decoding = "async";
        film.cover.prepend(poster);
    }

    film.video.addEventListener("loadedmetadata", () => {
        if (film.video.videoWidth > 0 && film.video.videoHeight > 0) {
            film.wrapper.style.aspectRatio = `${film.video.videoWidth} / ${film.video.videoHeight}`;
        }
    });

    film.cover.addEventListener("click", () => {
        if (!film.configured || film.cover.disabled) {
            return;
        }
        film.cover.classList.remove("needs-user-play");
        openFilmPlayer(film, true);
    });
});

const primaryFilm = filmFrames.find((film) => film.configured) || null;

/* ==== Carousel "A Note from Us": SATU frame terlihat penuh, dua
   tombol panah (kiri/kanan) mengganti slide. Frame yang tersembunyi
   terpotong di dalam viewport (overflow hidden) — tidak pernah
   kelihatan menyerempet, tidak ada scroll. Video di slide lain
   dijeda otomatis saat berganti. ==== */
const filmCarouselEl = document.querySelector(".film-carousel");
const filmTrackEl = document.querySelector(".film-track");
const filmNavPrev = document.querySelector(".film-nav-prev");
const filmNavNext = document.querySelector(".film-nav-next");
const filmSlideLabel = document.querySelector(".film-slide-label");
const filmSlideDots = Array.from(document.querySelectorAll(".film-slide-dot"));
const filmTitleEl = document.querySelector("#film-title");

if (
    !(filmCarouselEl instanceof HTMLElement) ||
    !(filmTrackEl instanceof HTMLElement) ||
    !(filmNavPrev instanceof HTMLButtonElement) ||
    !(filmNavNext instanceof HTMLButtonElement)
) {
    throw new Error("The film carousel controls are missing.");
}

let filmSlideIndex = 0;

/* Judul section mengikuti slide aktif: "A Note from Us" berganti
   "Wedding from my POV" dsb. Penggantiannya BUKAN slide — hurufnya
   meluruh (blur + naik + pudar) satu per satu, lalu judul baru
   mengembang kembali urut dari kiri: tenang, unik, tetap rapi. */
let filmTitleRun = 0;
let filmTitleOutTimer = 0;

const filmTitleFor = (film) => {
    const config = film && film.config ? film.config : null;
    if (config && typeof config.title === "string" && config.title) {
        return config.title;
    }
    if (config && typeof config.label === "string" && config.label) {
        return config.label;
    }
    return `Film ${filmSlideIndex + 1}`;
};

function buildFilmTitleChars(text) {
    const chars = Array.from(text).map((ch) => {
        const span = document.createElement("span");
        span.className = "film-title-char";
        span.textContent = ch;
        span.setAttribute("aria-hidden", "true");
        return span;
    });
    return chars;
}

function setFilmTitle(text, animate) {
    if (!(filmTitleEl instanceof HTMLElement)) {
        return;
    }

    filmTitleEl.setAttribute("aria-label", text);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!animate || reduced) {
        filmTitleEl.textContent = text;
        return;
    }

    const run = (filmTitleRun += 1);
    window.clearTimeout(filmTitleOutTimer);
    const oldChars = Array.from(filmTitleEl.querySelectorAll(".film-title-char"));

    if (oldChars.length) {
        oldChars.forEach((span, i) => {
            span.animate(
                [
                    { opacity: 1, filter: "blur(0px)", transform: "translateY(0)" },
                    { opacity: 0, filter: "blur(7px)", transform: "translateY(-0.34em)" },
                ],
                {
                    duration: 260,
                    delay: i * 14,
                    easing: "cubic-bezier(0.4, 0, 0.2, 1)",
                    fill: "forwards",
                }
            );
        });
    }

    filmTitleOutTimer = window.setTimeout(
        () => {
            if (run !== filmTitleRun) {
                return;
            }
            filmTitleEl.textContent = "";
            const chars = buildFilmTitleChars(text);
            chars.forEach((span) => filmTitleEl.append(span));
            chars.forEach((span, i) => {
                span.animate(
                    [
                        { opacity: 0, filter: "blur(7px)", transform: "translateY(0.4em)" },
                        { opacity: 1, filter: "blur(0px)", transform: "translateY(0)" },
                    ],
                    {
                        duration: 360,
                        delay: i * 22,
                        easing: "cubic-bezier(0.2, 0.7, 0.3, 1)",
                        fill: "backwards",
                    }
                );
            });
        },
        (oldChars.length ? 260 + oldChars.length * 14 : 60) + 50
    );
}

function renderFilmSlideMeta() {
    const film = filmFrames[filmSlideIndex];
    const total = filmFrames.length;
    /* Nama filmnya kini tampil penuh sebagai judul section di atas
       panggung; di bawah cukup penanda slide yang kecil & tenang. */
    if (filmSlideLabel instanceof HTMLElement) {
        filmSlideLabel.textContent = `${filmSlideIndex + 1} / ${total}`;
    }
    filmSlideDots.forEach((dot, index) => {
        dot.classList.toggle("is-active", index === filmSlideIndex);
    });
    filmNavPrev.setAttribute(
        "aria-label",
        `Tampilkan video sebelumnya (slide ${filmSlideIndex + 1} dari ${total})`
    );
    filmNavNext.setAttribute(
        "aria-label",
        `Tampilkan video berikutnya (slide ${filmSlideIndex + 1} dari ${total})`
    );
}

function goToFilmSlide(index) {
    const total = filmFrames.length;
    if (!total) {
        return;
    }
    filmSlideIndex = ((index % total) + total) % total;
    filmTrackEl.style.transform = `translateX(-${filmSlideIndex * 100}%)`;
    /* Video di slide yang tidak terlihat dijeda supaya tidak
       berjalan diam-diam di balik viewport. */
    filmFrames.forEach((film, index) => {
        if (index !== filmSlideIndex && film.configured && !film.video.paused) {
            film.video.pause();
        }
    });
    renderFilmSlideMeta();
    setFilmTitle(filmTitleFor(filmFrames[filmSlideIndex]), true);
}

filmNavPrev.addEventListener("click", () => goToFilmSlide(filmSlideIndex - 1));
filmNavNext.addEventListener("click", () => goToFilmSlide(filmSlideIndex + 1));
renderFilmSlideMeta();
setFilmTitle(filmTitleFor(filmFrames[filmSlideIndex]), false);

/* API kecil untuk handler panah kiri/kanan global di script.js. */
window.filmCarousel = {
    step(delta) {
        goToFilmSlide(filmSlideIndex + delta);
    },
};

/* ==== Gerbang quiz film =========================================
   Kalau ada soal FILM_QUIZZES (paling atas file ini) yang valid,
   section "A Note from Us" dikunci dulu dan kartu quiz ditampilkan
   di atasnya: satu soal per layar, ada titik progres di bawah
   judul. Jawaban salah: kartu bergetar + muncul petunjuk dan
   pilihan itu dicoret. Jawaban benar: otomatis lanjut ke soal
   berikutnya. Semua soal selesai: kartu dicap "SAH" lalu slide
   keluar dan section film terbuka. Urutan pilihan jawaban diacak
   setiap soal setiap halaman dibuka. Soal yang belum lengkap
   otomatis dilewati dulu. Link film belum diisi pun quiz tetap
   muncul — begitu dijawab benar semua, kartu "video menyusul"
   di baliknya akan terlihat. Selama quiz aktif, gulir di dalam
   section dikunci (kelas is-quiz-gated) supaya tidak bisa
   dilihat duluan. */
const filmQuizItems = (Array.isArray(FILM_QUIZZES) ? FILM_QUIZZES : []).filter(
    (item) =>
        item &&
        typeof item.question === "string" &&
        item.question.trim() !== "" &&
        Array.isArray(item.options) &&
        item.options.length >= 2 &&
        item.options.every((option) => typeof option === "string" && option.trim() !== "") &&
        Number.isInteger(item.answerIndex) &&
        item.answerIndex >= 0 &&
        item.answerIndex < item.options.length
);

const filmQuizConfigValid = filmQuizItems.length > 0;

let filmQuizPassed = !filmQuizConfigValid;

if (filmQuizConfigValid) {
    filmFrames.forEach((film) => {
        if (film.configured) {
            film.cover.disabled = true;
        }
    });
    filmScene.classList.add("is-quiz-gated");

    const quizOverlay = document.createElement("div");
    quizOverlay.className = "film-quiz";
    quizOverlay.setAttribute("role", "group");
    quizOverlay.setAttribute("aria-label", "Quiz sebelum menonton film");

    const quizCard = document.createElement("div");
    quizCard.className = "film-quiz-card";

    const quizKicker = document.createElement("p");
    quizKicker.className = "film-quiz-kicker";
    quizKicker.textContent = "Dijawab dulu · baru nonton";
    quizCard.append(quizKicker);

    /* Titik progres: satu titik per soal + hitungan "Soal X dari N" */
    const quizProgress = document.createElement("div");
    quizProgress.className = "film-quiz-progress";
    const quizDots = filmQuizItems.map(() => {
        const dot = document.createElement("span");
        dot.className = "film-quiz-dot";
        quizProgress.append(dot);
        return dot;
    });
    const quizCount = document.createElement("span");
    quizCount.className = "film-quiz-count";
    quizProgress.append(quizCount);
    quizCard.append(quizProgress);

    /* Badan soal: pertanyaan + pilihan + umpan balik, diganti-ganti
       per soal dengan animasi masuk halus. */
    const quizBody = document.createElement("div");
    quizBody.className = "film-quiz-body";

    const quizQuestion = document.createElement("p");
    quizQuestion.className = "film-quiz-question";
    quizBody.append(quizQuestion);

    const quizFeedback = document.createElement("p");
    quizFeedback.className = "film-quiz-feedback";
    quizFeedback.setAttribute("role", "status");
    quizFeedback.setAttribute("aria-live", "polite");

    const quizOptions = document.createElement("div");
    quizOptions.className = "film-quiz-options";

    let quizIndex = 0;
    let quizQuestionLocked = false;

    const shuffleQuizOptions = (list) => {
        const order = list.map((_, index) => index);
        for (let index = order.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
        }
        return order;
    };

    const completeFilmQuiz = () => {
        filmQuizPassed = true;

        const quizStamp = document.createElement("span");
        quizStamp.className = "film-quiz-stamp";
        quizStamp.setAttribute("aria-hidden", "true");
        quizStamp.textContent = "SAH";
        quizCard.append(quizStamp);

        quizOverlay.classList.add("is-passed");
        window.setTimeout(() => {
            quizOverlay.hidden = true;
            filmScene.classList.remove("is-quiz-gated");
            filmFrames.forEach((film) => {
                if (film.configured) {
                    film.cover.disabled = false;
                }
            });
            if (primaryFilm) {
                primaryFilm.cover.classList.add("needs-user-play");
                primaryFilm.cover.focus({ preventScroll: true });
            }
        }, 950);
    };

    const renderQuizQuestion = (animate) => {
        const item = filmQuizItems[quizIndex];
        quizQuestionLocked = false;

        quizDots.forEach((dot, index) => {
            dot.classList.toggle("is-done", index < quizIndex);
            dot.classList.toggle("is-current", index === quizIndex);
        });
        quizCount.textContent = `Soal ${quizIndex + 1} dari ${filmQuizItems.length}`;

        quizQuestion.textContent = item.question;
        quizFeedback.textContent = "";
        quizFeedback.classList.remove("is-correct");
        quizOptions.textContent = "";

        if (animate) {
            quizBody.classList.remove("is-arriving");
            void quizBody.offsetWidth;
            quizBody.classList.add("is-arriving");
        }

        shuffleQuizOptions(item.options).forEach((originalIndex) => {
            const optionButton = document.createElement("button");
            optionButton.className = "film-quiz-option";
            optionButton.type = "button";
            optionButton.textContent = item.options[originalIndex];

            optionButton.addEventListener("click", () => {
                if (filmQuizPassed || quizQuestionLocked) {
                    return;
                }

                if (originalIndex === item.answerIndex) {
                    quizQuestionLocked = true;
                    optionButton.classList.add("is-correct");
                    quizFeedback.classList.add("is-correct");

                    if (quizIndex < filmQuizItems.length - 1) {
                        quizFeedback.textContent = "Benar! Lanjut ke soal berikutnya…";
                        window.setTimeout(() => {
                            quizIndex += 1;
                            renderQuizQuestion(true);
                        }, 800);
                    } else {
                        quizFeedback.textContent = primaryFilm
                            ? "Benar semua! Segel filmnya kebuka — tekan kalau sudah siap nonton."
                            : "Benar semua! Segelnya kebuka.";
                        completeFilmQuiz();
                    }
                } else {
                    optionButton.classList.add("is-wrong");
                    optionButton.disabled = true;
                    quizOverlay.classList.remove("is-wrong");
                    void quizOverlay.offsetWidth;
                    quizOverlay.classList.add("is-wrong");
                    quizFeedback.textContent =
                        typeof item.hint === "string" && item.hint.trim() !== ""
                            ? item.hint
                            : "Belum tepat — coba pilih lagi.";
                }
            });

            quizOptions.append(optionButton);
        });
    };

    quizBody.append(quizOptions, quizFeedback);
    quizCard.append(quizBody);
    quizOverlay.append(quizCard);
    filmScene.append(quizOverlay);

    renderQuizQuestion(false);
}

let filmAutoplayAttempted = false;
let filmToResume = null;
let filmWasVisible = false;

function updateFilmVisibility(filmIsVisible) {
    if (!primaryFilm) {
        return;
    }

    if (filmIsVisible === filmWasVisible) {
        return;
    }
    filmWasVisible = filmIsVisible;

    if (!filmIsVisible) {
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement && primaryFilm.player.contains(activeElement)) {
            activeElement.blur();
        }
    }

    if (filmIsVisible && !filmAutoplayAttempted) {
        if (!filmQuizPassed) {
            return;
        }
        filmAutoplayAttempted = true;
        if (!primaryFilm.cover.hidden) {
            openFilmPlayer(primaryFilm, false, true);
        }
        return;
    }

    if (filmIsVisible && filmToResume) {
        const film = filmToResume;
        filmToResume = null;
        film.video.dataset.autoplayAttempt = "true";
        const playButton = film.player.querySelector(".player-play");
        if (!(playButton instanceof HTMLButtonElement)) {
            throw new Error("The film player play button is missing.");
        }
        playButton.click();
    } else if (!filmIsVisible) {
        const playingFilm = filmFrames.find((film) => film.configured && !film.video.paused);
        if (playingFilm) {
            filmToResume = playingFilm;
            playingFilm.video.pause();
        }
    }
}

if ("IntersectionObserver" in window) {
    const filmObserver = new IntersectionObserver(
        (entries) => {
            const entry = entries.find((item) => item.target === filmScene);
            if (entry) {
                updateFilmVisibility(entry.isIntersecting && entry.intersectionRatio >= 0.5);
            }
        },
        { threshold: 0.5 }
    );
    filmObserver.observe(filmScene);
} else {
    function checkFilmVisibility() {
        const bounds = filmScene.getBoundingClientRect();
        const visibleWidth = Math.max(0, Math.min(bounds.right, window.innerWidth) - Math.max(bounds.left, 0));
        const visibleHeight = Math.max(0, Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, 0));
        const visibleRatio = bounds.width && bounds.height
            ? (visibleWidth * visibleHeight) / (bounds.width * bounds.height)
            : 0;
        updateFilmVisibility(visibleRatio >= 0.5);
    }

    window.addEventListener("scroll", checkFilmVisibility, { passive: true });
    window.addEventListener("resize", checkFilmVisibility, { passive: true });
    checkFilmVisibility();
}
