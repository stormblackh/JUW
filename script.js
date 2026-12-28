/* ============================================================
   Halaman kunci (kode sandi) — UBAH KODE DI SINI.
   - Biarkan kosong ("")       : semua 4 digit diterima.
   - Isi 4 digit, mis. "2411"  : hanya kode itu yang membuka.
   Petunjuk untuk tamu (saat ini "the groom's birthday")
   ditulis di index.html pada elemen .lock-hint.
   ============================================================ */
const PASSCODE = "2411";

/* ============================================================
   QUIZ SEBELUM MENONTON FILM — ubah teksnya sesukamu.
   Daftar soal (boleh ditambah/dikurangi), tiap soal punya:
   - question    : pertanyaan yang harus dijawab dulu.
   - options     : pilihan jawaban (minimal 2, urutan diacak otomatis).
   - answerIndex : urutan jawaban yang benar (0 = pilihan pertama).
   - hint        : bantuan yang muncul kalau jawabannya salah (opsional).
   Soal yang belum lengkap (options masih kosong) otomatis dilewati
   dulu — lengkapi kapan saja, begitu valid soalnya langsung ikut
   tampil. Kalau SEMUA soal kosong, film langsung bisa diputar
   tanpa quiz. Link film di gallery-media.js belum diisi pun
   quiz tetap tampil menutupi section "A Note from Us" dulu.
   ============================================================ */
const FILM_QUIZZES = [
    {
        question: "How many siblings does the groom have?",
        options: ["6", "7", "8", "10"],
        answerIndex: 2,
        hint: "Belum tepat — coba hitung ulang pas family gathering.",
    },
    {
        question: "When is the bride's birthday?",
        options: ["25-04-1995", "24-04-1995", "24-05-1995", "25-05-1995"],
        answerIndex: 2,
        hint: "Dikit lagi — cek ulang tanggal sama bulannya.",
    },
    {
        question: "What is the groom's fav clothing brand?",
        options: ["Yonex", "Adidas", "Nike", "Puma"],
        answerIndex: 0,
        hint: "Bukan — kayaknya yang satu ini biasa dipakai main raket.",
    },
    {
        question: "What is the bride's last name?",
        options: ["Christine", "Kristin", "Christin", "Kirsten"],
        answerIndex: 1,
        hint: "Dikit lagi — cek lagi ejaannya.",
    },
    {
        question: "Who is your fav niece/nephew? (very obvious)",
        options: ["Me (Joyce)", "Phing Yi", "Velix", "Jessica"],
        answerIndex: 0,
        hint: "Ya iyalah — nggak usah mikir lama-lama.",
    },
];
window.FILM_QUIZZES = FILM_QUIZZES;

const pageScrollbar = document.querySelector(".page-scrollbar");
const pageScrollbarThumb = pageScrollbar?.querySelector(".page-scrollbar-thumb");
const pageScenes = Array.from(document.querySelectorAll(".scene"));
let isArrowSectionScrollActive = false;
let arrowSectionScrollTimer = 0;
let arrowSectionScrollStart = 0;
let arrowSectionScrollTarget = 0;
let arrowSectionScrollMoved = false;
/* Tekanan panah cepat berturut-turut: tekanan yang datang selagi
   animasi masih berjalan TIDAK dibuang — masuk antrean langkah
   berikutnya, lalu dijalankan begitu animasi selesai. Jadi
   menekan panah dua kali dengan cepat = maju dua section dengan
   mulus satu-satu, tidak ada tekanan yang "nyangkut" dan membuat
   navigasi berhenti. */
const ARROW_STEP_DEBOUNCE_MS = 140;
let arrowStepCooldownUntil = 0;
let arrowPendingQueue = [];
let arrowPendingTimer = 0;

function handleActiveVideoSpace(event) {
    if (
        (event.code !== "Space" && event.key !== " ") ||
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented
    ) {
        return;
    }

    const target = event.target;
    const isTextEntry = target instanceof HTMLElement && (
        target.closest("textarea, select, [contenteditable='true']") !== null ||
        (target instanceof HTMLInputElement &&
            !["button", "submit", "reset", "checkbox", "radio", "range"].includes(target.type))
    );
    if (isTextEntry) {
        return;
    }

    const playingVideo = Array.from(
        document.querySelectorAll(".custom-video-player video")
    ).find((video) => video instanceof HTMLVideoElement && !video.paused);
    if (!(playingVideo instanceof HTMLVideoElement)) {
        return;
    }

    const activePlayer = playingVideo.closest(".custom-video-player");
    if (!(activePlayer instanceof HTMLElement)) {
        throw new Error("The playing video player is missing.");
    }

    const focusedPlayer = target instanceof Element
        ? target.closest(".custom-video-player")
        : null;
    if (focusedPlayer === activePlayer) {
        return;
    }

    const playButton = activePlayer.querySelector(".player-play");
    if (!(playButton instanceof HTMLButtonElement)) {
        throw new Error("The playing video control is missing.");
    }

    event.preventDefault();
    event.stopPropagation();
    activePlayer.focus({ preventScroll: true });
    playButton.click();
}

function getClosestSceneIndex() {
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    pageScenes.forEach((scene, index) => {
        const distance = Math.abs(scene.getBoundingClientRect().top);
        if (distance < closestDistance) {
            closestDistance = distance;
            closestIndex = index;
        }
    });

    return closestIndex;
}

function startArrowSectionMove(direction) {
    const currentIndex = getClosestSceneIndex();
    const targetScene = pageScenes[currentIndex + direction];
    if (!targetScene) {
        return false;
    }

    const targetScroll = Math.max(
        0,
        Math.min(
            document.documentElement.scrollHeight - window.innerHeight,
            window.scrollY + targetScene.getBoundingClientRect().top
        )
    );
    if (Math.abs(targetScroll - window.scrollY) < 1) {
        return false;
    }

    isArrowSectionScrollActive = true;
    arrowSectionScrollStart = window.scrollY;
    arrowSectionScrollTarget = targetScroll;
    arrowSectionScrollMoved = false;
    window.scrollTo({ top: targetScroll, behavior: "smooth" });
    return true;
}

