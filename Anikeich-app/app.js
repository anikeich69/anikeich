// Каталог стали Anikeich (разделы). Цены из prices.js; если файл не загрузился — используем запасной прайс
if (typeof PIPE_PRICE_TABLE === 'undefined') {
    var PIPE_PRICE_TABLE = {
        '20x20x1.5': 96, '40x40x2': 224, '60x60x2': 390
    };
}
function pipeKey(a, b, t) {
    const ts = String(t).replace(',', '.');
    return b ? `${a}x${b}x${ts}` : `${a}x${a}x${ts}`;
}

let sections = [];
let itemsIndex = {};
let currentSectionId = null;
/** После перехода из поиска — прокрутить к этой позиции в разделе */
let scrollToItemIdAfterRender = null;

// Корзина
let basket = [];

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    try {
        sections = createSections();
        itemsIndex = indexItems(sections);
    } catch (e) {
        console.warn('Каталог: не удалось загрузить разделы', e);
    }
    loadBasketFromStorage();
    updateBasketBadge();
    initBrandLogo();
    initPaymentQR();
    initNavigation();
    initCatalogNavigation();
    try {
        renderCatalog();
    } catch (e) {
        console.warn('Каталог: ошибка отрисовки', e);
        const list = document.getElementById('catalog-list');
        if (list) {
            list.innerHTML = '<p class="empty-message">Каталог временно недоступен. Обновите страницу.</p>';
        }
    }
    renderBasket();
    initOrderForm();
    initDeliveryAddressAutocomplete();
    window.__anikeichReady = true;
});

const LOGO_STORAGE_KEY = 'anikeich_logo';
const CUSTOMER_STORAGE_KEY = 'anikeich_customer';
const PAY_QR_STORAGE_KEY = 'anikeich_payment_qr';
var DEFAULT_PAYMENT_QR_PATH = 'assets/payment-qr.png';
var PAYMENT_QR_PLACEHOLDER = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

// Уведомления о заказе: зарегистрируйте форму на https://formspree.io — письма придут на указанную там почту (например anikeich91@mail.ru). Чтобы клиенту приходило подтверждение на его email: в настройках формы Formspree включите «Confirmations» и укажите шаблон письма (в нём можно использовать поле message — там весь текст заказа).
const FORMSPREE_FORM_ID = ''; // вставьте сюда ID формы (например mjvqpnqz), иначе заказы никуда не отправляются

function initBrandLogo() {
    const imgEl = document.getElementById('brand-logo-img');
    const textEl = document.getElementById('brand-logo-text');
    const fileInput = document.getElementById('brand-logo-file');
    const addLabel = document.querySelector('.brand-logo-add');
    if (!imgEl || !textEl) return;

    function showLogo(src) {
        imgEl.src = src;
        imgEl.classList.remove('hidden');
        textEl.classList.add('hidden');
        if (addLabel) addLabel.classList.add('hidden');
    }
    function showText() {
        imgEl.classList.add('hidden');
        textEl.classList.remove('hidden');
        if (addLabel) addLabel.classList.remove('hidden');
    }

    // Один раз убираем старый логотип из памяти, чтобы подтянулся новый logo.jpg
    try {
        if (!localStorage.getItem('anikeich_logo_switched')) {
            localStorage.removeItem(LOGO_STORAGE_KEY);
            localStorage.setItem('anikeich_logo_switched', '1');
        }
    } catch (_) {}

    // 1) Сначала сохранённый с кнопки «Добавить логотип», иначе — из папки (logo.jpg первым)
    try {
        const saved = localStorage.getItem(LOGO_STORAGE_KEY);
        if (saved && saved.startsWith('data:image/')) {
            showLogo(saved);
            return;
        }
    } catch (_) {}

    // 2) Логотип из папки проекта
    showText();
    const paths = ['assets/logo.jpg', 'assets/logo.svg', 'assets/logo.png', 'logo.png'];
    let i = 0;
    function tryNextPath() {
        if (i >= paths.length) return;
        const path = paths[i++];
        imgEl.onerror = tryNextPath;
        imgEl.onload = function() { imgEl.onerror = null; showLogo(path); };
        imgEl.src = path + '?t=' + Date.now();
    }
    imgEl.onerror = tryNextPath;
    imgEl.onload = function() { imgEl.onerror = null; showLogo(imgEl.src); };
    imgEl.src = paths[0] + '?t=' + Date.now();

    // 3) Кнопка «Добавить логотип с картинки» — выбор файла с компьютера
    if (fileInput && addLabel) {
        fileInput.addEventListener('change', function() {
            const file = this.files && this.files[0];
            if (!file || !file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = function() {
                const dataUrl = reader.result;
                try { localStorage.setItem(LOGO_STORAGE_KEY, dataUrl); } catch (_) {}
                showLogo(dataUrl);
            };
            reader.readAsDataURL(file);
            this.value = '';
        });
    }
}

function initPaymentQR() {
    const formImg = document.getElementById('payment-qr-form-img');
    const qrBlock = document.getElementById('payment-qr-block');

    try {
        var saved = localStorage.getItem(PAY_QR_STORAGE_KEY);
        if (formImg) {
            if (saved && saved.startsWith('data:image/')) formImg.src = saved;
            else formImg.src = PAYMENT_QR_PLACEHOLDER;
        }
    } catch (_) {}

    const paymentRadios = document.querySelectorAll('input[name="payment"]');
    paymentRadios.forEach(function(radio) {
        radio.addEventListener('change', function() {
            if (!qrBlock || !formImg) return;
            if (this.value === 'qr') {
                var s;
                try { s = localStorage.getItem(PAY_QR_STORAGE_KEY); } catch (_) { s = null; }
                if (s && s.startsWith('data:image/')) {
                    formImg.src = s;
                    qrBlock.classList.remove('hidden');
                } else {
                    formImg.src = PAYMENT_QR_PLACEHOLDER;
                    qrBlock.classList.remove('hidden');
                }
            } else {
                qrBlock.classList.add('hidden');
            }
        });
    });

    if (formImg) {
        try {
            var s = localStorage.getItem(PAY_QR_STORAGE_KEY);
            if (s && s.startsWith('data:image/')) formImg.src = s;
            else formImg.src = PAYMENT_QR_PLACEHOLDER;
        } catch (_) {}
    }
}

async function extractXmpThumbnailBase64(path) {
    const resp = await fetch(path, { cache: 'no-store' });
    if (!resp.ok) return null;
    const buf = await resp.arrayBuffer();

    // Декодируем “как получится”: XMP обычно в ASCII/UTF-8 и лежит открытым XML.
    let text = '';
    try {
        text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    } catch (_) {
        text = new TextDecoder().decode(buf);
    }

    // 1) Пытаемся достать миниатюру из XMP
    const m = text.match(/<xmpGImg:image[^>]*>([\s\S]*?)<\/xmpGImg:image>/i);
    let raw = m ? m[1] : '';

    // 2) Если тегов нет (редко), ищем первый base64 JPEG после '/9j/'
    if (!raw) {
        const idx = text.indexOf('/9j/');
        if (idx !== -1) {
            raw = text.slice(idx, idx + 200000); // ограничение, чтобы не схватить весь файл
        }
    }

    if (!raw) return null;

    // В AI/PDF XMP часто встречается &#xA; и переносы — убираем.
    const cleaned = raw
        .replace(/&#xA;/gi, '')
        .replace(/&#xD;/gi, '')
        .replace(/&amp;#xA;/gi, '')
        .replace(/&amp;#xD;/gi, '')
        .replace(/\s+/g, '')
        .replace(/[^A-Za-z0-9+/=]/g, ''); // оставляем только base64-символы

    if (!cleaned.startsWith('/9j/') || cleaned.length < 1000) return null;
    return cleaned;
}

async function extractEpsPreviewDataUrl(path) {
    const resp = await fetch(path, { cache: 'no-store' });
    if (!resp.ok) return null;
    const text = await resp.text();

    // EPS Preview section format:
    // %%BeginPreview: <w> <h> <d> <lines>
    // <hex data ...>
    // %%EndPreview
    const m = text.match(/%%BeginPreview:\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/i);
    if (!m) return null;
    const width = parseInt(m[1], 10);
    const height = parseInt(m[2], 10);
    const depth = parseInt(m[3], 10);
    const lines = parseInt(m[4], 10);
    if (!width || !height || !depth || !lines) return null;

    const after = text.slice((m.index ?? 0) + m[0].length);
    const endIdx = after.search(/%%EndPreview/i);
    const previewBlock = endIdx === -1 ? after : after.slice(0, endIdx);
    const previewLines = previewBlock.split(/\r?\n/).filter(Boolean).slice(0, lines);
    if (previewLines.length === 0) return null;

    const hex = previewLines.join('').replace(/[^0-9a-fA-F]/g, '');
    if (hex.length < 32) return null;

    const bytes = hexToBytes(hex);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const imageData = ctx.createImageData(width, height);

    if (depth === 1) {
        // 1-bit bitmap (MSB first), typical: 1 = black, 0 = white
        const rowBytes = Math.ceil(width / 8);
        let src = 0;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const byte = bytes[src + (x >> 3)] ?? 0;
                const bit = 7 - (x & 7);
                const on = ((byte >> bit) & 1) === 1;
                const v = on ? 0 : 255;
                const i = (y * width + x) * 4;
                imageData.data[i + 0] = v;
                imageData.data[i + 1] = v;
                imageData.data[i + 2] = v;
                imageData.data[i + 3] = 255;
            }
            src += rowBytes;
        }
    } else if (depth === 8) {
        // 8-bit grayscale, row padded to byte boundary
        const rowBytes = width;
        let src = 0;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const v = bytes[src + x] ?? 255;
                const i = (y * width + x) * 4;
                imageData.data[i + 0] = v;
                imageData.data[i + 1] = v;
                imageData.data[i + 2] = v;
                imageData.data[i + 3] = 255;
            }
            src += rowBytes;
        }
    } else {
        // другие глубины встречаются редко
        return null;
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL('image/png');
}

function hexToBytes(hex) {
    const len = Math.floor(hex.length / 2);
    const out = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        out[i] = parseInt(hex.substr(i * 2, 2), 16);
    }
    return out;
}

async function cropLogoFromImage(src) {
    const img = await loadImage(src);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Кадрирование под логотип (проценты от изображения визитки).
    // Подобрано под "квадратную" визитку 1024×1024.
    const W = img.naturalWidth || img.width;
    const H = img.naturalHeight || img.height;
    const x = Math.round(W * 0.04);
    const y = Math.round(H * 0.10);
    const w = Math.round(W * 0.62);
    const h = Math.round(H * 0.18);

    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, x, y, w, h, 0, 0, w, h);

    return canvas.toDataURL('image/png');
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Не удалось загрузить изображение: ' + src));
        img.src = src;
    });
}

