const API_URL = 'https://api-web-360v1-production.up.railway.app/';

const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const cancelBtn = document.getElementById('cancelBtn');
const folderBtn = document.getElementById('folderBtn');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
const urlInput = document.getElementById('urlInput');
const qualitySelect = document.getElementById('qualitySelect');
const formatSelect = document.getElementById('formatSelect');
const videoTitle = document.getElementById('videoTitle');
const videoAuthor = document.getElementById('authorName');
const authorAvatar = document.getElementById('authorAvatar');
const thumbnailPlaceholder = document.getElementById('thumbnailPlaceholder');
const platformBadge = document.getElementById('platformBadge');
const platformTabs = document.querySelectorAll('.platform-tab');
const clearBtn = document.getElementById('clearBtn');
const previewCard = document.getElementById('previewCard');
const durationBadge = document.getElementById('durationBadge');
const videoStats = document.getElementById('videoStats');
const sizeBadge = document.getElementById('sizeBadge') || null;

let currentTaskId = null;
let progressInterval = null;
let currentPlatform = 'youtube';

const PLATFORM_CONFIG = {
    youtube: {
        placeholder: 'Collez le lien YouTube ici...',
        sampleUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        badgeText: 'YT',
        badgeClass: '',
        detect: (url) => /youtube\.com|youtu\.be/i.test(url),
        sample: {
            title: 'lofi hip hop radio - beats to relax/study to ☕️',
            author: 'Lofi Girl',
            initials: 'L'
        }
    },
    tiktok: {
        placeholder: 'Collez le lien TikTok ici...',
        sampleUrl: 'https://www.tiktok.com/@user/video/1234567890',
        badgeText: 'TT',
        badgeClass: 'tiktok',
        detect: (url) => /tiktok\.com|vm\.tiktok/i.test(url),
        sample: {
            title: 'Amazing dance challenge that went viral 🔥 #fyp #viral',
            author: '@creator.vibes',
            initials: 'CV'
        }
    },
    facebook: {
        placeholder: 'Collez le lien Facebook ici...',
        sampleUrl: 'https://www.facebook.com/watch/?v=1234567890',
        badgeText: 'FB',
        badgeClass: 'facebook',
        detect: (url) => /facebook\.com|fb\.watch/i.test(url),
        sample: {
            title: 'Incroyable moment capturé lors du mariage 📸',
            author: 'Moments Partagés',
            initials: 'MP'
        }
    }
};

function switchPlatform(platform) {
    if (!PLATFORM_CONFIG[platform]) return;

    currentPlatform = platform;
    const config = PLATFORM_CONFIG[platform];

    platformTabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.platform === platform);
    });

    urlInput.placeholder = config.placeholder;

    platformBadge.textContent = config.badgeText;
    platformBadge.className = 'platform-badge';
    if (config.badgeClass) {
        platformBadge.classList.add(config.badgeClass);
    }

    videoTitle.textContent = config.sample.title;
    videoAuthor.textContent = config.sample.author;
    authorAvatar.innerHTML = `<span>${config.sample.initials}</span>`;
    authorAvatar.style.backgroundImage = '';
    authorAvatar.textContent = '';
    authorAvatar.innerHTML = `<span>${config.sample.initials}</span>`;

    previewCard.style.animation = 'none';
    previewCard.offsetHeight;
    previewCard.style.animation = 'fadeInUp 0.5s ease both';

    thumbnailPlaceholder.style.backgroundImage = '';
    thumbnailPlaceholder.style.backgroundSize = '';
    thumbnailPlaceholder.style.backgroundPosition = '';

    if (durationBadge) durationBadge.innerHTML = '<i class="fa-regular fa-clock"></i> 03:45';
    if (videoStats) videoStats.innerHTML = '<i class="fa-solid fa-eye"></i> 12 M vues · <i class="fa-regular fa-clock"></i> Il y a 2 ans';
    if (sizeBadge) sizeBadge.innerHTML = '<i class="fa-solid fa-database"></i> ~245 MB';
}

function detectPlatform(url) {
    for (const [platform, config] of Object.entries(PLATFORM_CONFIG)) {
        if (config.detect(url)) {
            return platform;
        }
    }
    return null;
}