function retryArrowSectionMove() {
    window.clearTimeout(arrowSectionScrollTimer);
    arrowSectionScrollTimer = window.setTimeout(() => {
        if (!isArrowSectionScrollActive) {
            return;
        }

        if (Math.abs(window.scrollY - arrowSectionScrollTarget) < 1) {
            continueArrowSectionMoves();
            return;
        }

        arrowSectionScrollStart = window.scrollY;
        arrowSectionScrollMoved = false;
        window.scrollTo({ top: arrowSectionScrollTarget, behavior: "smooth" });
    }, 200);
}

function continueArrowSectionMoves() {
    if (!isArrowSectionScrollActive) {
        return;
    }

    if (
        !arrowSectionScrollMoved &&
        Math.abs(window.scrollY - arrowSectionScrollStart) < 1 &&
        Math.abs(window.scrollY - arrowSectionScrollTarget) >= 1
    ) {
        retryArrowSectionMove();
        return;
    }

    if (Math.abs(window.scrollY - arrowSectionScrollTarget) >= 1) {
        window.clearTimeout(arrowSectionScrollTimer);
        arrowSectionScrollStart = window.scrollY;
        arrowSectionScrollMoved = false;
        window.scrollTo({ top: arrowSectionScrollTarget, behavior: "smooth" });
        return;
    }

    window.clearTimeout(arrowSectionScrollTimer);
    isArrowSectionScrollActive = false;
    runPendingArrowSectionMove();
}

function runPendingArrowSectionMove() {
    if (isArrowSectionScrollActive || !arrowPendingQueue.length) {
        return;
    }

    window.clearTimeout(arrowPendingTimer);

    while (arrowPendingQueue.length) {
        const direction = arrowPendingQueue.shift();
        if (startArrowSectionMove(direction)) {
            arrowStepCooldownUntil = performance.now() + ARROW_STEP_DEBOUNCE_MS;
            return;
        }
        /* Sudut batas (section terakhir/pertama): langkah itu tidak
           valid — buang dan coba niat berikutnya di antrean. */
    }
}

function queueArrowSectionMove(direction) {
    /* Antrean dibatasi supaya tekanan yang menumpuk tak lari
       keterlaluan; maksimal 8 langkah tertunda. */
    if (arrowPendingQueue.length < 8) {
        arrowPendingQueue.push(direction);
    }
}

function requestArrowSectionMove(direction) {
    const now = performance.now();

    if (isArrowSectionScrollActive) {
        /* Animasi masih berjalan: simpan tekanan ini sebagai langkah
           berikutnya, jangan dibuang. */
        queueArrowSectionMove(direction);
        return;
    }

    if (now < arrowStepCooldownUntil) {
        queueArrowSectionMove(direction);
        window.clearTimeout(arrowPendingTimer);
        arrowPendingTimer = window.setTimeout(
            runPendingArrowSectionMove,
            Math.max(0, arrowStepCooldownUntil - now)
        );
        return;
    }

    if (startArrowSectionMove(direction)) {
        arrowStepCooldownUntil = now + ARROW_STEP_DEBOUNCE_MS;
    }
}

function handlePageArrowNavigation(event) {
    if (
        (event.key !== "ArrowUp" && event.key !== "ArrowDown") ||
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented
    ) {
        return;
    }

    /* Jangan gulir latar saat ada dialog terbuka (kunci, surat, viewer). */
    if (document.querySelector("dialog[open]")) {
        return;
    }

    const target = event.target;
    if (
        target instanceof HTMLElement &&
        target.closest("a, button, input, select, textarea, [contenteditable='true'], [data-custom-player]")
    ) {
        return;
    }

    event.preventDefault();
    requestArrowSectionMove(event.key === "ArrowDown" ? 1 : -1);
}

document.addEventListener("keydown", handleActiveVideoSpace, true);
document.addEventListener("keydown", handlePageArrowNavigation);
document.addEventListener("scrollend", continueArrowSectionMoves, { passive: true });

/* Panah kiri/kanan GLOBAL untuk carousel "A Note from Us": hanya
   berlaku saat section film terlihat & fokus tidak di pemutar video
   (pemutar memakai panah kiri/kanan untuk seek). */
