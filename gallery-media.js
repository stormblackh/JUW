const drivePhotoUrl = (fileId) =>
    `https://lh3.googleusercontent.com/d/${fileId}=w1600`;

// Paste the deployed Cloudflare Worker URL here.
const driveVideoProxyBaseUrl = "https://gallery-media.eniyang9000.workers.dev";
const driveVideoUrl = (fileId) =>
    driveVideoProxyBaseUrl ? `${driveVideoProxyBaseUrl.replace(/\/+$/, "")}/video/${fileId}` : "";
const driveVideoPosterUrl = (fileId) =>
    `https://lh3.googleusercontent.com/d/${fileId}=w1000`;

const drivePhotoIds = [
    "1IuRapvmBDnAefPN0cHoB8oEI4JXpMKSc",
    "1axLTJTalCAPHhWPfegQyUn55mRWZyTsv",
    "1XWbCbLEvyNsXfJH9MNUntwl3QX-x4vBX",
    "1fSYFRH-jUIkg50EhPcC-nLFkK1YXt4pI",
    "1mpEw97JEAS6ES6CDTbV6tHHLsnBaFFRI",
    "1MEsIibTBc7nQjeyZtMd7UOQKcure6SJM",
    "1c9d2rox6LG5JUJU9GGuSXkj-tn0-ZmhA",
    "1L052bdGMB3CJ58XbExQLUKUXsti9MIbW",
    "1Ee35NcusvUpzlhEiU41BGjfgn1RyxPsI",
    "1w4FoNsW04iCp-F7Ch-Wab7KoMJ_edjiR",
    "1puhLbiQqRyUdvJmoMWzZZRlDbloesrjV",
    "1aSIBRaqAnwTEALBU892T5W85pxFU1F5Q",
    "1MvXKDCP3X6AhuqCoBSYeluhrIuUK5S_W",
    "1jxPZkiHoHY2jt18ovo2aZCiGsF6lL5dh",
    "1pAif9exUUmefOFAXkGcur1PJo0_PHVMw",
    "1Zl6QKo-XC--xWc7JscM5Wn5znfNfyauu",
    "1kiLHHSZ2bR5vW2dtZq1xwfCS_gO30vgd",
    "1DidsOUr3krqPNpYaOSE01Ao8m9L8cJHD",
    "1_52YPHDJ7FvgD4q818Fo4tTY0opLwsy4",
    "11WhpozMmyJ_beO_2wbSnCmQsATRLVPg2",
    "14OsIVlyf6GwN5ntuwUm0DGPN-TWE9IzJ",
    "1aAOALL-Dib1-msVurO-VclbIZ5uGZ0Ob",
    "1XkPMqZyDnGWRfdKRGYXKXiPW4elACkFX",
    "1sUnIZd16Mlk8A3UWG0fxoOD-45VpSrkr",
    "1uwVi3fFsPcJmepoSamBllSt6RQ0vzbtZ",
    "1LgIdCuugAdPE9_-0pBwGxCQwOYNyxevj",
    "17tBX1poKKcbrMUq-2uzscqBzsVdmFocN",
    "1tFKBnQLJi8Ya-zAsharU1Mcp4ckL8lAW",
    "1bCP-IKTYGgMiYPXXrt-anldIc5CaNZK4",
    "1VMlV08kIWy1Be6lqPs7dfgZdsue-2nqa",
    "1vQ3xCiWBSiafRFOg241rD46XDrp5tWTk",
    "1yOzwiVIDQ4eR0fjt3sjTFZyhN6kAlV6t",
    "1y6lq0VkPD2nGxMvD9-1usZyIFVSnYlqv",
    "1EpDcHqLGWAk1i9mYNpbsO7fGCL69smEF",
    "1NrU__G8TCt5XUZmh1yRKY3jkV6vpxQP3",
    "1kiTmAZiIA03ECzeR8cajjJRLjw8YAP2e",
    "1tdtPSYEv3M1Z5edJw0JHtViFlQKbcWS7",
    "1X95dhQQehrSv6ap6ZIt8djJgbAo9el5v",
    "1pJaAytAYP34c91Zoi71ATssw0Nd2pngh",
    "1M5gbQLDePCSTeT277XXKSw52QmCXT2zN",
    "1zF6iUS1MlZhVw1qQ9Pwk83EkXa5ZDkW7",
    "1Z-HjCMO_VfaSnYX034NMV_32zsenF_OJ",
    "1h15BGJRDPcrKBd6C7nPmchKwjiJxbhvz",
    "1CxQFgcqHHZXgW5ybC_QJ3p0mNdDmBq_g",
    "1jWw0M6_cZNdepcOENehpyATJqsX8KaNs",
    "1rw6rNoTm264Nb2Kuj4D1c5Ls0Kg2-9R-",
    "1jbYWcLQlMYlWrQthzrAnZexK2Z8pRVrI",
    "1sLICEFCQiEImjoFW0C1OYptBipAPPczq",
    "1XfbMxe2Ln0ob9w-GYhI1e1-1XlpHJNen",
    "1gvBptA8MlnTDCWYmuhZpQw4I6cxUuVvh",
];