function updateClearButton() {
    if (urlInput.value.length > 0) {
        clearBtn.classList.add('visible');
    } else {
        clearBtn.classList.remove('visible');
    }
}

async function fetchVideoInfo() {
    const url = urlInput.value.trim();
    if (!url) return;

    const detected = detectPlatform(url);
    if (detected && detected !== currentPlatform) {
        switchPlatform(detected);
    }

    try {
        const response = await fetch(`${API_URL}/api/video-info`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });

        if (!response.ok) {
            let msg = 'Impossible de récupérer les infos';
            try {
                const err = await response.json();
                if (err?.detail) msg = err.detail;
            } catch (_) { /* ignore */ }
            videoTitle.textContent = '⚠️ ' + msg;
            videoAuthor.textContent = 'URL invalide ou indisponible';
            return;
        }

        const data = await response.json();
        videoTitle.textContent = data.title;
        videoAuthor.textContent = data.author;

        if (data.channel_thumbnail) {
            authorAvatar.innerHTML = '';
            authorAvatar.style.backgroundImage = `url(${data.channel_thumbnail})`;
            authorAvatar.style.backgroundSize = 'cover';
            authorAvatar.style.backgroundPosition = 'center';
            authorAvatar.style.backgroundColor = 'transparent';
        } else {
            authorAvatar.style.backgroundImage = '';
            authorAvatar.style.backgroundColor = '';
            const initials = data.author
                .replace(/[^\w\s]/g, '')
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map(w => w[0]?.toUpperCase() || '')
                .join('') || data.author[0]?.toUpperCase() || 'U';
            authorAvatar.innerHTML = `<span>${initials}</span>`;
        }

        if (data.thumbnail) {
            thumbnailPlaceholder.style.backgroundImage = `url(${data.thumbnail})`;
            thumbnailPlaceholder.style.backgroundSize = 'cover';
            thumbnailPlaceholder.style.backgroundPosition = 'center';
        }

        if (durationBadge && data.duration) {
            durationBadge.innerHTML = `<i class="fa-regular fa-clock"></i> ${data.duration}`;
        }

        if (videoStats) {
            const parts = [];
            if (data.views) parts.push(`<i class="fa-solid fa-eye"></i> ${data.views}`);
            if (data.upload_date) parts.push(`<i class="fa-regular fa-clock"></i> ${data.upload_date}`);
            if (parts.length) {
                videoStats.innerHTML = parts.join(' · ');
            }
        }
    } catch (error) {
        console.error('Erreur:', error);
        videoTitle.textContent = '⚠️ Erreur réseau - API non disponible';
    }
}

async function startDownload() {
    const url = urlInput.value.trim();
    if (!url) {
        urlInput.style.animation = 'none';
        urlInput.offsetHeight;
        urlInput.style.animation = 'shake 0.5s ease';
        urlInput.focus();
        return;
    }

    const detected = detectPlatform(url);
    if (detected && detected !== currentPlatform) {
        switchPlatform(detected);
    }

    let quality = '1080p';
    const qualityMatch = qualitySelect.value.match(/\d+p/);
    if (qualityMatch) quality = qualityMatch[0];

    const format = formatSelect.value.toLowerCase();

    try {
        progressText.textContent = '0%';
        progressBar.style.width = '0%';
        progressText.style.color = '';

        startBtn.style.pointerEvents = 'none';
        startBtn.style.opacity = '0.7';

        const response = await fetch(`${API_URL}/api/download`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, quality, format })
        });

        if (!response.ok) throw new Error('Erreur lors du téléchargement');

        const data = await response.json();
        currentTaskId = data.task_id;

        startProgressTracking();
    } catch (error) {
        console.error('Erreur:', error);
        progressText.textContent = 'Erreur';
        progressText.style.color = 'var(--danger)';
        startBtn.style.pointerEvents = '';
        startBtn.style.opacity = '';
    }
}