(function setupFilmCarouselKeys() {
    const filmScene = document.querySelector(".film-scene");
    if (!filmScene) {
        return;
    }
    let filmVisible = false;
    if ("IntersectionObserver" in window) {
        new IntersectionObserver((entries) => {
            filmVisible = entries.some((entry) => entry.target === filmScene && entry.isIntersecting);
        }, { threshold: 0.35 }).observe(filmScene);
    }
    document.addEventListener("keydown", (event) => {
        if ((event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
            event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
            event.defaultPrevented || !filmVisible) {
            return;
        }
        const target = event.target;
        if (target instanceof HTMLElement &&
            target.closest("input, select, textarea, [contenteditable='true'], [data-custom-player], .film-nav")) {
            return;
        }
        if (document.querySelector("dialog[open]")) {
            return;
        }
        event.preventDefault();
        const carouselApi = window.filmCarousel;
        if (carouselApi && typeof carouselApi.step === "function") {
            carouselApi.step(event.key === "ArrowRight" ? 1 : -1, { fromKeyboard: true });
        }
    });
})();

/* Tautan "Scroll" pembuka: bukan lompatan instan — pakai jalur yang
   sama dengan panah keyboard (animasi halus + penolakan klik kedua
   yang cepat lewat jeda). */
(function setupScrollCue() {
    const cue = document.querySelector(".scroll-cue");
    if (!(cue instanceof HTMLAnchorElement)) {
        return;
    }
    cue.addEventListener("click", (event) => {
        event.preventDefault();
        requestArrowSectionMove(1);
    });
})();
window.addEventListener(
    "scroll",
    () => {
        if (!isArrowSectionScrollActive) {
            return;
        }

        if (Math.abs(window.scrollY - arrowSectionScrollStart) >= 1) {
            arrowSectionScrollMoved = true;
        }
        if ("onscrollend" in document) {
            return;
        }

        window.clearTimeout(arrowSectionScrollTimer);
        arrowSectionScrollTimer = window.setTimeout(continueArrowSectionMoves, 180);
    },
    { passive: true }
);

if (pageScrollbar instanceof HTMLElement && pageScrollbarThumb instanceof HTMLElement) {
    let dragStartY = 0;
    let dragStartScroll = 0;

    function getPageScrollRange() {
        return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function updatePageScrollbar() {
        const viewportHeight = window.innerHeight;
        const scrollRange = getPageScrollRange();
        const scrollHeight = document.documentElement.scrollHeight;
        const thumbHeight = Math.min(
            viewportHeight,
            Math.max(42, (viewportHeight * viewportHeight) / scrollHeight)
        );
        const thumbRange = Math.max(0, viewportHeight - thumbHeight);
        const scrollProgress = scrollRange ? window.scrollY / scrollRange : 0;

        pageScrollbar.hidden = scrollRange === 0;
        pageScrollbarThumb.style.height = `${thumbHeight}px`;
        pageScrollbarThumb.style.transform = `translateY(${thumbRange * scrollProgress}px`;
        pageScrollbar.setAttribute("aria-valuenow", String(Math.round(scrollProgress * 100)));
    }

    function scrollToThumbPosition(clientY) {
        const thumbRange = pageScrollbar.clientHeight - pageScrollbarThumb.offsetHeight;
        const scrollRange = getPageScrollRange();
        if (thumbRange <= 0 || scrollRange <= 0) {
            return;
        }

        const thumbTop = Math.max(
            0,
            Math.min(thumbRange, clientY - pageScrollbarThumb.offsetHeight / 2)
        );

        window.scrollTo(0, (thumbTop / thumbRange) * scrollRange);
    }

    pageScrollbar.addEventListener("pointerdown", (event) => {
        if (event.target !== pageScrollbar) {
            return;
        }

        event.preventDefault();
        scrollToThumbPosition(event.clientY);
    });

    pageScrollbarThumb.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        dragStartY = event.clientY;
        dragStartScroll = window.scrollY;
        pageScrollbarThumb.setPointerCapture(event.pointerId);
        pageScrollbar.classList.add("is-dragging");
    });

    pageScrollbarThumb.addEventListener("pointermove", (event) => {
        if (!pageScrollbarThumb.hasPointerCapture(event.pointerId)) {
            return;
        }

        const thumbRange = pageScrollbar.clientHeight - pageScrollbarThumb.offsetHeight;
        const scrollRange = getPageScrollRange();
        if (thumbRange > 0) {
            window.scrollTo(0, dragStartScroll + ((event.clientY - dragStartY) / thumbRange) * scrollRange);
        }
    });

    function stopDragging(event) {
        if (pageScrollbarThumb.hasPointerCapture(event.pointerId)) {
            pageScrollbarThumb.releasePointerCapture(event.pointerId);
        }
        pageScrollbar.classList.remove("is-dragging");
    }

    pageScrollbarThumb.addEventListener("pointerup", stopDragging);
    pageScrollbarThumb.addEventListener("pointercancel", stopDragging);

    pageScrollbar.addEventListener("keydown", (event) => {
        const pageStep = window.innerHeight * 0.9;
        const scrollRange = getPageScrollRange();
        let targetScroll;

        switch (event.key) {
            case "ArrowUp":
                event.preventDefault();
                event.stopPropagation();
                requestArrowSectionMove(-1);
                return;
            case "ArrowDown":
                event.preventDefault();
                event.stopPropagation();
                requestArrowSectionMove(1);
                return;
            case "PageUp":
                targetScroll = window.scrollY - pageStep;
                break;
            case "PageDown":
                targetScroll = window.scrollY + pageStep;
                break;
            case "Home":
                targetScroll = 0;
                break;
            case "End":
                targetScroll = scrollRange;
                break;
            default:
                return;
        }

        event.preventDefault();
        window.scrollTo(0, targetScroll);
    });

    window.addEventListener("scroll", updatePageScrollbar, { passive: true });
    window.addEventListener("resize", updatePageScrollbar, { passive: true });
    window.addEventListener("load", updatePageScrollbar, { once: true });

    if ("ResizeObserver" in window) {
        new ResizeObserver(updatePageScrollbar).observe(document.body);
    }

    updatePageScrollbar();
    document.documentElement.classList.add("has-overlay-scrollbar");
}

/* ===== HALAMAN KUNCI: sandi 4 digit, keypad bulat, keyboard
   fisik juga bisa (angka, Backspace, Enter lewat auto-kirim). ===== */

const lockDialog = document.querySelector("#site-lock");
const lockScene = document.querySelector(".lock-scene");
const heroScene = document.querySelector(".hero-scene");

