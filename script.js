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
   quiz tetap tampil menutupi section Special Message dulu.
   ============================================================ */
const FILM_QUIZZES = [
    {
        question: "How many siblings does the groom have?",
        options: ["6", "7", "8", "10"],
        answerIndex: 2,
        hint: "Belum tepat — coba hitung ulang pas family gathering.",
    },
    {
        // Pilihan tanggal belum ada — isi options-nya nanti,
        // begitu lengkap soal ini otomatis ikut tampil di quiz.
        question: "When is the bride's birthday?",
        options: [],
        answerIndex: 0,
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

const pageScrollbar = document.querySelector(".page-scrollbar");
const pageScrollbarThumb = pageScrollbar?.querySelector(".page-scrollbar-thumb");
const pageScenes = Array.from(document.querySelectorAll(".scene"));
let isArrowSectionScrollActive = false;
let arrowSectionScrollTimer = 0;
let arrowSectionScrollStart = 0;
let arrowSectionScrollTarget = 0;
let arrowSectionScrollMoved = false;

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
}

function requestArrowSectionMove(direction) {
    if (isArrowSectionScrollActive) {
        return;
    }

    startArrowSectionMove(direction);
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
    window.scrollTo({ top: 0, behavior: "instant" });
    lockDialog.focus({ preventScroll: true });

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
const filmConfig = galleryMedia.film || {};
const filmConfigured =
    typeof filmConfig.src === "string" && filmConfig.src.startsWith("https://");
const photoGrid = document.querySelector(".gallery-grid");
const videoGrid = document.querySelector(".video-grid");

if (!(photoGrid instanceof HTMLElement) || !(videoGrid instanceof HTMLElement)) {
    throw new Error("Gallery containers are missing.");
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

/* Bingkai "acak-acak": kemiringan tiap bingkai diundi sekali saat
   kartunya dibuat, lalu disimpan di dataset supaya hasilnya stabil
   saat window di-resize. Kursor menyentuh bingkainya, bingkai
   diluruskan sebentar biar fotonya gampang dilihat. */
function applyPlayfulTilt(element, maxDeg) {
    const roll = Math.random() * 2 - 1;
    const direction = roll < 0 ? -1 : 1;
    const tilt = Math.max(
        -maxDeg,
        Math.min(maxDeg, Math.round(direction * (0.8 + Math.abs(roll) ** 1.2 * (maxDeg - 0.8))) * 100) / 100)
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
        frame.setAttribute("aria-hidden", "true");

        applyPlayfulTilt(frame, 6.5);

        const image = document.createElement("img");
        image.src = makePreviewPhotoSvg(index, aspect);
        image.alt = "";
        image.decoding = "async";
        frame.append(image);
        grid.append(frame);
    });
}

/* Galeri foto: kartu polaroid + masonry sesuai rasio asli. */
if (photos.length) {
    photoGrid.querySelector(".media-empty")?.remove();

    photos.forEach((photo) => {
        const button = document.createElement("button");
        button.className = "photo-space has-photo";
        button.type = "button";
        button.dataset.mediaKind = "photo";
        button.dataset.mediaSrc = photo.src;
        button.dataset.aspect = String(photo.width / photo.height);
        button.setAttribute("aria-label", `Perbesar ${photo.alt}`);

        /* Kemiringan acak polaroid; ukuran & posisi acaknya
           diundi layoutGalleryScatter di bawah — seed dari
           urutan foto supaya hasil undiannya stabil saat
           jendela di-resize. */
        applyPlayfulTilt(button, 6.5);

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

/* Galeri video: kartu poster + tanda putar. */
if (videos.length) {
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

/* Tata letak acak "tersebar": setiap foto diundi ukuran,
   posisi, dan jaraknya per baris sebar — seperti foto
   ditabur di atas kertas, bukan kolom yang rapi. Seed
   per foto diambil dari urutannya, jadi hasilnya stabil
   saat jendela di-resize. Di-skip kalau galeri kosong. */
function mulberry32(seed) {
    let value = seed >>> 0;
    return function () {
        value = (value + 0x6d2b79f5) | 0;
        let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}

function layoutGalleryScatter() {
    const items = Array.from(photoGrid.children).filter((item) =>
        item.classList.contains("photo-space")
    );
    if (!items.length || !photoGrid.clientWidth) {
        return;
    }

    /* Kelas is-masonry memberi padding sisi 8px supaya sudut bingkai
       yang miring tidak nyangkut di tepi panel — padding kiri-kanan
       jadi ruang napas rotasinya. */
    photoGrid.classList.add("is-masonry");

    const isCompact = window.matchMedia("(max-width: 700px)").matches;
    const boardWidth = Math.max(150, photoGrid.clientWidth - 16);
    const widthMin = isCompact ? 0.44 : 0.17;
    const widthMax = isCompact ? 0.82 : 0.34;
    const heightCap = isCompact ? 430 : 440;
    const bandJitter = isCompact ? 14 : 30;
    const marginMin = isCompact ? 10 : 16;
    const marginMax = isCompact ? 28 : 46;
    const gapMin = isCompact ? 20 : 30;
    const gapMax = isCompact ? 52 : 84;

    let band = [];
    let bandTop = 12;
    let boardBottom = 12;

    items.forEach((item, index) => {
        const aspect = Number.parseFloat(item.dataset.aspect) || 1;
        const rand = mulberry32(index * 7919 + 17);

        const widthFrac = widthMin + rand() * (widthMax - widthMin);
        let width = boardWidth * widthFrac;
        let height = width / aspect;
        if (height > heightCap) {
            height = heightCap;
            width = Math.min(boardWidth, height * aspect);
            height = width / aspect;
        }

        let placed = null;
        for (let attempt = 0; attempt < 46 && !placed; attempt++) {
            const x = rand() * Math.max(0, boardWidth - width);
            const y = bandTop + rand() * bandJitter;
            const margin = marginMin + rand() * (marginMax - marginMin);
            const clash = band.some((rect) =>
                x < rect.x + rect.w + margin &&
                x + width + margin > rect.x &&
                y < rect.y + rect.h + margin &&
                y + height + margin > rect.y
            );
            if (!clash) {
                placed = { x, y, w: width, h: height };
            }
        }

        if (!placed) {
            /* Baris sebar penuh — mulai baris baru di bawah foto
               terdalam, dengan jarak yang juga diundi. */
            const bandBottom = band.reduce(
                (deepest, rect) => Math.max(deepest, rect.y + rect.h),
                bandTop
            );
            bandTop = bandBottom + gapMin + rand() * (gapMax - gapMin);
            band.length = 0;
            placed = {
                x: rand() * Math.max(0, boardWidth - width),
                y: bandTop,
                w: width,
                h: height,
            };
        }

        band.push(placed);
        boardBottom = Math.max(boardBottom, placed.y + placed.h);

        item.style.width = `${placed.w}px`;
        item.style.aspectRatio = `${aspect}`;
        item.style.transform = `translate3d(${placed.x}px, ${placed.y}px, 0) rotate(var(--tilt, 0deg))`;
    });

    photoGrid.style.height = `${boardBottom + 16}px`;
}

let scatterResizeTimer;

window.addEventListener("resize", () => {
    window.clearTimeout(scatterResizeTimer);
    scatterResizeTimer = window.setTimeout(layoutGalleryScatter, 120);
});

layoutGalleryScatter();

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
                    if (video === filmVideo && video.dataset.autoplayAttempt === "true") {
                        video.dataset.autoplayAttempt = "false";
                        filmPlayer.hidden = true;
                        filmCover.hidden = false;
                        filmCover.classList.add("needs-user-play");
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
        if (video === filmVideo) {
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

/* ===== Film utama: tersembunyi rapi sampai video diisi. ===== */

const filmVideo = document.querySelector(".film-video");
const filmPlayer = filmVideo instanceof HTMLVideoElement
    ? filmVideo.closest(".film-player")
    : null;
const filmVideoWrapper = filmVideo instanceof HTMLVideoElement
    ? filmVideo.closest(".film-video-wrapper")
    : null;
const filmCover = document.querySelector(".film-cover");
const filmEmpty = document.querySelector(".film-empty");
const filmScene = document.querySelector(".film-scene");

if (
    !(filmVideo instanceof HTMLVideoElement) ||
    !(filmPlayer instanceof HTMLElement) ||
    !(filmVideoWrapper instanceof HTMLElement) ||
    !(filmCover instanceof HTMLButtonElement) ||
    !(filmScene instanceof HTMLElement)
) {
    throw new Error("The film section is missing.");
}

if (!filmConfigured) {
    filmVideoWrapper.hidden = true;
    if (filmEmpty instanceof HTMLElement) {
        filmEmpty.hidden = false;
    }
} else if (typeof filmConfig.poster === "string" && filmConfig.poster) {
    const poster = document.createElement("img");
    poster.src = filmConfig.poster;
    poster.alt = "";
    poster.loading = "lazy";
    poster.decoding = "async";
    filmCover.prepend(poster);
}

/* ==== Gerbang quiz film =========================================
   Kalau ada soal FILM_QUIZZES (paling atas file ini) yang valid,
   section Special Message dikunci dulu dan kartu quiz ditampilkan
   di atasnya: satu soal per layar, ada titik progres di bawah
   judul. Jawaban salah: kartu bergetar + muncul petunjuk dan
   pilihan itu dicoret. Jawaban benar: otomatis lanjut ke soal
   berikutnya. Semua soal selesai: kartu dicap "SAH" lalu slide
   keluar dan section film terbuka. Urutan pilihan jawaban diacak
   setiap soal setiap halaman dibuka. Soal yang belum lengkap
   otomatis dilewati dulu. Link film belum diisi pun quiz tetap
   muncul — begitu dijawab benar semua, catatan pengisian film di
   baliknya akan terlihat. */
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
    filmCover.disabled = true;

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
            if (filmConfigured) {
                filmCover.disabled = false;
                filmCover.classList.add("needs-user-play");
                filmCover.focus({ preventScroll: true });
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
                        quizFeedback.textContent = filmConfigured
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

filmVideo.addEventListener("loadedmetadata", () => {
    if (filmVideo.videoWidth > 0 && filmVideo.videoHeight > 0) {
        filmVideoWrapper.style.aspectRatio = `${filmVideo.videoWidth} / ${filmVideo.videoHeight}`;
    }
});

function openFilmPlayer(focusPlayer, isAutoplay = false) {
    if (!filmConfigured) {
        return;
    }

    const poster = filmCover.querySelector("img");
    filmVideo.dataset.autoplayAttempt = String(isAutoplay);
    filmCover.hidden = true;
    filmPlayer.hidden = false;

    if (poster instanceof HTMLImageElement) {
        filmVideo.poster = poster.currentSrc || poster.src;
    }
    if (filmConfig.src && filmVideo.src !== filmConfig.src) {
        filmVideo.src = filmConfig.src;
        filmVideo.load();
    }

    if (focusPlayer) {
        filmPlayer.focus({ preventScroll: true });
    }

    const playButton = filmPlayer.querySelector(".player-play");
    if (!(playButton instanceof HTMLButtonElement)) {
        throw new Error("The film player play button is missing.");
    }
    playButton.click();
}

filmCover.addEventListener("click", () => {
    if (!filmConfigured || filmCover.disabled) {
        return;
    }
    filmCover.classList.remove("needs-user-play");
    openFilmPlayer(true);
});

let filmAutoplayAttempted = false;
let resumeFilmOnReturn = false;
let filmWasVisible = false;

function updateFilmVisibility(filmIsVisible) {
    if (!filmConfigured) {
        return;
    }

    if (filmIsVisible === filmWasVisible) {
        return;
    }
    filmWasVisible = filmIsVisible;

    if (!filmIsVisible) {
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement && filmPlayer.contains(activeElement)) {
            activeElement.blur();
        }
    }

    if (filmIsVisible && !filmAutoplayAttempted) {
        if (!filmQuizPassed) {
            return;
        }
        filmAutoplayAttempted = true;
        if (!filmCover.hidden) {
            openFilmPlayer(false, true);
        }
        return;
    }

    if (filmIsVisible && resumeFilmOnReturn) {
        resumeFilmOnReturn = false;
        filmVideo.dataset.autoplayAttempt = "true";
        const playButton = filmPlayer.querySelector(".player-play");
        if (!(playButton instanceof HTMLButtonElement)) {
            throw new Error("The film player play button is missing.");
        }
        playButton.click();
    } else if (!filmIsVisible && filmAutoplayAttempted && !filmVideo.paused) {
        resumeFilmOnReturn = true;
        filmVideo.pause();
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

/* ===== Pita foto penutup: diisi otomatis dari daftar foto;
   kalau galeri kosong, section penutup pakai kertas polos. ===== */

const closingConveyor = document.querySelector(".closing-conveyor");

if (photos.length && closingConveyor instanceof HTMLElement) {
    const tracks = Array.from(
        closingConveyor.querySelectorAll(".closing-conveyor-track")
    );

    const buildTrack = (track, list) => {
        const fragment = document.createDocumentFragment();
        [...list, ...list].forEach((photo) => {
            const figure = document.createElement("figure");
            figure.className = "closing-conveyor-photo";

            const image = document.createElement("img");
            image.src = photo.src;
            image.alt = "";
            image.loading = "lazy";
            image.decoding = "async";
            figure.append(image);
            fragment.append(figure);
        });
        track.append(fragment);
    };

    const firstRow = photos.slice(0, 10);
    let secondRow = photos.slice(10, 20);
    if (!secondRow.length) {
        secondRow = [...firstRow].reverse();
    }

    if (tracks[0]) {
        buildTrack(tracks[0], firstRow);
    }
    if (tracks[1]) {
        buildTrack(tracks[1], secondRow);
    }

    closingConveyor.hidden = false;
}

/* ===== Reveal saat scroll ===== */

const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
    document.body.classList.add("has-scroll-reveal");

    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                entry.target.classList.toggle("is-visible", entry.isIntersecting);
            });
        },
        { threshold: 0.15 }
    );

    revealElements.forEach((element) => revealObserver.observe(element));
}

const galleryCards = document.querySelectorAll(".media-card");
const galleryPanels = document.querySelectorAll(".gallery-media-panel");

galleryCards.forEach((card) => {
    card.addEventListener("click", () => {
        const panelId = card.getAttribute("aria-controls");

        galleryCards.forEach((item) => {
            const isActive = item === card;
            item.classList.toggle("is-active", isActive);
            item.setAttribute("aria-pressed", String(isActive));
        });

        galleryPanels.forEach((panel) => {
            panel.hidden = panel.id !== panelId;
        });

        if (panelId === "photo-panel") {
            layoutGalleryScatter();
        }
    });
});

/* ===== Viewer media (zoom foto / putar video) ===== */

const mediaViewer = document.querySelector(".media-viewer");
const viewerCover = document.querySelector(".viewer-cover");
const viewerImage = document.querySelector(".viewer-image");
const viewerStage = document.querySelector(".viewer-stage");
const viewerVideoPlayer = document.querySelector(".viewer-video-player");
const viewerVideo = document.querySelector(".viewer-video");
const viewerCloseButton = document.querySelector(".viewer-close");

if (
    !(mediaViewer instanceof HTMLDialogElement) ||
    !(viewerCover instanceof HTMLElement) ||
    !(viewerImage instanceof HTMLImageElement) ||
    !(viewerStage instanceof HTMLElement) ||
    !(viewerVideoPlayer instanceof HTMLElement) ||
    !(viewerVideo instanceof HTMLVideoElement) ||
    !(viewerCloseButton instanceof HTMLButtonElement)
) {
    throw new Error("Media viewer elements are missing.");
}

function resetCustomPlayer(player) {
    const errorMessage = player.querySelector(".player-error");

    if (errorMessage instanceof HTMLElement) {
        errorMessage.hidden = Boolean(galleryMedia.streamConfigured);
        errorMessage.textContent = galleryMedia.streamConfigured
            ? ""
            : "Alamat Worker streaming belum diatur di gallery-media.js.";
    }
}

let imageZoom = 1;
let imageOffsetX = 0;
let imageOffsetY = 0;
let dragStartX = 0;
let dragStartY = 0;
let dragStartOffsetX = 0;
let dragStartOffsetY = 0;
let isDraggingImage = false;

function renderImageTransform() {
    const stageWidth = viewerStage.clientWidth;
    const stageHeight = viewerStage.clientHeight;

    if (viewerImage.naturalWidth && viewerImage.naturalHeight && stageWidth && stageHeight) {
        const fitScale = Math.min(
            stageWidth / viewerImage.naturalWidth,
            stageHeight / viewerImage.naturalHeight
        );
        const maxOffsetX = Math.max(0, (viewerImage.naturalWidth * fitScale * imageZoom - stageWidth) / 2);
        const maxOffsetY = Math.max(0, (viewerImage.naturalHeight * fitScale * imageZoom - stageHeight) / 2);
        imageOffsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, imageOffsetX));
        imageOffsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, imageOffsetY));
    }

    viewerImage.style.transform = `translate3d(${imageOffsetX}px, ${imageOffsetY}px, 0) scale(${imageZoom})`;
    viewerImage.classList.toggle("is-zoomed", imageZoom > 1);
}

function updateImageZoom(change) {
    imageZoom = Math.max(1, Math.min(4, imageZoom + change));
    if (imageZoom === 1) {
        imageOffsetX = 0;
        imageOffsetY = 0;
    }
    renderImageTransform();
}

document.querySelectorAll("[data-media-kind]").forEach((mediaCard) => {
    mediaCard.addEventListener("click", () => {
        const mediaKind = mediaCard.dataset.mediaKind;
        const mediaSource = mediaCard.dataset.mediaSrc;

        viewerCover.hidden = false;
        viewerCover.classList.toggle("is-photo", mediaKind === "photo");
        viewerCover.classList.toggle("is-video", mediaKind === "video");

        if (mediaKind === "photo") {
            viewerImage.crossOrigin = "anonymous";
            viewerImage.src = mediaSource;
            viewerImage.alt = mediaCard.getAttribute("aria-label") || "";
            viewerImage.hidden = false;
            imageZoom = 1;
            imageOffsetX = 0;
            imageOffsetY = 0;
            viewerVideoPlayer.hidden = true;
            viewerStage.classList.add("is-photo");
            renderImageTransform();
            viewerCover.hidden = true;
        } else if (mediaKind === "video") {
            viewerImage.hidden = true;
            viewerImage.style.transform = "";
            viewerStage.classList.remove("is-photo");
            viewerVideoPlayer.hidden = false;
            resetCustomPlayer(viewerVideoPlayer);
            viewerVideo.crossOrigin = "anonymous";
            viewerVideo.poster = mediaCard.dataset.mediaPoster || "";
            if (mediaSource) {
                viewerVideo.src = mediaSource;
                viewerVideo.load();
            }
            viewerCover.hidden = true;
        }

        mediaViewer.showModal();
        if (mediaKind === "video") {
            viewerVideoPlayer.focus({ preventScroll: true });
        }
    });
});

viewerImage.addEventListener("wheel", (event) => {
    event.preventDefault();
    updateImageZoom(event.deltaY < 0 ? 0.25 : -0.25);
}, { passive: false });

viewerImage.addEventListener("pointerdown", (event) => {
    if (imageZoom <= 1 || event.button !== 0) {
        return;
    }

    event.preventDefault();
    isDraggingImage = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragStartOffsetX = imageOffsetX;
    dragStartOffsetY = imageOffsetY;
    viewerImage.setPointerCapture(event.pointerId);
});

viewerImage.addEventListener("pointermove", (event) => {
    if (!isDraggingImage || !viewerImage.hasPointerCapture(event.pointerId)) {
        return;
    }

    imageOffsetX = dragStartOffsetX + event.clientX - dragStartX;
    imageOffsetY = dragStartOffsetY + event.clientY - dragStartY;
    renderImageTransform();
});

function stopDraggingImage(event) {
    if (viewerImage.hasPointerCapture(event.pointerId)) {
        viewerImage.releasePointerCapture(event.pointerId);
    }
    isDraggingImage = false;
}

viewerImage.addEventListener("pointerup", stopDraggingImage);
viewerImage.addEventListener("pointercancel", stopDraggingImage);

viewerImage.addEventListener("load", () => {
    if (!viewerImage.hidden) {
        renderImageTransform();
    }
});

viewerCloseButton.addEventListener("click", () => mediaViewer.close());

mediaViewer.addEventListener("click", (event) => {
    if (event.target === mediaViewer) {
        mediaViewer.close();
    }
});

mediaViewer.addEventListener("close", () => {
    viewerVideo.pause();
    viewerVideo.removeAttribute("src");
    viewerVideo.removeAttribute("poster");
    viewerVideo.load();
    resetCustomPlayer(viewerVideoPlayer);
    viewerImage.removeAttribute("src");
    viewerImage.style.transform = "";
    viewerImage.classList.remove("is-zoomed");
    viewerImage.hidden = true;
    viewerVideoPlayer.hidden = true;
    viewerCover.hidden = false;
    viewerStage.classList.remove("is-photo");
    imageZoom = 1;
    imageOffsetX = 0;
    imageOffsetY = 0;
});

/* ===== Serbuk cahaya: titik kecil melayang sangat pelan di
   seluruh situs — kunang-kunang sore, digambar di canvas.
   Nonaktif bila user memilih reduced motion. ===== */
(function driftDustMotes() {
    const field = document.querySelector(".dust-field");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!(field instanceof HTMLCanvasElement) || reduceMotion) {
        return;
    }

    const context = field.getContext("2d");
    if (!context) {
        return;
    }

    const PALETTE = ["243, 246, 233", "196, 212, 198", "174, 200, 214", "156, 190, 214"];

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
    [1.1, 1.9, 3.1].forEach((radius) => {
        PALETTE.forEach((rgb) => sprites.push(makeSprite(radius, rgb)));
    });

    let width = 0;
    let height = 0;
    let motes = [];

    function spawnMote(fromTop) {
        const depth = 0.4 + Math.random() * 0.6;
        return {
            baseX: Math.random() * width,
            baseY: fromTop ? -16 : Math.random() * height,
            sprite: sprites[Math.floor(Math.random() * sprites.length)],
            depth,
            fall: (2.2 + Math.random() * 4.2) * depth,
            swayAmp: 8 + Math.random() * 20,
            swayFreq: (0.05 + Math.random() * 0.12) * Math.PI * 2,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.05 + Math.random() * 0.15,
            twinkleSpeed: 0.25 + Math.random() * 0.6,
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

        const target = Math.min(44, Math.max(18, Math.round((width * height) / 44000)));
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

            if (mote.baseY > height + 16) {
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
        if (!document.hidden && animationFrame === 0) {
            animationFrame = window.requestAnimationFrame(frame);
        }
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            window.cancelAnimationFrame(animationFrame);
            animationFrame = 0;
            context.clearRect(0, 0, width, height);
        } else {
            previous = performance.now();
            startAnimation();
        }
    });

    startAnimation();
})();

