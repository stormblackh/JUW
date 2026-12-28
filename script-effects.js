/* ============================================================
   SCRIPT-EFFECTS.JS — conveyor anak-anak, reveal scroll, viewer
   media (zoom foto / putar video), serbuk cahaya, dan musik
   latar.

   Dipisahkan dari script-player.js supaya tiap file ramping;
   urutan muat: script.js -> script-player.js -> script-effects.js
   ============================================================ */

/* ===== Pita foto penutup: dua conveyor berisi foto anak-anak
   (kidEntries di gallery-media.js) — baris atas mengalir ke
   kiri, baris bawah ke kanan. Kalau kosong, section penutup
   pakai kertas polos. ===== */

const closingConveyor = document.querySelector(".closing-conveyor");
const kidsPhotos = Array.isArray(galleryMedia.kidsPhotos) ? galleryMedia.kidsPhotos : [];

if (kidsPhotos.length && closingConveyor instanceof HTMLElement) {
    const tracks = Array.from(
        closingConveyor.querySelectorAll(".closing-conveyor-track")
    );

    /* Loop -50% mulus butuh jumlah salinan GENAP dari set foto;
       set yang pendek diduplikasi sampai cukup lebar melintasi
       layar terlebar sekalipun. */
    const buildTrack = (track, list) => {
        let copies = Math.max(2, Math.ceil(24 / list.length));
        if (copies % 2) {
            copies += 1;
        }
        const fragment = document.createDocumentFragment();
        for (let round = 0; round < copies; round += 1) {
            list.forEach((photo) => {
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
        }
        track.append(fragment);
    };

    const firstRow = kidsPhotos;
    const secondRow = [...kidsPhotos].reverse();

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

/* Tab Foto/Video sudah dihapus dari galeri — panel foto selalu
   tampil; layout masonry tetap dihitung ulang saat resize. */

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
