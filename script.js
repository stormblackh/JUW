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
        pageScrollbarThumb.style.transform = `translateY(${thumbRange * scrollProgress}px)`;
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

const letterIntro = document.querySelector("#letter-intro");
const introEnvelope = letterIntro?.querySelector(".intro-envelope");
const heroScene = document.querySelector(".hero-scene");

if (
    letterIntro instanceof HTMLDialogElement &&
    introEnvelope instanceof HTMLButtonElement &&
    heroScene instanceof HTMLElement
) {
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

    letterIntro.showModal();
    window.scrollTo({ top: 0, behavior: "instant" });

    letterIntro.addEventListener("close", () => {
        window.scrollTo({ top: 0, behavior: "instant" });
        heroScene.classList.add("is-active");
        window.requestAnimationFrame(() => {
            window.scrollTo({ top: 0, behavior: "instant" });
        });
    });

    const closeIntro = () => {
        if (letterIntro.open) {
            letterIntro.close();
        }
    };

    letterIntro.addEventListener("transitionend", (event) => {
        if (
            event.target === letterIntro &&
            event.propertyName === "opacity" &&
            letterIntro.classList.contains("is-closing")
        ) {
            closeIntro();
        }
    });

    introEnvelope.addEventListener("click", () => {
        if (introEnvelope.disabled) {
            return;
        }

        introEnvelope.disabled = true;
        letterIntro.classList.add("is-closing");

        window.setTimeout(closeIntro, 500);
    });
}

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

const galleryMedia = window.galleryMedia;
const photoGrid = document.querySelector(".gallery-grid");
const videoGrid = document.querySelector(".video-grid");

if (
    !galleryMedia ||
    !Array.isArray(galleryMedia.photos) ||
    !Array.isArray(galleryMedia.videos) ||
    !galleryMedia.film ||
    typeof galleryMedia.film.src !== "string" ||
    !(photoGrid instanceof HTMLElement) ||
    !(videoGrid instanceof HTMLElement)
) {
    throw new Error("Gallery media data or gallery containers are missing.");
}

const heroPhotoImages = Array.from(document.querySelectorAll(".hero-photo img"));
const filmVideo = document.querySelector(".film-video");
const filmPlayer = filmVideo instanceof HTMLVideoElement
    ? filmVideo.closest(".film-player")
    : null;
const filmVideoWrapper = filmVideo instanceof HTMLVideoElement
    ? filmVideo.closest(".film-video-wrapper")
    : null;
const filmCover = document.querySelector(".film-cover");
if (
    heroPhotoImages.length !== 3 ||
    galleryMedia.photos.length < heroPhotoImages.length ||
    !(filmVideo instanceof HTMLVideoElement) ||
    !(filmPlayer instanceof HTMLElement) ||
    !(filmVideoWrapper instanceof HTMLElement) ||
    !(filmCover instanceof HTMLButtonElement)
) {
    throw new Error("The hero photo slots, gallery photos, or film player are missing.");
}

const photosByLocalPath = new Map(
    galleryMedia.photos.map((photo) => [photo.localPath, photo])
);
document.querySelectorAll(".closing-conveyor-photo img[data-gallery-photo]").forEach((image) => {
    if (!(image instanceof HTMLImageElement)) {
        throw new Error("A closing photo is not an image.");
    }

    const photo = photosByLocalPath.get(`img/gallery/${image.dataset.galleryPhoto}`);
    if (!photo) {
        throw new Error(`No Drive photo is mapped for ${image.dataset.galleryPhoto}.`);
    }
    image.src = photo.src;
});

const shuffledPhotos = [...galleryMedia.photos];
for (let index = shuffledPhotos.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledPhotos[index], shuffledPhotos[randomIndex]] = [shuffledPhotos[randomIndex], shuffledPhotos[index]];
}

const featuredPhotos = shuffledPhotos.slice(0, heroPhotoImages.length);
featuredPhotos.forEach((photo, index) => {
    heroPhotoImages[index].crossOrigin = "anonymous";
    heroPhotoImages[index].src = photo.src;
    heroPhotoImages[index].loading = "eager";
});

const photosForGallery = [
    ...featuredPhotos,
    ...galleryMedia.photos.filter((photo) => !featuredPhotos.includes(photo)),
];

const photoSourceByLocalPath = new Map(
    galleryMedia.photos
        .map((photo) => [photo.localPath, photo.src])
);