function startProgressTracking() {
    if (progressInterval) clearInterval(progressInterval);

    progressInterval = setInterval(async () => {
        if (!currentTaskId) return;

        try {
            const response = await fetch(`${API_URL}/api/progress/${currentTaskId}`);
            const data = await response.json();

            progressBar.style.width = data.progress + '%';
            progressText.textContent = data.progress + '%';

            if (data.status === 'completed') {
                clearInterval(progressInterval);
                progressText.textContent = 'Terminé!';
                progressText.style.color = 'var(--success)';
                startBtn.style.pointerEvents = '';
                startBtn.style.opacity = '';

                progressBar.style.animation = 'none';
                progressBar.offsetHeight;
                progressBar.style.animation = 'pulse 0.6s ease';

                downloadFile();
            } else if (data.status === 'processing') {
                progressText.textContent = Math.round(data.progress) + '%';
            } else if (data.status === 'error') {
                clearInterval(progressInterval);
                progressText.style.color = 'var(--danger)';
                const errShort = (data.error || 'Erreur inconnue').slice(0, 80);
                progressText.textContent = 'Erreur: ' + errShort;
                startBtn.style.pointerEvents = '';
                startBtn.style.opacity = '';
                console.error('Erreur:', data.error);
            }
        } catch (error) {
            console.error('Erreur de suivi:', error);
        }
    }, 500);
}

function downloadFile() {
    if (!currentTaskId) return;

    const downloadUrl = `${API_URL}/api/download/${currentTaskId}/file`;
    window.open(downloadUrl, '_blank');
}

async function cancelDownload() {
    if (!currentTaskId) {
        progressBar.style.width = '0%';
        progressText.textContent = '0%';
        progressText.style.color = '';
        return;
    }

    try {
        await fetch(`${API_URL}/api/download/${currentTaskId}`, {
            method: 'DELETE'
        });

        clearInterval(progressInterval);
        progressBar.style.width = '0%';
        progressText.textContent = '0%';
        progressText.style.color = '';
        currentTaskId = null;
        startBtn.style.pointerEvents = '';
        startBtn.style.opacity = '';
    } catch (error) {
        console.error('Erreur:', error);
    }
}

function pauseDownload() {
    if (!currentTaskId) return;
    console.log('Pause not implemented in API');
}

platformTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const platform = tab.dataset.platform;
        switchPlatform(platform);
    });
});

urlInput.addEventListener('input', updateClearButton);

clearBtn.addEventListener('click', (e) => {
    e.preventDefault();
    urlInput.value = '';
    updateClearButton();
    urlInput.focus();

    const config = PLATFORM_CONFIG[currentPlatform];
    videoTitle.textContent = config.sample.title;
    videoAuthor.textContent = config.sample.author;
    authorAvatar.style.backgroundImage = '';
    authorAvatar.style.backgroundColor = '';
    authorAvatar.innerHTML = `<span>${config.sample.initials}</span>`;
    thumbnailPlaceholder.style.backgroundImage = '';
    if (durationBadge) durationBadge.innerHTML = '<i class="fa-regular fa-clock"></i> 03:45';
    if (videoStats) videoStats.innerHTML = '<i class="fa-solid fa-eye"></i> 12 M vues · <i class="fa-regular fa-clock"></i> Il y a 2 ans';
    if (sizeBadge) sizeBadge.innerHTML = '<i class="fa-solid fa-database"></i> ~245 MB';
});

startBtn.addEventListener('click', startDownload);
cancelBtn.addEventListener('click', cancelDownload);
pauseBtn.addEventListener('click', pauseDownload);
folderBtn.addEventListener('click', downloadFile);

let infoFetchTimeout = null;
function scheduleInfoFetch(delay = 350) {
    if (infoFetchTimeout) clearTimeout(infoFetchTimeout);
    infoFetchTimeout = setTimeout(() => {
        if (urlInput.value.trim()) {
            fetchVideoInfo();
        }
    }, delay);
}

urlInput.addEventListener('blur', () => {
    if (urlInput.value.trim()) {
        fetchVideoInfo();
    }
});

urlInput.addEventListener('paste', () => {
    scheduleInfoFetch(250);
});

urlInput.addEventListener('input', () => {
    if (urlInput.value.trim().length > 10) {
        scheduleInfoFetch(800);
    }
});

urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        startDownload();
    }
});

updateClearButton();