if (lockDialog instanceof HTMLDialogElement && heroScene instanceof HTMLElement) {
    if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
    }
    if (window.location.hash) {
        window.history.replaceState(
            null,
            "",
            `${window.location.pathname}${window.location.search}`
        );
    }

    const lockPhoto = lockDialog.querySelector(".lock-photo");
    if (
        lockPhoto instanceof HTMLImageElement &&
        typeof window.galleryMedia?.lockBackground === "string" &&
        window.galleryMedia.lockBackground
    ) {
        lockPhoto.src = window.galleryMedia.lockBackground;
        lockPhoto.hidden = false;
    }

    lockDialog.showModal();
    /* Kunci gulir: selama halaman sandi terbuka, latar belakang
       tidak boleh bisa discroll (dialog modal tidak mengunci
       scroll sendiri) — kelas CSS + PENJARA EVENT: roda mouse,
       usapan sentuh, dan tombol gulir keyboard semua ditolak
       sampai halaman kunci ditutup. */
    document.documentElement.classList.add("is-locked");
    window.scrollTo({ top: 0, behavior: "instant" });
    lockDialog.focus({ preventScroll: true });

    const jailScrollKeys = new Set([
        "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar",
    ]);
    const jailWheel = (event) => event.preventDefault();
    const jailTouchMove = (event) => event.preventDefault();
    const jailKeyDown = (event) => {
        if (jailScrollKeys.has(event.key) && !event.altKey && !event.ctrlKey && !event.metaKey) {
            event.preventDefault();
        }
    };
    const engageScrollJail = () => {
        document.addEventListener("wheel", jailWheel, { passive: false });
        document.addEventListener("touchmove", jailTouchMove, { passive: false });
        document.addEventListener("keydown", jailKeyDown, true);
    };
    const releaseScrollJail = () => {
        document.removeEventListener("wheel", jailWheel);
        document.removeEventListener("touchmove", jailTouchMove);
        document.removeEventListener("keydown", jailKeyDown, true);
    };
    engageScrollJail();

    const lockDots = Array.from(lockDialog.querySelectorAll(".lock-dot"));
    const lockNote = lockDialog.querySelector(".lock-note");
    const lockKeys = Array.from(lockDialog.querySelectorAll(".lock-key"));
    const lockDigits = [];
    let lockState = "input";
    let lockResetTimer = 0;
    let lockCloseTimer = 0;

    const renderLock = () => {
        lockDots.forEach((dot, index) => {
            dot.classList.toggle("is-filled", index < lockDigits.length);
        });
    };

    const closeLock = () => {
        releaseScrollJail();
        document.documentElement.classList.remove("is-locked");
        if (lockDialog.open) {
            lockDialog.close();
        }
    };

    const finishUnlock = () => {
        lockScene?.classList.add("is-unlocked");
        // Musik latar (modul di bawah) menunggu sinyal ini.
        document.dispatchEvent(new CustomEvent("site:unlocked"));
        window.setTimeout(() => {
            lockDialog.classList.add("is-closing");
        }, 380);
        lockCloseTimer = window.setTimeout(closeLock, 950);
    };

    const submitLock = () => {
        const target = typeof PASSCODE === "string" ? PASSCODE.trim() : "";
        const entered = lockDigits.join("");

        if (target === "" || entered === target) {
            lockState = "done";
            finishUnlock();
            return;
        }

        lockState = "error";
        if (lockNote instanceof HTMLElement) {
            lockNote.textContent = "Kode belum tepat — coba lagi.";
        }
        lockScene?.classList.add("is-error");

        window.clearTimeout(lockResetTimer);
        lockResetTimer = window.setTimeout(() => {
            lockScene?.classList.remove("is-error");
            lockDigits.length = 0;
            renderLock();
            if (lockNote instanceof HTMLElement) {
                lockNote.textContent = "";
            }
            lockState = "input";
        }, 750);
    };

    const pressLockKey = (key) => {
        if (lockState !== "input") {
            return;
        }

        if (key === "back") {
            lockDigits.pop();
            renderLock();
            return;
        }

        if (key === "clear") {
            lockDigits.length = 0;
            renderLock();
            return;
        }

        if (/^[0-9]$/.test(key) && lockDigits.length < 4) {
            lockDigits.push(key);
            renderLock();
            if (lockDigits.length === 4) {
                lockState = "checking";
                window.setTimeout(submitLock, 240);
            }
        }
    };

    lockKeys.forEach((key) => {
        key.addEventListener("click", () => pressLockKey(key.dataset.key || ""));
    });

    document.addEventListener("keydown", (event) => {
        if (!lockDialog.open || event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }

        if (event.key === "Escape") {
            event.preventDefault();
            return;
        }

        if (/^[0-9]$/.test(event.key)) {
            event.preventDefault();
            pressLockKey(event.key);
            return;
        }

        if (event.key === "Backspace" || event.key === "*") {
            event.preventDefault();
            pressLockKey("back");
            return;
        }

        if (event.key === "#") {
            event.preventDefault();
            pressLockKey("clear");
        }
    });

    /* Dialog kunci tidak boleh ditutup paksa (Esc). */
    lockDialog.addEventListener("cancel", (event) => event.preventDefault());

    lockDialog.addEventListener("close", () => {
        document.documentElement.classList.remove("is-locked");
        window.scrollTo({ top: 0, behavior: "instant" });
        heroScene.classList.add("is-active");
        window.requestAnimationFrame(() => {
            window.scrollTo({ top: 0, behavior: "instant" });
        });
    });

    lockDialog.addEventListener("transitionend", (event) => {
        if (
            event.target === lockDialog &&
            event.propertyName === "opacity" &&
            lockDialog.classList.contains("is-closing")
        ) {
            window.clearTimeout(lockCloseTimer);
            closeLock();
        }
    });
}

/* ===== Amplop surat: animasi membuka + dialog surat ===== */

const messageEnvelope = document.querySelector(".message-envelope");
const messageStage = document.querySelector(".message-stage");
const friendLetterDialog = document.querySelector("#friend-letter-dialog");
const friendLetterClose = friendLetterDialog?.querySelector(".friend-letter-close");

if (
    messageEnvelope instanceof HTMLButtonElement &&
    friendLetterDialog instanceof HTMLDialogElement &&
    friendLetterClose instanceof HTMLButtonElement
) {
    let letterOpening = false;

    messageEnvelope.addEventListener("click", () => {
        if (letterOpening || friendLetterDialog.open) {
            return;
        }

        letterOpening = true;
        messageEnvelope.setAttribute("aria-expanded", "true");
        messageStage?.classList.add("is-opening");

        window.setTimeout(() => {
            friendLetterDialog.showModal();
        }, 760);
    });

    friendLetterClose.addEventListener("click", () => friendLetterDialog.close());

    friendLetterDialog.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            event.preventDefault();
            friendLetterDialog.close();
        }
    });

    friendLetterDialog.addEventListener("click", (event) => {
        if (event.target === friendLetterDialog) {
            friendLetterDialog.close();
        }
    });

    friendLetterDialog.addEventListener("close", () => {
        messageStage?.classList.remove("is-opening");
        messageEnvelope.setAttribute("aria-expanded", "false");
        letterOpening = false;
        messageEnvelope.focus();
    });
}

/* ===== Data media: galeri boleh kosong — situs tetap jalan
   dengan slot pengisian yang rapi. ===== */