document.querySelectorAll('img[src^="img/gallery/"]').forEach((image) => {
    const cloudSource = photoSourceByLocalPath.get(image.getAttribute("src"));
    if (!cloudSource) {
        throw new Error(`Photo is missing from the shared Drive folder: ${image.getAttribute("src")}`);
    }
    image.crossOrigin = "anonymous";
    image.src = cloudSource;
});

photosForGallery.forEach((photo) => {
    const button = document.createElement("button");
    button.className = "photo-space has-photo";
    button.type = "button";
    button.dataset.mediaKind = "photo";
    button.dataset.mediaSrc = photo.src;
    button.dataset.aspect = String(photo.width / photo.height);
    button.setAttribute("aria-label", `Perbesar ${photo.alt}`);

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

/* Masonry: foto tersusun mengikuti rasio aslinya supaya tidak ter-crop
   dan tampil lebih besar dari grid lama yang memaksakan rasio. */
function layoutGalleryMasonry() {
    const items = Array.from(photoGrid.children);
    if (!items.length || !photoGrid.clientWidth) {
        return;
    }

    const isCompact = window.matchMedia("(max-width: 700px)").matches;
    const gap = isCompact ? 10 : 16;
    const containerWidth = photoGrid.clientWidth;
    const columns = containerWidth >= 1000 ? 3 : 2;
    const columnWidth = (containerWidth - gap * (columns - 1)) / columns;
    const columnHeights = new Array(columns).fill(0);

    photoGrid.classList.add("is-masonry");

    items.forEach((item) => {
        const aspect = Number.parseFloat(item.dataset.aspect) || 1;
        const itemHeight = columnWidth / aspect;
        const target = columnHeights.indexOf(Math.min(...columnHeights));
        const x = target * (columnWidth + gap);
        const y = columnHeights[target];

        item.style.width = `${columnWidth}px`;
        item.style.aspectRatio = `${aspect}`;
        item.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(var(--tilt, 0deg))`;
        columnHeights[target] += itemHeight + gap;
    });

    photoGrid.style.height = `${Math.max(...columnHeights) - gap}px`;
}

let masonryResizeTimer;

window.addEventListener("resize", () => {
    window.clearTimeout(masonryResizeTimer);
    masonryResizeTimer = window.setTimeout(layoutGalleryMasonry, 120);
});

layoutGalleryMasonry();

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
        video.dataset.streamConfigured = String(galleryMedia.streamConfigured);
    }
    bindCustomPlayer(player);
});

filmVideo.addEventListener("loadedmetadata", () => {
    if (filmVideo.videoWidth > 0 && filmVideo.videoHeight > 0) {
        filmVideoWrapper.style.aspectRatio = `${filmVideo.videoWidth} / ${filmVideo.videoHeight}`;
    }
});

function openFilmPlayer(focusPlayer, isAutoplay = false) {
    const poster = filmCover.querySelector("img");
    filmVideo.dataset.autoplayAttempt = String(isAutoplay);
    filmCover.hidden = true;
    filmPlayer.hidden = false;

    if (poster instanceof HTMLImageElement) {
        filmVideo.poster = poster.currentSrc || poster.src;
    }
    if (galleryMedia.film.src && filmVideo.src !== galleryMedia.film.src) {
        filmVideo.src = galleryMedia.film.src;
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
    filmCover.classList.remove("needs-user-play");
    openFilmPlayer(true);
});

let filmAutoplayAttempted = false;
let resumeFilmOnReturn = false;
let filmWasVisible = false;
const filmScene = document.querySelector(".film-scene");
if (!(filmScene instanceof HTMLElement)) {
    throw new Error("The film section is missing.");
}

function updateFilmVisibility(filmIsVisible) {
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

galleryMedia.videos.forEach((video) => {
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
    videoGrid.append(card);
});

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
            layoutGalleryMasonry();
        }
    });
});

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
        errorMessage.hidden = galleryMedia.streamConfigured;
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

/* ===== Debu di berkas cahaya: titik kecil melayang sangat pelan
   di seluruh situs, seperti debu yang terlihat di ruangan sore yang
   disinari matahari. Digambar di canvas dengan sprite lembut,
   kedalaman berlapis, dan kedipan halus — atmosfer, bukan dekorasi.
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

    const PALETTE = ["255, 246, 224", "228, 204, 160"];

    /* Sprite titik cahaya lembut (radial gradient), tiga ukuran:
     * kecil dan tajam sampai besar dan sedikit burek seperti bokeh. */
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
            /* jatuh 2–6 px per detik: butuh menit untuk melintasi layar,
               jadi terasa melayang, bukan "turun" */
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