function createSections() {
    /** @type {Array<{id:string,name:string,subtitle?:string,items:Array<{id:string,name:string,prices:Record<string,number>,defaultUnit:string,steps?:Record<string,number>}>}>} */
    const sectionsData = [];

    // 1) Труба профильная квадратная
    const squarePipes = [];
    Object.keys(PIPE_PRICE_TABLE).forEach((key) => {
        const parts = key.split('x');
        if (parts.length !== 3) return;
        const a = parseInt(parts[0], 10);
        const b = parseInt(parts[1], 10);
        const t = parts[2];
        if (a !== b) return;
        const price = PIPE_PRICE_TABLE[key];
        const tStr = t.replace('.', ',');
        const id = `pipe-sq-${key.replace(/\./g, '_')}`;
        squarePipes.push({
            id,
            name: `Труба ${a}×${a}, стенка ${tStr} мм`,
            prices: { 'п.м': price },
            defaultUnit: 'п.м',
            steps: { 'п.м': 0.1 }
        });
    });
    squarePipes.sort((x, y) => {
        const na = parseInt(x.name.match(/\d+/), 10);
        const nb = parseInt(y.name.match(/\d+/), 10);
        return na - nb || x.name.localeCompare(y.name);
    });

    // 2) Труба профильная прямоугольная
    const rectPipes = [];
    Object.keys(PIPE_PRICE_TABLE).forEach((key) => {
        const parts = key.split('x');
        if (parts.length !== 3) return;
        const a = parseInt(parts[0], 10);
        const b = parseInt(parts[1], 10);
        const t = parts[2];
        if (a === b) return;
        const price = PIPE_PRICE_TABLE[key];
        const tStr = t.replace('.', ',');
        const id = `pipe-rect-${key.replace(/\./g, '_')}`;
        rectPipes.push({
            id,
            name: `Труба ${a}×${b}, стенка ${tStr} мм`,
            prices: { 'п.м': price },
            defaultUnit: 'п.м',
            steps: { 'п.м': 0.1 }
        });
    });
    rectPipes.sort((x, y) => {
        const ma = x.name.match(/(\d+)×(\d+)/);
        const mb = y.name.match(/(\d+)×(\d+)/);
        if (!ma || !mb) return 0;
        const va = parseInt(ma[1], 10) * 1000 + parseInt(ma[2], 10);
        const vb = parseInt(mb[1], 10) * 1000 + parseInt(mb[2], 10);
        return va - vb;
    });

    sectionsData.push(
        { id: 'pipes-sq', name: 'Труба профильная (квадратная)', subtitle: 'руб./п.м', items: squarePipes },
        { id: 'pipes-rect', name: 'Труба профильная (прямоугольная)', subtitle: 'руб./п.м', items: rectPipes }
    );

    // 3) Листовой материал — дополняем по шагам
    const pricePerTonHotRolled = Math.round(3800 / 0.039);
    const pricePerTon2mm = Math.round(4200 / 0.05);
    const pricePerTon3mm = Math.round(6100 / 0.075);
    // 3 мм 1,49×3 м — 8 000 ₽/лист (вес листа ~0,105 т по площади)
    const weight3mm149x3000 = 0.105;
    const pricePerTon3mm149x3000 = Math.round(8000 / weight3mm149x3000);
    // 4 мм 1,5×3 м — 0,144 т/лист, 11 100 ₽/лист
    const pricePerTon4mm150x3000 = Math.round(11100 / 0.144);
    // 5 мм 1,5×3 м — 0,18 т/лист, 13 500 ₽/лист
    const pricePerTon5mm150x3000 = Math.round(13500 / 0.18);
    // 6 мм 1,5×3 м — 0,216 т/лист, 17 800 ₽/лист
    const pricePerTon6mm150x3000 = Math.round(17800 / 0.216);
    // 8 мм 1,5×3 м — 0,288 т/лист, 22 179 ₽/лист
    const pricePerTon8mm150x3000 = Math.round(22179 / 0.288);
    // 10 мм 1,5×3 м — 0,36 т/лист, 28 223 ₽/лист
    const pricePerTon10mm150x3000 = Math.round(28223 / 0.36);
    // 12 мм 1,5×3 м — 0,43 т/лист, 34 129 ₽/лист
    const pricePerTon12mm150x3000 = Math.round(34129 / 0.43);
    // 16 мм 1,5×3 м — 0,576 т/лист, 49 200 ₽/лист
    const pricePerTon16mm150x3000 = Math.round(49200 / 0.576);
    // 20 мм 1,5×3 м — 0,72 т/лист, 64 295 ₽/лист
    const pricePerTon20mm150x3000 = Math.round(64295 / 0.72);
    const sheets = [
        {
            id: 'sheet-hotrolled-1.5-1250x2500',
            name: 'Лист горячекатаный 1,5 мм 1,25×2,5 м',
            prices: { 'лист': 3800, 'т': pricePerTonHotRolled },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-2-1250x2500',
            name: 'Лист горячекатаный 2 мм 1,25×2,5 м',
            prices: { 'лист': 4200, 'т': pricePerTon2mm },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-3-1250x2500',
            name: 'Лист горячекатаный 3 мм 1,25×2,5 м',
            prices: { 'лист': 6100, 'т': pricePerTon3mm },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-3-1490x3000',
            name: 'Лист горячекатаный 3 мм 1,49×3 м',
            prices: { 'лист': 8000, 'т': pricePerTon3mm149x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-4-1500x3000',
            name: 'Лист горячекатаный 4 мм 1,5×3 м',
            prices: { 'лист': 11100, 'т': pricePerTon4mm150x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-5-1500x3000',
            name: 'Лист горячекатаный 5 мм 1,5×3 м',
            prices: { 'лист': 13500, 'т': pricePerTon5mm150x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-6-1500x3000',
            name: 'Лист горячекатаный 6 мм 1,5×3 м',
            prices: { 'лист': 17800, 'т': pricePerTon6mm150x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-8-1500x3000',
            name: 'Лист горячекатаный 8 мм 1,5×3 м',
            prices: { 'лист': 22179, 'т': pricePerTon8mm150x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-10-1500x3000',
            name: 'Лист горячекатаный 10 мм 1,5×3 м',
            prices: { 'лист': 28223, 'т': pricePerTon10mm150x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-12-1500x3000',
            name: 'Лист горячекатаный 12 мм 1,5×3 м',
            prices: { 'лист': 34129, 'т': pricePerTon12mm150x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-16-1500x3000',
            name: 'Лист горячекатаный 16 мм 1,5×3 м',
            prices: { 'лист': 49200, 'т': pricePerTon16mm150x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        },
        {
            id: 'sheet-hotrolled-20-1500x3000',
            name: 'Лист горячекатаный 20 мм 1,5×3 м',
            prices: { 'лист': 64295, 'т': pricePerTon20mm150x3000 },
            defaultUnit: 'лист',
            steps: { 'лист': 1, 'т': 0.001 }
        }
    ];
    sectionsData.push({ id: 'sheet', name: 'Листовой материал', subtitle: null, items: sheets });

    // 4) Полоса сталь (руб./п.м; 6 м: 20×4 — 420 ₽, 25×4 — 480 ₽, 40×4 — 720 ₽, 50×5 — 1300 ₽)
    const strips = [
        { id: 'strip-20x4', name: 'Полоса сталь 20×4', prices: { 'м': 70 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'strip-25x4', name: 'Полоса сталь 25×4', prices: { 'м': 80 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'strip-40x4', name: 'Полоса сталь 40×4', prices: { 'м': 120 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'strip-50x5', name: 'Полоса сталь 50×5', prices: { 'м': 217 }, defaultUnit: 'м', steps: { 'м': 0.1 } }
    ];
    sectionsData.push({ id: 'strip', name: 'Полоса сталь', subtitle: 'руб./м', items: strips });

    // 5) Квадрат стальной (руб./п.м; 6 м: 10 — 420 ₽, 12 — 670 ₽, 14 — 812 ₽, 16 — 1300 ₽)
    const squares = [
        { id: 'square-10', name: 'Квадрат стальной 10×10', prices: { 'м': 70 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'square-12', name: 'Квадрат стальной 12×12', prices: { 'м': 112 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'square-14', name: 'Квадрат стальной 14×14', prices: { 'м': 135 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'square-16', name: 'Квадрат стальной 16×16', prices: { 'м': 217 }, defaultUnit: 'м', steps: { 'м': 0.1 } }
    ];
    sectionsData.push({ id: 'square', name: 'Квадрат', subtitle: 'руб./п.м', items: squares });

    // 6) Арматура А3 (руб./п.м; 6 м или 11,7 м по позициям)
    const rebars = [
        { id: 'rebar-a3-6', name: 'Арматура А3 Ø6', prices: { 'м': 23 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'rebar-a3-8', name: 'Арматура А3 Ø8', prices: { 'м': 27 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'rebar-a3-10', name: 'Арматура А3 Ø10', prices: { 'м': 31 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'rebar-a3-12', name: 'Арматура А3 Ø12', prices: { 'м': 52 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'rebar-a3-14', name: 'Арматура А3 Ø14', prices: { 'м': 72 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'rebar-a3-16', name: 'Арматура А3 Ø16', prices: { 'м': 95 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'rebar-a3-18', name: 'Арматура А3 Ø18', prices: { 'м': 115 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'rebar-a3-20', name: 'Арматура А3 Ø20', prices: { 'м': 145 }, defaultUnit: 'м', steps: { 'м': 0.1 } }
    ];
    sectionsData.push({ id: 'rebar', name: 'Арматура', subtitle: 'руб./п.м', items: rebars });

    // 7) Швеллер (12 м; руб./п.м)
    const channels = [
        { id: 'channel-6.5', name: 'Швеллер 6,5', prices: { 'м': 617 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-8', name: 'Швеллер 8', prices: { 'м': 650 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-10', name: 'Швеллер 10', prices: { 'м': 717 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-12', name: 'Швеллер 12', prices: { 'м': 954 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-14', name: 'Швеллер 14', prices: { 'м': 1158 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-16', name: 'Швеллер 16', prices: { 'м': 1275 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-18', name: 'Швеллер 18', prices: { 'м': 1575 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-20', name: 'Швеллер 20', prices: { 'м': 2828 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-22', name: 'Швеллер 22', prices: { 'м': 3000 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'channel-24', name: 'Швеллер 24', prices: { 'м': 3833 }, defaultUnit: 'м', steps: { 'м': 0.1 } }
    ];
    sectionsData.push({ id: 'channel', name: 'Швеллер', subtitle: 'руб./п.м', items: channels });

    // 8) Уголок (6 м; руб./п.м)
    const angles = [
        { id: 'angle-25x4', name: 'Уголок 25×4', prices: { 'м': 138 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-32x4', name: 'Уголок 32×4', prices: { 'м': 200 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-40x4', name: 'Уголок 40×4', prices: { 'м': 217 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-45x5', name: 'Уголок 45×5', prices: { 'м': 297 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-63x5', name: 'Уголок 63×5', prices: { 'м': 422 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-75x6', name: 'Уголок 75×6', prices: { 'м': 575 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-80x7', name: 'Уголок 80×7', prices: { 'м': 767 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-90x7', name: 'Уголок 90×7', prices: { 'м': 817 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-100x7', name: 'Уголок 100×7', prices: { 'м': 932 }, defaultUnit: 'м', steps: { 'м': 0.1 } },
        { id: 'angle-125x8', name: 'Уголок 125×8', prices: { 'м': 1417 }, defaultUnit: 'м', steps: { 'м': 0.1 } }
    ];
    sectionsData.push({ id: 'angle', name: 'Уголок', subtitle: 'руб./п.м', items: angles });

    // 9) Алюминий (трубы, лист — цены по запросу)
    const aluminum = [
        { id: 'alum-pipe-round', name: 'Труба алюминиевая круглая', prices: { 'запрос': 0 }, defaultUnit: 'запрос', steps: { 'запрос': 1 } },
        { id: 'alum-pipe-profile', name: 'Труба алюминиевая профильная', prices: { 'запрос': 0 }, defaultUnit: 'запрос', steps: { 'запрос': 1 } },
        { id: 'alum-sheet', name: 'Лист алюминиевый', prices: { 'запрос': 0 }, defaultUnit: 'запрос', steps: { 'запрос': 1 } },
        { id: 'alum-angle', name: 'Уголок алюминиевый', prices: { 'запрос': 0 }, defaultUnit: 'запрос', steps: { 'запрос': 1 } }
    ];
    sectionsData.push({ id: 'aluminum', name: 'Алюминий', subtitle: 'Цены по запросу', items: aluminum });

    // 10) Сваи винтовые + оголовки (по прайс-листу)
    const piles = [
        { id: 'pile-57x1.5', name: 'Свая 57×1,5 м', prices: { 'шт': 1300 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-57x2', name: 'Свая 57×2 м', prices: { 'шт': 1600 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-57x2.5', name: 'Свая 57×2,5 м', prices: { 'шт': 1900 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-57x3', name: 'Свая 57×3 м', prices: { 'шт': 2100 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-76x2', name: 'Свая 76×2 м', prices: { 'шт': 2100 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-76x2.5', name: 'Свая 76×2,5 м', prices: { 'шт': 2400 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-76x3', name: 'Свая 76×3 м', prices: { 'шт': 2800 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-89x2', name: 'Свая 89×2 м', prices: { 'шт': 2400 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-89x2.5', name: 'Свая 89×2,5 м', prices: { 'шт': 2800 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-89x3', name: 'Свая 89×3 м', prices: { 'шт': 3400 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-108x2', name: 'Свая 108×2 м', prices: { 'шт': 3000 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-108x2.5', name: 'Свая 108×2,5 м', prices: { 'шт': 3400 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-108x3', name: 'Свая 108×3 м', prices: { 'шт': 4100 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-102x2.5', name: 'Свая 102×2,5 м', prices: { 'шт': 4800 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-102x3', name: 'Свая 102×3 м', prices: { 'шт': 5400 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-cap-150', name: 'Оголовок 150×150', prices: { 'шт': 350 }, defaultUnit: 'шт', steps: { 'шт': 1 } },
        { id: 'pile-cap-200', name: 'Оголовок 200×200', prices: { 'шт': 500 }, defaultUnit: 'шт', steps: { 'шт': 1 } }
    ];
    sectionsData.push({ id: 'piles', name: 'Сваи', subtitle: 'руб./шт', items: piles });

    return sectionsData;
}

function indexItems(sectionsData) {
    /** @type {Record<string, any>} */
    const map = {};
    sectionsData.forEach((sec) => {
        if (!sec.items) return;
        sec.items.forEach((it) => { map[it.id] = it; });
    });
    return map;
}

function initCatalogNavigation() {
    const backBtn = document.getElementById('catalog-back');
    const searchInput = document.getElementById('catalog-search');

    backBtn.addEventListener('click', () => {
        if (searchInput && searchInput.value.trim()) {
            searchInput.value = '';
            searchInput.focus();
        } else {
            currentSectionId = null;
        }
        renderCatalog();
    });

    if (searchInput) {
        searchInput.addEventListener('input', () => renderCatalog());
        searchInput.addEventListener('search', () => renderCatalog());
    }
}

function setCatalogTitle(text) {
    const title = document.getElementById('catalog-title');
    if (title) title.textContent = text;
}

function setCatalogBackVisible(isVisible) {
    const backBtn = document.getElementById('catalog-back');
    if (!backBtn) return;
    backBtn.classList.toggle('hidden', !isVisible);
}

// Навигация между экранами
function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const screens = document.querySelectorAll('.screen');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetScreen = btn.getAttribute('data-screen');
            
            // Обновляем активные кнопки
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Обновляем активные экраны
            screens.forEach(s => s.classList.remove('active'));
            document.getElementById(targetScreen).classList.add('active');
            
            // Обновляем данные при переключении
            if (targetScreen === 'basket') {
                renderBasket();
            } else if (targetScreen === 'catalog') {
                // Всегда начинаем каталог с меню разделов
                currentSectionId = null;
                renderCatalog();
            } else if (targetScreen === 'order') {
                loadCustomerFromStorage();
                updateOrderSummary();
            }
        });
    });
}

// Иконки для разделов каталога (маленький рисунок: труба, лист, полоса и т.д.)
function getSectionIcon(sectionId) {
    const size = 40;
    const icons = {
        'pipes-sq': `<svg class="catalog-icon catalog-icon-pipe" viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="4" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"/><rect x="10" y="10" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
        'pipes-rect': `<svg class="catalog-icon catalog-icon-pipe" viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="8" width="28" height="16" fill="none" stroke="currentColor" stroke-width="2"/><rect x="8" y="11" width="16" height="10" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
        'sheet': `<svg class="catalog-icon catalog-icon-sheet" viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="6" width="26" height="20" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><line x1="3" y1="14" x2="29" y2="14" stroke="currentColor" stroke-width="1" opacity="0.4"/></svg>`,
        'strip': `<svg class="catalog-icon catalog-icon-strip" viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="11" width="28" height="10" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
        'square': `<svg class="catalog-icon catalog-icon-square" viewBox="0 0 32 32" aria-hidden="true"><rect x="8" y="8" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
        'rebar': `<svg class="catalog-icon catalog-icon-rebar" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 16 h12 M16 10 v12 M12 12 l8 8 M20 12 l-8 8" stroke="currentColor" stroke-width="1" opacity="0.6"/></svg>`,
        'channel': `<svg class="catalog-icon catalog-icon-channel" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26 L6 10 M6 26 L26 26 L26 10" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
        'angle': `<svg class="catalog-icon catalog-icon-angle" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 8 L8 24 L24 24" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
        'aluminum': `<svg class="catalog-icon catalog-icon-aluminum" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="none" stroke="currentColor" stroke-width="1" opacity="0.6"/></svg>`,
        'piles': `<svg class="catalog-icon catalog-icon-piles" viewBox="0 0 32 32" aria-hidden="true"><path d="M14 4 L18 4 L17.5 26 L16 30 L14.5 26 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><line x1="11" y1="10" x2="21" y2="16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="11" y1="18" x2="21" y2="24" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
        'default': `<svg class="catalog-icon catalog-icon-other" viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="10" width="20" height="14" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 10 L16 4 L26 10" fill="none" stroke="currentColor" stroke-width="2"/></svg>`
    };
    return icons[sectionId] || icons['default'];
}

// Нормализация строки для поиска (рус + латиница)
function normalizeForSearch(s) {
    return (s || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

// Поиск по каталогу: возвращает массив { section, item }
function searchCatalog(query) {
    const q = normalizeForSearch(query);
    if (!q) return [];
    const results = [];
    sections.forEach((sec) => {
        if (!sec.items) return;
        const sectionMatch = normalizeForSearch(sec.name).includes(q);
        sec.items.forEach((item) => {
            const itemMatch = normalizeForSearch(item.name).includes(q);
            if (sectionMatch || itemMatch) results.push({ section: sec, item });
        });
    });
    return results;
}

// Рендеринг каталога
function renderCatalog() {
    const catalogList = document.getElementById('catalog-list');
    const searchInput = document.getElementById('catalog-search');
    if (!catalogList) return;
    catalogList.innerHTML = '';

    const searchQuery = searchInput ? searchInput.value.trim() : '';

    // Режим поиска: есть текст в поле поиска
    if (searchQuery) {
        setCatalogBackVisible(true);
        setCatalogTitle('Результаты поиска');
        const results = searchCatalog(searchQuery);
        if (results.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'empty-message';
            empty.textContent = 'Ничего не найдено. Измените запрос.';
            catalogList.appendChild(empty);
            return;
        }
        results.forEach(({ section, item }) => {
            const card = document.createElement('div');
            card.className = 'search-result-card';
            card.innerHTML = `
                <span class="search-result-card-icon">${getSectionIcon(section.id)}</span>
                <div class="search-result-card-body">
                    <div class="search-result-card-name">${item.name}</div>
                    <div class="search-result-card-section">${section.name}</div>
                </div>
            `;
            card.addEventListener('click', () => {
                scrollToItemIdAfterRender = item.id;
                currentSectionId = section.id;
                if (searchInput) searchInput.value = '';
                renderCatalog();
            });
            catalogList.appendChild(card);
        });
        return;
    }

    // Если раздел не выбран — показываем меню разделов
    if (!currentSectionId) {
        setCatalogBackVisible(false);
        setCatalogTitle('Каталог стали');

        sections.forEach((sec) => {
            const card = document.createElement('div');
            card.className = 'section-card';
            card.innerHTML = `
                <span class="section-card-icon">${getSectionIcon(sec.id)}</span>
                <div class="section-card-body">
                    <div class="section-card-title">${sec.name}</div>
                    <div class="section-card-subtitle">${sec.subtitle ? sec.subtitle : 'Открыть раздел'}</div>
                </div>
            `;
            card.addEventListener('click', () => {
                currentSectionId = sec.id;
                renderCatalog();
            });
            catalogList.appendChild(card);
        });
        return;
    }

    // Иначе — показываем товары выбранного раздела
    const section = sections.find(s => s.id === currentSectionId);
    if (!section) {
        currentSectionId = null;
        renderCatalog();
        return;
    }

    setCatalogBackVisible(true);
    setCatalogTitle(section.name);

    section.items.forEach(item => {
        const units = Object.keys(item.prices);
        const hasUnitSelect = units.length > 1;

        const catalogItem = document.createElement('div');
        catalogItem.className = 'catalog-item';
        catalogItem.setAttribute('data-item-id', item.id);
        const isOnRequestItem = Object.values(item.prices).every(p => p === 0);
        catalogItem.innerHTML = `
            <div class="catalog-item-header">
                <span class="catalog-item-icon">${getSectionIcon(section.id)}</span>
                <div class="catalog-item-name">${item.name}</div>
            </div>
            <div class="catalog-item-info">
                <span class="catalog-item-price" id="price-${item.id}"></span>
            </div>
            <div class="catalog-item-controls">
                <div class="control-row">
                    <label for="qty-${item.id}">Количество:</label>
                    <input type="number"
                           id="qty-${item.id}"
                    min="0" 
                    value="${isOnRequestItem ? '1' : '0'}"
                           inputmode="decimal"
                           autocomplete="off">
                    ${hasUnitSelect ? `
                        <select id="unit-${item.id}">
                            ${units.map(u => `<option value="${u}" ${u === item.defaultUnit ? 'selected' : ''}>${u}</option>`).join('')}
                        </select>
                    ` : `<span style="font-weight:700;">${item.defaultUnit}</span>`}
                </div>
                <div class="control-row" style="justify-content: space-between;">
                    <span style="color:#666;">Сумма:</span>
                    <span class="catalog-item-total" id="total-${item.id}">0 ₽</span>
                </div>
            </div>
            <button class="btn btn-primary" id="add-${item.id}">
                В корзину
            </button>
        `;
        catalogList.appendChild(catalogItem);

        // Инициализация шага и отображения цены/суммы
        const qtyInput = document.getElementById(`qty-${item.id}`);
        const unitSelect = hasUnitSelect ? document.getElementById(`unit-${item.id}`) : null;

        const syncCard = () => {
            const unit = unitSelect ? unitSelect.value : item.defaultUnit;
            const price = item.prices[unit];
            const step = (item.steps && item.steps[unit]) ? item.steps[unit] : 0.01;
            const isOnRequest = price === 0;

            qtyInput.step = String(step);
            document.getElementById(`price-${item.id}`).textContent = isOnRequest ? 'По запросу' : `${formatPrice(price)} ₽ / ${unit}`;

            const quantity = parseFloat(qtyInput.value) || 0;
            const total = quantity * price;
            document.getElementById(`total-${item.id}`).textContent = isOnRequest && quantity > 0 ? 'По запросу' : formatPrice(total) + ' ₽';
        };

        qtyInput.addEventListener('input', syncCard);
        if (unitSelect) unitSelect.addEventListener('change', syncCard);
        syncCard();

        // Кнопка "В корзину"
        document.getElementById(`add-${item.id}`).addEventListener('click', () => addToBasket(item.id));
    });

    // Прокрутка к позиции после перехода из поиска
    if (scrollToItemIdAfterRender) {
        const el = catalogList.querySelector('[data-item-id="' + scrollToItemIdAfterRender + '"]');
        if (el) {
            setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
        }
        scrollToItemIdAfterRender = null;
    }
}

function addCustomToBasket(entry) {
    const existing = basket.find(i => i.id === entry.id && i.unit === entry.unit);
    if (existing) {
        existing.quantity += entry.quantity;
    } else {
        basket.push(entry);
    }
    saveBasketToStorage();
    renderBasket();
    updateOrderSummary();
}

// Добавление товара в корзину
function addToBasket(itemId) {
    const item = itemsIndex[itemId];
    if (!item) return;

    const qtyInput = document.getElementById(`qty-${itemId}`);
    const unitSelect = document.getElementById(`unit-${itemId}`);
    const unit = unitSelect ? unitSelect.value : item.defaultUnit;
    const price = item.prices[unit];
    const quantity = parseFloat(qtyInput.value) || 0;

    if (quantity <= 0) {
        alert('Введите количество больше нуля');
        return;
    }

    // В корзине различаем позиции по (id + единица измерения)
    const existingItem = basket.find(i => i.id === itemId && i.unit === unit);

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        basket.push({
            id: item.id,
            name: item.name,
            price: price,
            unit: unit,
            quantity: quantity
        });
    }

    // Сбрасываем поле количества
    qtyInput.value = 0;
    document.getElementById(`total-${itemId}`).textContent = '0 ₽';

    saveBasketToStorage();
    renderBasket();
    updateOrderSummary();
    
    // Переключаемся на экран корзины
    document.querySelector('[data-screen="basket"]').click();
}

// Рендеринг корзины
function renderBasket() {
    const basketList = document.getElementById('basket-list');
    const basketTotal = document.getElementById('total-amount');

    if (basket.length === 0) {
        basketList.innerHTML = '<p class="empty-message">Корзина пуста</p>';
        basketTotal.textContent = '0';
        updateBasketBadge();
        return;
    }

    basketList.innerHTML = '';
        let total = 0;

    basket.forEach((item, index) => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            const isOnRequest = item.price === 0;
            const priceStr = isOnRequest ? 'По запросу' : `${formatPrice(item.price)} ₽ / ${item.unit}`;
            const totalStr = isOnRequest ? 'По запросу' : `${formatPrice(itemTotal)} ₽`;
            const step = (item.unit === 'шт' || item.unit === 'лист' || item.unit === 'запрос') ? 1 : 0.1;

            const basketItem = document.createElement('div');
            basketItem.className = 'basket-item';
            basketItem.innerHTML = `
            <div class="basket-item-header">
                    <div class="basket-item-name">${item.name}</div>
                <button class="basket-item-remove" onclick="removeFromBasket(${index})">×</button>
            </div>
            <div class="basket-item-details">
                ${priceStr}
            </div>
            <div class="basket-item-qty-row">
                <button type="button" class="basket-qty-btn" data-action="minus" data-index="${index}">−</button>
                <span class="basket-qty-value">${formatQty(item.quantity)} ${item.unit}</span>
                <button type="button" class="basket-qty-btn" data-action="plus" data-index="${index}">+</button>
            </div>
            ${item.details ? `<div class="basket-item-details">${item.details}</div>` : ``}
            <div class="basket-item-total">
                ${totalStr}
                </div>
        `;
        basketList.appendChild(basketItem);
    });

    basketList.querySelectorAll('.basket-qty-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'), 10);
            const delta = this.getAttribute('data-action') === 'plus' ? 1 : -1;
            changeBasketQuantity(index, delta);
        });
    });

    basketTotal.textContent = formatPrice(total);
    updateOrderSummary();
    updateBasketBadge();
}

function changeBasketQuantity(index, delta) {
    const step = (basket[index].unit === 'шт' || basket[index].unit === 'лист' || basket[index].unit === 'запрос') ? 1 : 0.1;
    let newQty = basket[index].quantity + delta * step;
    if (newQty <= 0) {
        basket.splice(index, 1);
    } else {
        basket[index].quantity = Math.round(newQty / step) * step;
        if (step >= 1) basket[index].quantity = Math.round(basket[index].quantity);
    }
    saveBasketToStorage();
    renderBasket();
}

function updateBasketBadge() {
    const badge = document.getElementById('basket-badge');
    if (!badge) return;
    const count = basket.length;
    badge.textContent = count;
    badge.classList.toggle('hidden', count === 0);
}

// Удаление товара из корзины
function removeFromBasket(index) {
    basket.splice(index, 1);
    saveBasketToStorage();
    renderBasket();
}

// Очистка корзины
document.getElementById('clear-basket').addEventListener('click', () => {
    if (basket.length === 0) {
        alert('Корзина уже пуста');
        return;
    }

    if (confirm('Вы уверены, что хотите очистить корзину?')) {
        basket = [];
        saveBasketToStorage();
        renderBasket();
        updateOrderSummary();
    }
});

// Сохранение и загрузка всей формы клиента (память полей)
function loadCustomerFromStorage() {
    try {
        var raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
        if (!raw) return;
        var data = JSON.parse(raw);
        var nameEl = document.getElementById('customer-name');
        var phoneEl = document.getElementById('customer-phone');
        var emailEl = document.getElementById('customer-email');
        var deliveryEl = document.getElementById('delivery-needed');
        var addressEl = document.getElementById('delivery-address');
        var unloadingEl = document.getElementById('unloading-needed');
        var commentEl = document.getElementById('order-comment');
        if (nameEl && data.name !== undefined) nameEl.value = data.name;
        if (phoneEl && data.phone !== undefined) phoneEl.value = data.phone;
        if (emailEl && data.email !== undefined) emailEl.value = data.email;
        if (deliveryEl && data.delivery !== undefined) deliveryEl.checked = !!data.delivery;
        if (addressEl && data.delivery_address !== undefined) addressEl.value = data.delivery_address;
        if (unloadingEl && data.unloading !== undefined) unloadingEl.checked = !!data.unloading;
        if (commentEl && data.comment !== undefined) commentEl.value = data.comment;
        if (data.payment) {
            var radio = document.querySelector('input[name="payment"][value="' + data.payment + '"]');
            if (radio) radio.checked = true;
        }
        refreshDeliveryUI();
        updateOrderSummary();
    } catch (_) {}
}

function saveOrderFormToStorage() {
    try {
        var nameEl = document.getElementById('customer-name');
        var phoneEl = document.getElementById('customer-phone');
        var emailEl = document.getElementById('customer-email');
        var deliveryEl = document.getElementById('delivery-needed');
        var addressEl = document.getElementById('delivery-address');
        var unloadingEl = document.getElementById('unloading-needed');
        var commentEl = document.getElementById('order-comment');
        var paymentChecked = document.querySelector('input[name="payment"]:checked');
        var data = {
            name: nameEl ? nameEl.value : '',
            phone: phoneEl ? phoneEl.value : '',
            email: emailEl ? emailEl.value : '',
            delivery: deliveryEl ? deliveryEl.checked : false,
            delivery_address: addressEl ? addressEl.value : '',
            unloading: unloadingEl ? unloadingEl.checked : false,
            comment: commentEl ? commentEl.value : '',
            payment: paymentChecked ? paymentChecked.value : ''
        };
        localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
}

/** Текст заказа для уведомления на почту */
function buildOrderText(options) {
    const { name, phone, basket, total, needDelivery, address, needUnloading, paymentLabel, comment } = options;
    const lines = [
        'Заказ с сайта Аникеич',
        '',
        'Контакт: ' + name + ', тел. ' + phone,
        '',
        'Состав заказа:'
    ];
    basket.forEach(function (item) {
        const sum = item.price * item.quantity;
        const sumStr = item.price === 0 ? 'по запросу' : formatPrice(sum) + ' ₽';
        lines.push('- ' + item.name + ' — ' + formatQty(item.quantity) + ' ' + item.unit + ' — ' + sumStr);
    });
    lines.push('');
    lines.push('Итого: ' + formatPrice(total) + ' ₽');
    lines.push('');
    lines.push('Доставка: ' + (needDelivery ? 'да, адрес: ' + (address || '—') : 'нет'));
    if (needDelivery) lines.push('Время доставки согласуем по телефону.');
    if (needDelivery && needUnloading) lines.push('Разгрузка: нужна');
    lines.push('Оплата: ' + (paymentLabel || '—'));
    if (comment) lines.push('Комментарий: ' + comment);
    return lines.join('\n');
}

/** Отправка заказа на почту через Formspree (вам) и при необходимости подтверждение клиенту на его email */
async function sendOrderNotification(orderText, name, phone, clientEmail) {
    if (!FORMSPREE_FORM_ID || FORMSPREE_FORM_ID.trim() === '') return;
    var payload = {
        _subject: 'Новый заказ металла — Аникеич',
        name: name,
        phone: phone,
        message: orderText
    };
    if (clientEmail && clientEmail.trim()) {
        payload.email = clientEmail.trim();
        payload._replyto = clientEmail.trim();
    }
    var res = await fetch('https://formspree.io/f/' + FORMSPREE_FORM_ID.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Formspree error');
}

// Инициализация формы заказа
// Подсказки адресов доставки: Тверская обл., г. Калязин
var DELIVERY_ADDRESS_SUGGESTIONS = [
    'Тверская обл., г. Калязин, ул. Рыбацкая',
    'Тверская обл., г. Калязин, ул. Ленина',
    'Тверская обл., г. Калязин, ул. Советская',
    'Тверская обл., г. Калязин, ул. Мира',
    'Тверская обл., г. Калязин, ул. Пушкина',
    'Тверская обл., г. Калязин, ул. Гагарина',
    'Тверская обл., г. Калязин, ул. Набережная',
    'Тверская обл., г. Калязин, ул. Карла Маркса',
    'Тверская обл., г. Калязин, ул. Октябрьская',
    'Тверская обл., г. Калязин, ул. Пролетарская',
    'Тверская обл., г. Калязин, ул. Комсомольская',
    'Тверская обл., г. Калязин, ул. Заводская',
    'Тверская обл., г. Калязин, ул. Новая',
    'Тверская обл., г. Калязин, ул. Центральная',
    'Тверская обл., г. Калязин, ул. Молодёжная',
    'Тверская обл., г. Калязин, ул. Садовая',
    'Тверская обл., г. Калязин, ул. Полевая',
    'Тверская обл., г. Калязин, ул. Лесная',
    'Тверская обл., г. Калязин, ул. Школьная',
    'Тверская обл., г. Калязин, ул. Большая'
];

function initDeliveryAddressAutocomplete() {
    var input = document.getElementById('delivery-address');
    var listEl = document.getElementById('delivery-address-suggestions');
    if (!input || !listEl) return;

    function normalize(s) {
        return (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
    }

    function showSuggestions(query) {
        var q = normalize(query);
        listEl.innerHTML = '';
        if (!q) {
            listEl.classList.add('hidden');
            return;
        }
        var matches = DELIVERY_ADDRESS_SUGGESTIONS.filter(function(addr) {
            return normalize(addr).indexOf(q) !== -1;
        });
        if (matches.length === 0) {
            listEl.classList.add('hidden');
            return;
        }
        matches.slice(0, 8).forEach(function(addr) {
            var item = document.createElement('div');
            item.className = 'delivery-address-suggestion-item';
            item.textContent = addr;
            item.tabIndex = 0;
            item.addEventListener('click', function() {
                input.value = addr;
                listEl.classList.add('hidden');
                input.focus();
            });
            listEl.appendChild(item);
        });
        listEl.classList.remove('hidden');
    }

    function hideSuggestions() {
        setTimeout(function() {
            listEl.classList.add('hidden');
        }, 200);
    }

    input.addEventListener('input', function() {
        showSuggestions(this.value);
    });
    input.addEventListener('focus', function() {
        showSuggestions(this.value);
    });
    input.addEventListener('blur', function() {
        hideSuggestions();
    });
    listEl.addEventListener('mousedown', function(e) {
        e.preventDefault();
    });
}

function initOrderForm() {
    const orderForm = document.getElementById('order-form');
    const orderSuccess = document.getElementById('order-success');
    const orderSuccessTotal = document.getElementById('order-success-total');
    const deliveryCheckbox = document.getElementById('delivery-needed');

    loadCustomerFromStorage();

    function saveFormOnChange() {
        saveOrderFormToStorage();
    }

    var customerName = document.getElementById('customer-name');
    var customerPhone = document.getElementById('customer-phone');
    var customerEmail = document.getElementById('customer-email');
    var deliveryAddress = document.getElementById('delivery-address');
    var orderComment = document.getElementById('order-comment');
    var unloadingCheckbox = document.getElementById('unloading-needed');
    var paymentRadios = document.querySelectorAll('input[name="payment"]');
    if (customerName) { customerName.addEventListener('input', saveFormOnChange); customerName.addEventListener('blur', saveFormOnChange); }
    if (customerPhone) { customerPhone.addEventListener('input', saveFormOnChange); customerPhone.addEventListener('blur', saveFormOnChange); }
    if (customerEmail) { customerEmail.addEventListener('input', saveFormOnChange); customerEmail.addEventListener('blur', saveFormOnChange); }
    if (deliveryAddress) { deliveryAddress.addEventListener('input', saveFormOnChange); deliveryAddress.addEventListener('blur', saveFormOnChange); }
    if (orderComment) { orderComment.addEventListener('input', saveFormOnChange); orderComment.addEventListener('blur', saveFormOnChange); }
    if (unloadingCheckbox) unloadingCheckbox.addEventListener('change', saveFormOnChange);
    if (paymentRadios.length) paymentRadios.forEach(function(r) { r.addEventListener('change', saveFormOnChange); });

    if (deliveryCheckbox) {
        deliveryCheckbox.addEventListener('change', function() {
            refreshDeliveryUI();
            updateOrderSummary();
            saveFormOnChange();
        });
    }

    orderForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('customer-name').value.trim();
        const phone = document.getElementById('customer-phone').value.trim();

        // Валидация
        if (basket.length === 0) {
            alert('Корзина пуста. Добавьте товары в корзину перед оформлением заказа.');
            return;
        }

        if (!name) {
            alert('Пожалуйста, введите ваше имя');
            document.getElementById('customer-name').focus();
            return;
        }

        if (!phone) {
            alert('Пожалуйста, введите ваш телефон');
            document.getElementById('customer-phone').focus();
            return;
        }

        const needDelivery = document.getElementById('delivery-needed') && document.getElementById('delivery-needed').checked;
        if (needDelivery) {
            const address = document.getElementById('delivery-address') && document.getElementById('delivery-address').value.trim();
            if (!address) {
                alert('Укажите адрес доставки');
                document.getElementById('delivery-address').focus();
                return;
            }
        }

        const paymentChecked = document.querySelector('input[name="payment"]:checked');
        if (!paymentChecked) {
            alert('Выберите способ оплаты');
            return;
        }

        const total = getOrderTotal();
        const address = needDelivery && document.getElementById('delivery-address') ? document.getElementById('delivery-address').value.trim() : '';
        const needUnloading = document.getElementById('unloading-needed') && document.getElementById('unloading-needed').checked;
        const paymentLabels = { cash: 'Наличными при получении', card: 'Картой при получении', invoice: 'По счёту (банковский перевод)', qr: 'По QR-коду' };
        const paymentLabel = paymentChecked ? (paymentLabels[paymentChecked.value] || paymentChecked.value) : '';
        const comment = (document.getElementById('order-comment') && document.getElementById('order-comment').value.trim()) || '';

        const orderText = buildOrderText({
            name: name,
            phone: phone,
            basket: basket.slice(),
            total: total,
            needDelivery: needDelivery,
            address: address,
            needUnloading: needUnloading,
            paymentLabel: paymentLabel,
            comment: comment
        });

        saveOrderFormToStorage();

        // Отправка уведомления вам на почту (если указан FORMSPREE_FORM_ID)
        var clientEmail = document.getElementById('customer-email') ? document.getElementById('customer-email').value.trim() : '';
        try {
            await sendOrderNotification(orderText, name, phone, clientEmail);
        } catch (err) {
            console.warn('Уведомление не отправлено:', err);
        }

        orderForm.classList.add('hidden');
        orderSuccess.classList.remove('hidden');
        if (orderSuccessTotal) orderSuccessTotal.textContent = formatPrice(total);

        var successQrBlock = document.getElementById('order-success-qr');
        var successQrImg = document.getElementById('order-success-qr-img');
        if (successQrBlock && successQrImg) {
            try {
                var qrData = localStorage.getItem(PAY_QR_STORAGE_KEY);
                if (qrData && qrData.startsWith('data:image/')) {
                    successQrImg.src = qrData;
                } else {
                    successQrImg.src = PAYMENT_QR_PLACEHOLDER;
                }
                successQrBlock.classList.remove('hidden');
            } catch (_) {
                successQrBlock.classList.add('hidden');
            }
        }

        basket = [];
        saveBasketToStorage();
        renderBasket();
        updateOrderSummary();
        updateBasketBadge();

        orderForm.reset();
        loadCustomerFromStorage();

        setTimeout(() => {
            orderSuccess.classList.add('hidden');
            orderForm.classList.remove('hidden');
        }, 8000);
    });
}

// Доставка по городу — фиксированно 1000 ₽
const DELIVERY_IN_CITY_RUB = 1000;

function getDeliveryCost() {
    const needDelivery = document.getElementById('delivery-needed');
    if (!needDelivery || !needDelivery.checked) return 0;
    return DELIVERY_IN_CITY_RUB;
}

function getOrderTotal() {
    return getBasketTotal() + getDeliveryCost();
}

function refreshDeliveryUI() {
    const needDelivery = document.getElementById('delivery-needed');
    const detailsEl = document.getElementById('delivery-details');
    if (!needDelivery || !detailsEl) return;
    if (needDelivery.checked) {
        detailsEl.classList.remove('hidden');
    } else {
        detailsEl.classList.add('hidden');
    }
}

// Обновление сводки заказа
function updateOrderSummary() {
    const goodsTotalEl = document.getElementById('order-goods-total');
    const deliveryTotalEl = document.getElementById('order-delivery-total');
    const orderTotalEl = document.getElementById('order-total');
    const deliveryLineEl = document.getElementById('order-summary-delivery');

    const goods = getBasketTotal();
    const delivery = getDeliveryCost();
    const total = goods + delivery;

    if (goodsTotalEl) goodsTotalEl.textContent = formatPrice(goods);
    if (orderTotalEl) orderTotalEl.textContent = formatPrice(total);

    if (deliveryLineEl && deliveryTotalEl) {
        if (delivery > 0) {
            deliveryLineEl.classList.remove('hidden');
            deliveryTotalEl.textContent = formatPrice(delivery);
        } else {
            deliveryLineEl.classList.add('hidden');
            deliveryTotalEl.textContent = '0';
        }
    }
    refreshDeliveryUI();
}

function getBasketTotal() {
    return basket.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

// Форматирование цены
function formatPrice(price) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(price);
}

function formatQty(qty) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 }).format(qty);
}

// Сохранение корзины в localStorage
function saveBasketToStorage() {
    localStorage.setItem('anikeich_basket', JSON.stringify(basket));
}

// Загрузка корзины из localStorage
function loadBasketFromStorage() {
    const savedBasket = localStorage.getItem('anikeich_basket');
    if (savedBasket) {
        try {
            basket = JSON.parse(savedBasket);
            renderBasket();
        } catch (e) {
            console.error('Ошибка загрузки корзины:', e);
        }
    }
}