const galleryMedia = window.galleryMedia || {};
const photos = Array.isArray(galleryMedia.photos) ? galleryMedia.photos : [];
const videos = Array.isArray(galleryMedia.videos) ? galleryMedia.videos : [];
const photoGrid = document.querySelector(".gallery-grid");
const videoGrid = document.querySelector(".video-grid");

if (!(photoGrid instanceof HTMLElement)) {
    throw new Error("The photo gallery container is missing.");
}

/* Kipas polaroid pembuka: 3 foto pertama mengisi slot; slot yang
   kosong menampilkan papan contoh bergaris putus-putus. */
const heroSlots = Array.from(document.querySelectorAll(".hero-photo"));

photos.slice(0, 3).forEach((photo, index) => {
    const slot = heroSlots[index];
    if (!(slot instanceof HTMLElement)) {
        return;
    }

    const frame = slot.querySelector(".hero-photo-frame");
    if (frame) {
        frame.remove();
    }

    const image = document.createElement("img");
    image.crossOrigin = "anonymous";
    image.src = photo.src;
    image.alt = "";
    image.loading = "eager";
    image.decoding = "async";
    slot.prepend(image);
});

/* Jaringan tersendat sesaat (mis. limit lh3 sesaat): foto yang
   gagal dimuat otomatis dicoba sekali lagi dengan lebar foto
   yang sedikit berbeda (URL berbeda = cache baru), supaya tidak
   nyangkut sebagai ikon rusak di galeri/pembuka/conveyor. */
const retryFailedImagesOnce = () => {
    const retried = new WeakSet();
    document.addEventListener("error", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLImageElement) || retried.has(target)) {
            return;
        }
        const src = target.currentSrc || target.src;
        if (typeof src !== "string" || !src.includes("googleusercontent.com")) {
            return;
        }
        retried.add(target);
        window.setTimeout(() => {
            const retry = src.replace(/=w(\d+)/, (match, width) =>
                `=w${Math.max(320, Number(width) - 40)}`);
            if (retry !== src) {
                target.src = retry;
            }
        }, 1600);
    }, true);
};
retryFailedImagesOnce();

/* Latar lembut section pembuka: foto "BG First" dari Drive,
   diburamkan dan ditutup kalkir kertas supaya tipografi tetap
   nyaman dibaca. Kosong = kertas polos. */
const heroBackground = typeof galleryMedia.heroBackground === "string" ? galleryMedia.heroBackground : "";
if (heroBackground && heroScene instanceof HTMLElement) {
    const heroBg = document.createElement("div");
    heroBg.className = "hero-bg-photo";
    heroBg.setAttribute("aria-hidden", "true");
    heroBg.style.backgroundImage = `url("${heroBackground}")`;
    heroScene.prepend(heroBg);
}

/* Bingkai "acak-acak": kemiringan tiap bingkai diundi sekali saat
   kartunya dibuat, lalu disimpan di dataset supaya hasilnya stabil
   saat window di-resize. Kursor menyentuh bingkainya, bingkai
   diluruskan sebentar biar fotonya gampang dilihat. */
function applyPlayfulTilt(element, maxDeg, minDeg = 0.8) {
    const roll = Math.random() * 2 - 1;
    const direction = roll < 0 ? -1 : 1;
    const tilt = Math.max(
        -maxDeg,
        Math.min(maxDeg, Math.round(direction * (minDeg + Math.abs(roll) ** 1.2 * (maxDeg - minDeg)) * 100) / 100)
    );
    element.dataset.tilt = String(tilt);
    element.style.setProperty("--tilt", `${tilt}deg`);
    element.addEventListener("pointerenter", () => {
        element.style.setProperty("--tilt", "0deg");
    });
    element.addEventListener("pointerleave", () => {
        element.style.setProperty("--tilt", `${tilt}deg`);
    });
}

/* ==== Papan contoh galeri (pratinjau) =========================
   Muncul hanya kalau photoEntries di gallery-media.js masih
   kosong: polaroid-polaroid contoh dengan rasio acak supaya
   bentuk tata letak acaknya sudah kelihatan sekarang. Begitu
   foto asli diisi, papan ini otomatis hilang. */
const previewPhotoAspects = [
    4 / 3, 3 / 4, 1, 4 / 5, 3 / 2, 2 / 3, 16 / 9, 4 / 3,
    5 / 4, 3 / 4, 1, 4 / 5, 2 / 3, 3 / 2, 4 / 3, 3 / 4,
];
const previewPalettes = [
    ["#dfe0d0", "#a9b89b"], ["#e9e8db", "#c3ae7d"], ["#d8dfd2", "#7f9073"],
    ["#e6e3d3", "#3d6e6a"], ["#dfe0d0", "#c3ae7d"], ["#e3e6da", "#7f9073"],
];