/* ===== MUSIK LATAR: Fallingforyou — The 1975 ====================
   Sumber lagu diatur di gallery-media.js (bagian siteMusic), bisa
   lebih dari satu dan dipakai berurutan: kalau file di repo belum
   ada, otomatis lanjut ke mirror publik. File MP3-nya adalah
   racikan loop mulus (ujung lagu di-crossfade-kan ke intro), jadi
   pas di-loop pendengarnya nyaris tak sadar transisinya.
   Perilaku:
   - Mulai otomatis begitu passcode benar ("site:unlocked"),
   volume naik perlahan supaya tidak mengejutkan.
   - Kalau browser memblokir autoplay, coba lagi di sentuhan pertama.
   - Selama ada video yang diputar, musik dijeda dulu lalu lanjut
     sendiri begitu video berhenti.
   - Tombol kecil di kiri bawah: matikan/nyalakan musik. ===== */
(function setupSiteMusic() {
    const music = window.galleryMedia?.siteMusic;
    const sources = [
        music && typeof music.localAsset === "string" ? music.localAsset.trim() : "",
        music && typeof music.remoteSrc === "string" ? music.remoteSrc.trim() : "",
    ].filter(Boolean);

    if (!sources.length) {
        return;
    }

    const audio = document.createElement("audio");
    audio.loop = true;
    audio.preload = "none";
    audio.setAttribute("playsinline", "");
    document.body.append(audio);

    let sourceIndex = 0;
    let wantPlaying = false; // seharusnya sedang main (belum dimatikan user)
    let started = false;     // sudah mulai sejak passcode benar
    let userMuted = false;   // dimatikan lewat tombol
    let ducked = false;      // dijeda karena ada video yang main

    const applySource = () => {
        audio.src = sources[sourceIndex];
    };

    /* Kalau sumber pertama gagal (mis. file repo belum di-upload),
       otomatis pindah ke sumber berikutnya. */
    audio.addEventListener("error", () => {
        if (!audio.getAttribute("src") || sourceIndex >= sources.length - 1) {
            return;
        }
        sourceIndex += 1;
        applySource();
        audio.load();
        if (wantPlaying) {
            audio.play().then(() => {
                fadeTo(1, 1400);
                updateToggleButton(true);
            }).catch(() => {});
        }
    });

    let fadeFrame = 0;
    const fadeTo = (target, duration, done) => {
        window.cancelAnimationFrame(fadeFrame);
        const from = audio.volume;
        const start = performance.now();
        const step = (now) => {
            const progress = Math.min(1, (now - start) / duration);
            audio.volume = from + (target - from) * progress;
            if (progress < 1) {
                fadeFrame = window.requestAnimationFrame(step);
            } else if (typeof done === "function") {
                done();
            }
        };
        fadeFrame = window.requestAnimationFrame(step);
    };

    const startMusic = () => {
        wantPlaying = true;
        if (!audio.getAttribute("src")) {
            applySource();
        }
        if (audio.volume === 0) {
            audio.volume = 0.001;
        }
        audio.play()
            .then(() => {
                fadeTo(1, 2200);
                updateToggleButton(true);
            })
            .catch(() => {
                /* Autoplay diblokir browser — coba lagi di
                   sentuhan/klik pertama di mana pun. */
                const retry = () => {
                    if (wantPlaying && audio.paused) {
                        audio.play().then(() => {
                            fadeTo(1, 1400);
                            updateToggleButton(true);
                        }).catch(() => {});
                    }
                };
                document.addEventListener("pointerdown", retry, { once: true });
            });
    };

    /* Jeda musik saat ada video main; lanjut lagi begitu sepi. */
    const anyVideoPlaying = () =>
        Array.from(document.querySelectorAll("video")).some(
            (video) => !video.paused && !video.ended
        );

    document.addEventListener(
        "play",
        (event) => {
            if (!(event.target instanceof HTMLVideoElement) || audio.paused) {
                return;
            }
            ducked = true;
            wantPlaying = false;
            window.cancelAnimationFrame(fadeFrame);
            audio.pause();
            updateToggleButton(false);
        },
        true
    );

    document.addEventListener(
        "pause",
        (event) => {
            if (!(event.target instanceof HTMLVideoElement) || !ducked) {
                return;
            }
            window.setTimeout(() => {
                if (ducked && !anyVideoPlaying() && !userMuted && started) {
                    ducked = false;
                    wantPlaying = true;
                    audio.volume = Math.max(audio.volume, 0.35);
                    audio.play().then(() => {
                        fadeTo(1, 900);
                        updateToggleButton(true);
                    }).catch(() => {});
                }
            }, 120);
        },
        true
    );

    document.addEventListener(
        "ended",
        (event) => {
            if (!(event.target instanceof HTMLVideoElement) || !ducked) {
                return;
            }
            if (!anyVideoPlaying() && !userMuted && started) {
                ducked = false;
                wantPlaying = true;
                audio.volume = Math.max(audio.volume, 0.35);
                audio.play().then(() => {
                    fadeTo(1, 900);
                    updateToggleButton(true);
                }).catch(() => {});
            }
        },
        true
    );

    /* Tombol kecil di kiri bawah: nyalakan/matikan musik. */
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "music-toggle";
    toggle.hidden = true;
    toggle.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 18.5V5.6l10-2v12.6" />
            <circle cx="6.5" cy="18.5" r="2.5" fill="currentColor" stroke="none" />
            <circle cx="16.5" cy="16.2" r="2.5" fill="currentColor" stroke="none" />
            <path class="music-toggle-slash" d="M4 20 20 4" />
        </svg>`;

    const updateToggleButton = (playing) => {
        toggle.classList.toggle("is-playing", playing);
        toggle.classList.toggle("is-off", !playing);
        toggle.setAttribute("aria-pressed", String(playing));
        toggle.setAttribute(
            "aria-label",
            playing ? "Matikan musik latar" : "Nyalakan musik latar"
        );
        toggle.title = playing ? "Matikan musik latar" : "Nyalakan musik latar";
    };

    toggle.addEventListener("click", () => {
        if (audio.paused) {
            userMuted = false;
            wantPlaying = true;
            if (!audio.getAttribute("src")) {
                applySource();
            }
            if (audio.volume === 0) {
                audio.volume = 0.35;
            }
            audio.play()
                .then(() => {
                    fadeTo(1, 900);
                    updateToggleButton(true);
                })
                .catch(() => {});
        } else {
            userMuted = true;
            wantPlaying = false;
            fadeTo(0, 420, () => {
                if (userMuted) {
                    audio.pause();
                    updateToggleButton(false);
                }
            });
        }
    });

    document.addEventListener("site:unlocked", () => {
        started = true;
        toggle.hidden = false;
        updateToggleButton(false);
        startMusic();

        if ("mediaSession" in navigator && window.MediaMetadata) {
            navigator.mediaSession.metadata = new window.MediaMetadata({
                title: typeof music.title === "string" ? music.title : "",
                artist: typeof music.artist === "string" ? music.artist : "",
            });
        }
    });

    document.body.append(toggle);
})();