const driveVideoIds = [
    "1PmsStxQyqX_4cQ7wEWLeVDJ4EQAgh0rY",
    "1dDvJCB8xLTZe3_1bQnARMByk3T6Hoz4H",
    "1RCtMRUJ2YY8YvltSreagznEt6J-4uV9W",
    "1-Syh5j3hpC1P9yzOc7DnN1oHiN-IvRu4",
    "1Yrx2OzyZjvOyfahMx7WMNMD3krOm-d1u",
    "1IfYS8n3Vd9phXQ7s4Dys_IGUbbSn7Unm",
    "1UpyE7hVj_D7tn0ARM-gbvMEJnLJ_Uz42",
    "1be0k_-IH80zenTVpznBBsSeh0NmxxSdL",
    "1_M3U0A8L_W9sACYGsXot1zMY6qD85xMp",
    "1b0sCBr3EcKMM2p0CwNTdEXc7lOvDfvX7",
    "1onpNTLcXOGVEjeikxQKZ_-BTvp51Vz1G",
];

const photoDimensions = [
    [1080, 1068], [1080, 1064], [1080, 800], [1080, 1066], [1060, 1060],
    [1080, 1070], [1000, 750], [1000, 750], [1000, 750], [1000, 750],
    [1000, 750], [1000, 750], [1000, 1500], [1000, 1500], [1000, 750],
    [1000, 750], [1000, 1333], [1000, 750], [1000, 750], [1000, 562],
    [1000, 1332], [1000, 751], [1000, 751], [1000, 750], [1000, 1333],
    [1000, 750], [1000, 562], [1000, 750], [1000, 750], [1000, 1333],
    [1000, 750], [1000, 1333], [1000, 750], [1000, 750], [1000, 750],
    [1000, 750], [1000, 750], [1000, 750], [1000, 1333], [1000, 1333],
    [1000, 1333], [1000, 750], [1000, 1333], [1000, 1333], [1000, 750],
    [1000, 1778], [1000, 1778], [1000, 562], [1000, 717], [1000, 759],
    [1000, 1481], [1000, 1496], [1000, 563], [1000, 745], [1000, 747],
    [1000, 561], [1000, 1333], [1000, 1333], [1000, 563], [1000, 1333],
    [1000, 1333], [1000, 562], [960, 1280], [960, 1280], [960, 1280],
    [960, 1280], [960, 1280], [960, 1280], [960, 1280], [960, 1280],
    [1000, 1333], [1000, 1333], [1000, 750], [1000, 750], [1000, 1333],
    [1000, 750], [1000, 1333], [1000, 1333], [1000, 1333], [1000, 1333],
    [1000, 1333], [1000, 563], [1000, 1776], [1000, 1776], [1000, 1776],
    [1000, 1776], [1000, 563], [1000, 563], [1000, 563], [1000, 563],
    [1000, 1778], [1000, 1332], [1000, 562], [1000, 562], [1000, 1778],
    [1000, 1778], [1000, 562], [1000, 667], [1000, 667], [1000, 667],
    [1000, 667], [1000, 1333], [1000, 1333], [1000, 1333], [1000, 1333],
    [1000, 562], [1000, 750],
];

const photos = Array.from({ length: drivePhotoIds.length }, (_, index) => {
    const number = index + 1;
    const localPrefix = number <= 44 ? "image" : "photo";
    const localPath = `img/gallery/${localPrefix}-${String(number).padStart(3, "0")}.jpg`;
    const [width, height] = photoDimensions[index];

    return {
        src: drivePhotoUrl(drivePhotoIds[index]),
        localPath,
        alt: `Foto kenangan ${number}`,
        width,
        height,
    };
});

const videoDimensions = [
    [848, 480], [848, 480], [480, 864], [848, 478], [640, 360],
    [848, 480], [480, 864], [368, 368], [480, 864], [640, 360], [640, 360],
];

const videos = Array.from({ length: driveVideoIds.length }, (_, index) => {
    const [width, height] = videoDimensions[index];
    const number = index + 1;

    return {
        label: number <= 9
            ? `Putar video kenangan ${number + 1}`
            : `Putar video WhatsApp ${number - 9}`,
        poster: driveVideoPosterUrl(driveVideoIds[index]),
        src: driveVideoUrl(driveVideoIds[index]),
        width,
        height,
    };
});

window.galleryMedia = {
    photos,
    videos,
    film: {
        src: driveVideoUrl("1b3nEaytH5qRl1veJ9k0rCt01XkU8rsq8"),
    },
    streamConfigured: Boolean(driveVideoProxyBaseUrl),
};