function makePreviewPhotoSvg(index, aspect) {
    const width = 640;
    const height = Math.max(360, Math.round(width / aspect));
    const [base, accent] = previewPalettes[index % previewPalettes.length];
    const number = String(index + 1).padStart(2, "0");
    const hillY = Math.round(height * 0.72);
    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${base}"/>
    <stop offset="1" stop-color="${accent}" stop-opacity="0.55"/>
  </linearGradient></defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  <circle cx="${92 + (index % 5) * 28}" cy="84" r="32" fill="rgba(246,245,236,0.82)"/>
  <path d="M36 ${height - 48} L142 ${hillY - 60} L238 ${height - 96} L336 ${hillY - 10} L604 ${height - 64}" fill="none" stroke="rgba(51,82,63,0.38)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="50%" y="46%" text-anchor="middle" dominant-baseline="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="${Math.round(height * 0.26)}" fill="rgba(39,68,50,0.5)">${number}</text>
  <text x="50%" y="${height - 34}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="22" letter-spacing="5" fill="rgba(39,68,50,0.72)">SLOT FOTO</text>
</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildPreviewGallery(grid) {
    grid.querySelector(".media-empty")?.remove();

    const note = document.createElement("p");
    note.className = "gallery-preview-note";
    note.innerHTML = "Pratinjau tata letak — foto aslinya diisi di <code>gallery-media.js</code> bagian <code>photoEntries</code>, papan contoh ini otomatis keganti sendiri.";
    grid.before(note);

    previewPhotoAspects.forEach((aspect, index) => {
        const frame = document.createElement("div");
        frame.className = "photo-space is-preview";
        frame.dataset.aspect = String(aspect);
        frame.dataset.mosaicSeed = String(Math.random());
        frame.setAttribute("aria-hidden", "true");

        applyPlayfulTilt(frame, 4.4, 2.2);

        const image = document.createElement("img");
        image.src = makePreviewPhotoSvg(index, aspect);
        image.alt = "";
        image.decoding = "async";
        frame.append(image);
        grid.append(frame);
    });
}

/* Galeri foto: dinding "seni kaca". Urutan foto diundi setiap
   halaman dibuka (tata letak acak tiap kunjungan), tiap foto jadi
   ubin dengan LEBAR BERAGAM — foto portrait menyempit, landscape
   lebar, kadang muncul ubin jendela besar. Ubin saling mengunci
   seperti puzzle, bukan kolom. */
if (photos.length) {
    photoGrid.querySelector(".media-empty")?.remove();

    const galleryOrder = photos.map((_, index) => index);
    for (let i = galleryOrder.length - 1; i > 0; i -= 1) {
        const swap = Math.floor(Math.random() * (i + 1));
        [galleryOrder[i], galleryOrder[swap]] = [galleryOrder[swap], galleryOrder[i]];
    }

    galleryOrder.forEach((photoIndex) => {
        const photo = photos[photoIndex];
        const button = document.createElement("button");
        button.className = "photo-space has-photo";
        button.type = "button";
        button.dataset.mediaKind = "photo";
        button.dataset.mediaSrc = photo.src;
        button.dataset.aspect = String(photo.width / photo.height);
        button.dataset.mosaicSeed = String(Math.random());
        button.setAttribute("aria-label", `Perbesar ${photo.alt}`);

        /* Kemiringan acak per ubin (diundi sekali, stabil saat
           resize, diluruskan saat disentuh kursor): inilah yang
           menutup jahitan jadi tak pernah lurus dan memberi rupa
           "foto yang ditumpuk di dinding". */
        const narrow = window.matchMedia("(max-width: 700px)").matches;
        const tiltMax = photo.width >= photo.height * 1.2 ? (narrow ? 4.2 : 3.6)
            : photo.width >= photo.height * 0.85 ? (narrow ? 5.2 : 4.6)
            : (narrow ? 6.4 : 5.6);
        const tiltMin = photo.width >= photo.height * 1.2 ? 1.8
            : photo.width >= photo.height * 0.85 ? 2.2
            : 2.6;
        applyPlayfulTilt(button, tiltMax, tiltMin);

        const image = document.createElement("img");
        image.crossOrigin = "anonymous";
        image.src = photo.src;
        image.alt = "";
        image.width = photo.width;
        image.height = photo.height;
        image.loading = "lazy";
        image.decoding = "async";
        button.append(image);
        photoGrid.append(button);
    });
} else {
    buildPreviewGallery(photoGrid);
}

/* Galeri video kartu poster sudah tidak dipakai (tab Video di-
   hapus); blok ini tetap aman kalau suatu saat .video-grid di-
   tambahkan lagi. */
if (videos.length && videoGrid instanceof HTMLElement) {
    videoGrid.querySelector(".media-empty")?.remove();

    videos.forEach((video) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "video-card";
        card.dataset.mediaKind = "video";
        card.dataset.mediaSrc = video.src;
        if (video.poster) {
            card.dataset.mediaPoster = video.poster;
        }
        card.setAttribute("aria-label", video.label);

        if (video.poster) {
            const poster = document.createElement("img");
            poster.src = video.poster;
            poster.alt = "";
            poster.loading = "lazy";
            poster.decoding = "async";
            card.append(poster);
        }

        const playMark = document.createElement("span");
        playMark.className = "video-card-play";
        card.append(playMark);
        /* Kartu video ikut miring dikit — satu tema sama polaroid galeri. */
        applyPlayfulTilt(card, 2.4);
        videoGrid.append(card);
    });
}

/* Tata letak "dinding kaca seni": skyline KONTINU dengan lebar ubin
   BERAGAM. Tiap foto mendapat lebar diundikan dari rasionya
   (portrait sempit, landscape lebar, kadang ubin jendela besar
   yang melintasi separuh papan), lalu ditaruh pada titik skyline
   terendah — lebar & posisinya nilainya kontinu (bukan grid),
   jadi tepi ubin hampir mustahil berbagi posisi: tidak ada garis
   kolom lurus, ubin saling mengunci seperti puzzle. Dua pass
   perataan (geometri eksak, anti-timpa) kemudian menutup kantong
   kecil dan meratakan dasar papan. Hasil: dinding yang
   benar-benar acak tapi padat & hemat ruang. Seed per ubin
   diundi sekali saat kartu dibuat (dataset.mosaicSeed) supaya
   resize tidak me-reundi tata letak. */
function layoutGalleryMosaic() {
    const items = Array.from(photoGrid.children).filter((item) =>
        item.classList.contains("photo-space")
    );
    if (!items.length || !photoGrid.clientWidth) {
        return;
    }

    /* Kelas is-masonry memberi padding sisi 12px sebagai ruang
       napas bayangan ubin di tepi panel. */
    photoGrid.classList.add("is-masonry");

    const isCompact = window.matchMedia("(max-width: 700px)").matches;
    const gap = isCompact ? 7 : 10;
    const boardWidth = Math.max(150, photoGrid.clientWidth - 24);

    /* Grid satuan halus: satuan tempat "kolom" maya yang bisa
       dilintasi ubin selebar apa pun — foto lebar melintasi
       banyak satuan (ambil ruang "kolom lain"), foto portrait
       menyempit. */
    const units = isCompact
        ? Math.max(8, Math.min(18, Math.round(boardWidth / 22)))
        : Math.max(14, Math.min(28, Math.round(boardWidth / 46)));
    const unitW = boardWidth / units;

    /* Rentang lebar ubin (piksel) menurut rasio foto & layar. */
    const widthRange = (aspect) => {
        if (isCompact) {
            if (aspect < 0.85) { return [72, 128]; }
            if (aspect < 1.3) { return [88, 150]; }
            if (aspect < 1.7) { return [104, 185]; }
            return [124, 210];
        }
        if (aspect < 0.85) { return [130, 240]; }
        if (aspect < 1.3) { return [170, 300]; }
        if (aspect < 1.7) { return [210, 380]; }
        return [260, 460];
    };

    const heights = new Array(units).fill(0);
    const placements = [];
    let lastXStart = -1;
    let lastXEnd = -1;

    items.forEach((item) => {
        const aspect = Math.max(0.45, Math.min(3.2, Number.parseFloat(item.dataset.aspect) || 1));
        const seed = Number.parseFloat(item.dataset.mosaicSeed) || Math.random();
        item.dataset.mosaicSeed = String(seed);
        const spanRoll = (seed * 7.31) % 1;
        const pickRoll = (seed * 3.77 + 0.5) % 1;
        const featureRoll = (seed * 5.13 + 0.25) % 1;

        /* Lebar dalam satuan: dasar dari rasio, diundi dengan bias
           ke arah sempit — hemat ruang tapi beragam. Foto lebar
           punya kesempatan kecil jadi "ubin jendela besar" yang
           melintasi ~60% papan. */
        let [minPx, maxPx] = widthRange(aspect);
        if (featureRoll < (aspect >= 1.3 ? 0.12 : 0.04)) {
            maxPx = Math.max(maxPx, boardWidth * 0.45);
        }
        /* Ponsel: "ubin jendela" lebar hampir sepapan muncul lebih
           sering — variasi ukuran di layar sempit tetap terasa. */
        if (isCompact && aspect >= 1.2 && featureRoll > 0.86) {
            maxPx = Math.max(maxPx, boardWidth * 0.82);
        }
        /* Ubin mungil pengisi: celah sempit antar ubin besar lebih
           sering ketutup, tekstur dinding lebih kaya. */
        const tinyRoll = (seed * 8.53 + 0.15) % 1;
        if (tinyRoll < 0.18) {
            minPx = isCompact ? 56 : 92;
            maxPx = isCompact ? 82 : 132;
        }
        const lo = Math.max(2, Math.ceil(minPx / unitW));
        let hi = Math.max(lo, Math.min(Math.floor(maxPx / unitW), Math.floor(units * 0.62)));
        hi = Math.min(hi, units - 1);

        const bias = Math.pow(spanRoll, 1.1);
        const span = Math.max(lo, Math.min(Math.round(lo + bias * (hi - lo)), units - 1));

        const w = span * unitW - gap;
        const h = w / aspect;

        /* Cari posisi x: titik skyline terendah, lalu undi antar
           kandidat yang nyaris setinggi — peletakan tidak pernah
           konsisten ke satu kolom. Sudut kemiringan acak per ubin
           (dari applyPlayfulTilt saat kartu dibuat) membuat tepi
           jahitan miring beda-beda: garis lurus mustahil. */
        /* Skor kandidat: rendah + DATAR. Kandidat yang skyline-
           nya rata diutamakan (skor = tinggi + 0.5 x kerata) —
           ubin lebar di atas permukaan miring meninggalkan
           kantong di bawahnya; preferensi kerata memotongnya
           dari sumbernya. */
        let bestScore = Infinity;
        const candidates = [];
        for (let x = 0; x + span <= units; x += 1) {
            let yMax = 0;
            let yMin = Infinity;
            for (let c = x; c < x + span; c += 1) {
                if (heights[c] > yMax) {
                    yMax = heights[c];
                }
                if (heights[c] < yMin) {
                    yMin = heights[c];
                }
            }
            /* Penalti anti-kanal: kandidat yang menumpuk persis di
               bawah ubin yang barusan ditaruh dihukum ringan — ubin
               berikutnya condong menyamping, saluran kolom dengan
               tepi sejajar jadi jarang terbentuk. */
            const overlapPx = Math.max(0, Math.min(lastXEnd, x + span * 1) - Math.max(lastXStart, x)) ;
            const score = yMax + (yMax - yMin) * 0.5 + (overlapPx > 0 ? gap * (isCompact ? 1.4 : 0.9) : 0);
            candidates.push({ x, y: yMax, score });
            if (score < bestScore) {
                bestScore = score;
            }
        }
        const near = candidates.filter((c) => c.score <= bestScore + gap);
        const chosen = (near.length
            ? near[Math.floor(pickRoll * near.length) % near.length]
            : candidates[0]);

        /* Stagger vertikal (0..2.2-3 gap, diundi) — memecah "baris
           rata" antar ubin yang kebetulan sama tinggi, tepi atas
           baris pertama tidak pernah sejajar; tanpa bisa menimpa:
           hanya menambah napas di atas ubin. */
        const dropRoll = (seed * 6.13 + 0.4) % 1;
        const drop = dropRoll * gap * (isCompact ? 3 : 2.2);
        const yPx = chosen.y + drop;

        const xPx = chosen.x * unitW;
        item.style.width = `${w.toFixed(2)}px`;
        item.style.height = `${h.toFixed(2)}px`;
        item.style.aspectRatio = "";
        item.style.transform =
            `translate3d(${xPx.toFixed(2)}px, ${yPx.toFixed(2)}px, 0) rotate(var(--tilt, 0deg))`;
        for (let c = chosen.x; c < chosen.x + span; c += 1) {
            heights[c] = yPx + h + gap;
        }
        lastXStart = chosen.x;
        lastXEnd = chosen.x + span;
        placements.push({ item, x: xPx, w, y: yPx, h, naturalH: h, stretched: 0, stretchedUp: 0 });
    });

    /* Geometri eksak untuk pass perataan (anti-timpa): ubin di
       BAWAH sebuah ubin = tumpang tindih x dan mulai lebih bawah. */
    const boardBottom = placements.reduce((m, q) => Math.max(m, q.y + q.h), 0);
    const tilesBelow = (p) => placements.filter((q) => q !== p &&
        q.x < p.x + p.w - 0.5 &&
        q.x + q.w > p.x + 0.5 &&
        q.y >= p.y + p.h + gap - 0.5);

    /* PASS 1 — isi kantong vertikal: ubin ditarik ke bawah sejauh
       ruang kosong di bawahnya (object-fit: cover memotong tipis)
       — dinding padat; batasnya dihitung dari ubin bawah yang
       sesungguhnya, jadi mustahil saling menimpa. */
    placements.forEach((p) => {
        let limitY = boardBottom;
        for (const q of tilesBelow(p)) {
            limitY = Math.min(limitY, q.y - gap);
        }
        const hole = limitY - (p.y + p.h);
        if (hole > 3) {
            const stretch = Math.min(hole, p.naturalH * 0.7 - p.stretched);
            if (stretch > 0) {
                p.h += stretch;
                p.stretched += stretch;
                p.item.style.height = `${p.h.toFixed(2)}px`;
            }
        }
    });

    /* PASS 2 — dasar rata: ubin tanpa apa pun di bawahnya ditarik
       sampai garis dasar papan — ujung dinding selesai rapi. */
    placements.forEach((p) => {
        if (tilesBelow(p).length) {
            return;
        }
        const hole = boardBottom - (p.y + p.h);
        if (hole > 3) {
            const stretch = Math.min(hole, p.naturalH * 0.7 - p.stretched);
            if (stretch > 0) {
                p.h += stretch;
                p.stretched += stretch;
                p.item.style.height = `${p.h.toFixed(2)}px`;
            }
        }
    });

    /* PASS 4 — isi kantong dari bawah: ubin yang ATAS-nya masih
       ada ruang kosong ditarik ke atas sejauh batas ubin di
       atasnya (atau plafon 0) — kantong di antara dua ubin kini
       dibagi dua arah: ubin atas merentang ke bawah (PASS 1),
       ubin bawah merentang ke atas (pass ini). Dinding makin
       penuh tanpa timpa: batas dihitung dari ubin yang sungguhan. */
    placements.forEach((p) => {
        let ceilY = 0;
        for (const q of placements) {
            if (q === p) { continue; }
            if (q.x < p.x + p.w - 0.5 && q.x + q.w > p.x + 0.5 &&
                q.y + q.h <= p.y + 0.5) {
                ceilY = Math.max(ceilY, q.y + q.h + gap);
            }
        }
        const hole = p.y - ceilY;
        if (hole > 6) {
            const stretch = Math.min(hole, p.naturalH * 0.35 - p.stretchedUp);
            if (stretch > 0) {
                p.y -= stretch;
                p.h += stretch;
                p.stretchedUp += stretch;
                p.item.style.height = `${p.h.toFixed(2)}px`;
                p.item.style.transform =
                    `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(var(--tilt, 0deg))`;
            }
        }
    });

    /* PASS 3 — serap celah lebar (>= 12px) di kiri/kanan ubin: tepi
       papan yang kurang terisi, sliver besar, DAN saluran sempit
       antar gugus ubin (penyebab "garis lurus" sisa) ditutup
       dengan cek tabrakan eksak + clamp tepi papan; celah rambut
       8-11px dibiarkan sebagai napas. */
    const collide = (x0, x1, y0, y1, self) => placements.some((q) => q !== self &&
        q.x < x1 - 0.5 && q.x + q.w > x0 + 0.5 &&
        q.y < y1 - 0.5 && q.y + q.h > y0 + 0.5);
    placements.forEach((p) => {
        const maxAdd = Math.min(p.w * 0.6, 210);
        const roomRight = Math.max(0, boardWidth - (p.x + p.w));
        const roomLeft = Math.max(0, p.x);
        let addRight = 0;
        for (let a = Math.min(maxAdd, roomRight); a >= 12; a /= 2) {
            if (!collide(p.x + p.w, p.x + p.w + a, p.y, p.y + p.h, p)) {
                addRight = a;
                break;
            }
        }
        let addLeft = 0;
        for (let a = Math.min(maxAdd, roomLeft); a >= 12; a /= 2) {
            if (!collide(p.x - a, p.x, p.y, p.y + p.h, p)) {
                addLeft = a;
                break;
            }
        }
        if (Math.max(addRight, addLeft) < 12) {
            return;
        }
        if (addRight >= addLeft) {
            p.w += addRight;
        } else {
            p.x -= addLeft;
            p.w += addLeft;
        }
        p.item.style.width = `${p.w.toFixed(2)}px`;
        p.item.style.transform =
            `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(var(--tilt, 0deg))`;
    });

    /* Tinggi papan + ruang napas untuk sudut ubin yang miring. */
    photoGrid.style.height = `${Math.max(0, boardBottom - gap + 26).toFixed(2)}px`;
}

let mosaicResizeTimer;

window.addEventListener("resize", () => {
    window.clearTimeout(mosaicResizeTimer);
    mosaicResizeTimer = window.setTimeout(layoutGalleryMosaic, 120);
});

layoutGalleryMosaic();

/* Ubin muncul perlahan saat dinding galeri pertama kali masuk
   pandangan: fade-in berurutan mengikuti urutan penempatan.
   Ada jaring pengaman waktu supaya dinding tidak pernah nyangkut
   tak terlihat kalau observer tidak jalan. */
const mosaicTiles = () => Array.from(photoGrid.children).filter((item) =>
    item.classList.contains("photo-space")
);

let mosaicRevealed = false;
const revealMosaic = () => {
    if (mosaicRevealed) {
        return;
    }
    mosaicRevealed = true;
    mosaicTiles().forEach((item, index) => {
        window.setTimeout(() => item.classList.add("is-shown"), 40 + index * 24);
    });
};

if ("IntersectionObserver" in window) {
    const mosaicObserver = new IntersectionObserver((entries, observer) => {
        if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            revealMosaic();
        }
    }, { threshold: 0.05, rootMargin: "160px 0px" });
    mosaicObserver.observe(photoGrid.closest(".gallery-media-panel") || photoGrid);
    window.setTimeout(revealMosaic, 2500);
} else {
    revealMosaic();
}
