// ============================================================
// Р¦Р•РќР« РќРђ РњР•РўРђР›Р› (СЂСѓР±./Рј). РњРѕР¶РЅРѕ РјРµРЅСЏС‚СЊ Рё Р·Р°РЅРѕРІРѕ Р·Р°Р»РёРІР°С‚СЊ СЃР°Р№С‚ РЅР° Netlify.
// Р¤РѕСЂРјР°С‚: 'СЂР°Р·РјРµСЂ': С†РµРЅР°. Р Р°Р·РјРµСЂ вЂ” РЅР°РїСЂРёРјРµСЂ 20x20x1.5 (С‚СЂСѓР±Р° 20Г—20, СЃС‚РµРЅРєР° 1,5 РјРј).
// ============================================================
var PIPE_PRICE_TABLE = {
    '10x10x1.2': 37, '15x15x1.5': 69, '20x10x1.5': 78, '20x20x1.5': 96, '20x20x2': 106,
    '25x25x1.5': 124, '25x25x2': 137, '30x30x1.5': 147, '30x30x2': 165,
    '40x20x1.5': 155, '40x20x2': 170, '40x25x1.5': 168, '40x25x2': 190,
    '40x40x1.5': 192, '40x40x2': 224,
    '50x25x1.5': 187, '50x25x2': 223, '50x50x2': 298, '50x50x3': 405,
    '60x30x2': 260, '60x30x3': 351, '60x30x4': 488, '60x40x2': 294, '60x40x3': 398,
    '60x60x2': 390, '60x60x3': 481, '70x70x3': 608,
    '80x40x2': 360, '80x40x3': 496, '80x60x2': 440, '80x60x3': 568,
    '80x80x2': 519, '80x80x3': 685,
    '100x50x3': 671, '100x50x4': 791, '100x100x3': 910, '100x100x4': 1081,
    '120x120x4': 1405
};
// РљР°С‚Р°Р»РѕРі СЃС‚Р°Р»Рё Anikeich (СЂР°Р·РґРµР»С‹). Р¦РµРЅС‹ РёР· prices.js; РµСЃР»Рё С„Р°Р№Р» РЅРµ Р·Р°РіСЂСѓР·РёР»СЃСЏ вЂ” РёСЃРїРѕР»СЊР·СѓРµРј Р·Р°РїР°СЃРЅРѕР№ РїСЂР°Р№СЃ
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
/** РџРѕСЃР»Рµ РїРµСЂРµС…РѕРґР° РёР· РїРѕРёСЃРєР° вЂ” РїСЂРѕРєСЂСѓС‚РёС‚СЊ Рє СЌС‚РѕР№ РїРѕР·РёС†РёРё РІ СЂР°Р·РґРµР»Рµ */
let scrollToItemIdAfterRender = null;

// РљРѕСЂР·РёРЅР°
let basket = [];

// РРЅРёС†РёР°Р»РёР·Р°С†РёСЏ РїСЂРёР»РѕР¶РµРЅРёСЏ
document.addEventListener('DOMContentLoaded', () => {
    try {
        sections = createSections();
        itemsIndex = indexItems(sections);
    } catch (e) {
        console.warn('РљР°С‚Р°Р»РѕРі: РЅРµ СѓРґР°Р»РѕСЃСЊ Р·Р°РіСЂСѓР·РёС‚СЊ СЂР°Р·РґРµР»С‹', e);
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
        console.warn('РљР°С‚Р°Р»РѕРі: РѕС€РёР±РєР° РѕС‚СЂРёСЃРѕРІРєРё', e);
        const list = document.getElementById('catalog-list');
        if (list) {
            list.innerHTML = '<p class="empty-message">РљР°С‚Р°Р»РѕРі РІСЂРµРјРµРЅРЅРѕ РЅРµРґРѕСЃС‚СѓРїРµРЅ. РћР±РЅРѕРІРёС‚Рµ СЃС‚СЂР°РЅРёС†Сѓ.</p>';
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

// РЈРІРµРґРѕРјР»РµРЅРёСЏ Рѕ Р·Р°РєР°Р·Рµ: Р·Р°СЂРµРіРёСЃС‚СЂРёСЂСѓР№С‚Рµ С„РѕСЂРјСѓ РЅР° https://formspree.io вЂ” РїРёСЃСЊРјР° РїСЂРёРґСѓС‚ РЅР° СѓРєР°Р·Р°РЅРЅСѓСЋ С‚Р°Рј РїРѕС‡С‚Сѓ (РЅР°РїСЂРёРјРµСЂ anikeich91@mail.ru). Р§С‚РѕР±С‹ РєР»РёРµРЅС‚Сѓ РїСЂРёС…РѕРґРёР»Рѕ РїРѕРґС‚РІРµСЂР¶РґРµРЅРёРµ РЅР° РµРіРѕ email: РІ РЅР°СЃС‚СЂРѕР№РєР°С… С„РѕСЂРјС‹ Formspree РІРєР»СЋС‡РёС‚Рµ В«ConfirmationsВ» Рё СѓРєР°Р¶РёС‚Рµ С€Р°Р±Р»РѕРЅ РїРёСЃСЊРјР° (РІ РЅС‘Рј РјРѕР¶РЅРѕ РёСЃРїРѕР»СЊР·РѕРІР°С‚СЊ РїРѕР»Рµ message вЂ” С‚Р°Рј РІРµСЃСЊ С‚РµРєСЃС‚ Р·Р°РєР°Р·Р°).
const FORMSPREE_FORM_ID = ''; // РІСЃС‚Р°РІСЊС‚Рµ СЃСЋРґР° ID С„РѕСЂРјС‹ (РЅР°РїСЂРёРјРµСЂ mjvqpnqz), РёРЅР°С‡Рµ Р·Р°РєР°Р·С‹ РЅРёРєСѓРґР° РЅРµ РѕС‚РїСЂР°РІР»СЏСЋС‚СЃСЏ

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

    // РћРґРёРЅ СЂР°Р· СѓР±РёСЂР°РµРј СЃС‚Р°СЂС‹Р№ Р»РѕРіРѕС‚РёРї РёР· РїР°РјСЏС‚Рё, С‡С‚РѕР±С‹ РїРѕРґС‚СЏРЅСѓР»СЃСЏ РЅРѕРІС‹Р№ logo.jpg
    try {
        if (!localStorage.getItem('anikeich_logo_switched')) {
            localStorage.removeItem(LOGO_STORAGE_KEY);
            localStorage.setItem('anikeich_logo_switched', '1');
        }
    } catch (_) {}

    // 1) РЎРЅР°С‡Р°Р»Р° СЃРѕС…СЂР°РЅС‘РЅРЅС‹Р№ СЃ РєРЅРѕРїРєРё В«Р”РѕР±Р°РІРёС‚СЊ Р»РѕРіРѕС‚РёРїВ», РёРЅР°С‡Рµ вЂ” РёР· РїР°РїРєРё (logo.jpg РїРµСЂРІС‹Рј)
    try {
        const saved = localStorage.getItem(LOGO_STORAGE_KEY);
        if (saved && saved.startsWith('data:image/')) {
            showLogo(saved);
            return;
        }
    } catch (_) {}

    // 2) Р›РѕРіРѕС‚РёРї РёР· РїР°РїРєРё РїСЂРѕРµРєС‚Р°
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

    // 3) РљРЅРѕРїРєР° В«Р”РѕР±Р°РІРёС‚СЊ Р»РѕРіРѕС‚РёРї СЃ РєР°СЂС‚РёРЅРєРёВ» вЂ” РІС‹Р±РѕСЂ С„Р°Р№Р»Р° СЃ РєРѕРјРїСЊСЋС‚РµСЂР°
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

    // Р”РµРєРѕРґРёСЂСѓРµРј вЂњРєР°Рє РїРѕР»СѓС‡РёС‚СЃСЏвЂќ: XMP РѕР±С‹С‡РЅРѕ РІ ASCII/UTF-8 Рё Р»РµР¶РёС‚ РѕС‚РєСЂС‹С‚С‹Рј XML.
    let text = '';
    try {
        text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    } catch (_) {
        text = new TextDecoder().decode(buf);
    }

    // 1) РџС‹С‚Р°РµРјСЃСЏ РґРѕСЃС‚Р°С‚СЊ РјРёРЅРёР°С‚СЋСЂСѓ РёР· XMP
    const m = text.match(/<xmpGImg:image[^>]*>([\s\S]*?)<\/xmpGImg:image>/i);
    let raw = m ? m[1] : '';

    // 2) Р•СЃР»Рё С‚РµРіРѕРІ РЅРµС‚ (СЂРµРґРєРѕ), РёС‰РµРј РїРµСЂРІС‹Р№ base64 JPEG РїРѕСЃР»Рµ '/9j/'
    if (!raw) {
        const idx = text.indexOf('/9j/');
        if (idx !== -1) {
            raw = text.slice(idx, idx + 200000); // РѕРіСЂР°РЅРёС‡РµРЅРёРµ, С‡С‚РѕР±С‹ РЅРµ СЃС…РІР°С‚РёС‚СЊ РІРµСЃСЊ С„Р°Р№Р»
        }
    }

    if (!raw) return null;

    // Р’ AI/PDF XMP С‡Р°СЃС‚Рѕ РІСЃС‚СЂРµС‡Р°РµС‚СЃСЏ &#xA; Рё РїРµСЂРµРЅРѕСЃС‹ вЂ” СѓР±РёСЂР°РµРј.
    const cleaned = raw
        .replace(/&#xA;/gi, '')
        .replace(/&#xD;/gi, '')
        .replace(/&amp;#xA;/gi, '')
        .replace(/&amp;#xD;/gi, '')
        .replace(/\s+/g, '')
        .replace(/[^A-Za-z0-9+/=]/g, ''); // РѕСЃС‚Р°РІР»СЏРµРј С‚РѕР»СЊРєРѕ base64-СЃРёРјРІРѕР»С‹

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
        // РґСЂСѓРіРёРµ РіР»СѓР±РёРЅС‹ РІСЃС‚СЂРµС‡Р°СЋС‚СЃСЏ СЂРµРґРєРѕ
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

    // РљР°РґСЂРёСЂРѕРІР°РЅРёРµ РїРѕРґ Р»РѕРіРѕС‚РёРї (РїСЂРѕС†РµРЅС‚С‹ РѕС‚ РёР·РѕР±СЂР°Р¶РµРЅРёСЏ РІРёР·РёС‚РєРё).
    // РџРѕРґРѕР±СЂР°РЅРѕ РїРѕРґ "РєРІР°РґСЂР°С‚РЅСѓСЋ" РІРёР·РёС‚РєСѓ 1024Г—1024.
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
        img.onerror = () => reject(new Error('РќРµ СѓРґР°Р»РѕСЃСЊ Р·Р°РіСЂСѓР·РёС‚СЊ РёР·РѕР±СЂР°Р¶РµРЅРёРµ: ' + src));
        img.src = src;
    });
}

function createSections() {
    /** @type {Array<{id:string,name:string,subtitle?:string,items:Array<{id:string,name:string,prices:Record<string,number>,defaultUnit:string,steps?:Record<string,number>}>}>} */
    const sectionsData = [];

    // 1) РўСЂСѓР±Р° РїСЂРѕС„РёР»СЊРЅР°СЏ РєРІР°РґСЂР°С‚РЅР°СЏ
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
            name: `РўСЂСѓР±Р° ${a}Г—${a}, СЃС‚РµРЅРєР° ${tStr} РјРј`,
            prices: { 'Рї.Рј': price },
            defaultUnit: 'Рї.Рј',
            steps: { 'Рї.Рј': 0.1 }
        });
    });
    squarePipes.sort((x, y) => {
        const na = parseInt(x.name.match(/\d+/), 10);
        const nb = parseInt(y.name.match(/\d+/), 10);
        return na - nb || x.name.localeCompare(y.name);
    });

    // 2) РўСЂСѓР±Р° РїСЂРѕС„РёР»СЊРЅР°СЏ РїСЂСЏРјРѕСѓРіРѕР»СЊРЅР°СЏ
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
            name: `РўСЂСѓР±Р° ${a}Г—${b}, СЃС‚РµРЅРєР° ${tStr} РјРј`,
            prices: { 'Рї.Рј': price },
            defaultUnit: 'Рї.Рј',
            steps: { 'Рї.Рј': 0.1 }
        });
    });
    rectPipes.sort((x, y) => {
        const ma = x.name.match(/(\d+)Г—(\d+)/);
        const mb = y.name.match(/(\d+)Г—(\d+)/);
        if (!ma || !mb) return 0;
        const va = parseInt(ma[1], 10) * 1000 + parseInt(ma[2], 10);
        const vb = parseInt(mb[1], 10) * 1000 + parseInt(mb[2], 10);
        return va - vb;
    });

    sectionsData.push(
        { id: 'pipes-sq', name: 'РўСЂСѓР±Р° РїСЂРѕС„РёР»СЊРЅР°СЏ (РєРІР°РґСЂР°С‚РЅР°СЏ)', subtitle: 'СЂСѓР±./Рї.Рј', items: squarePipes },
        { id: 'pipes-rect', name: 'РўСЂСѓР±Р° РїСЂРѕС„РёР»СЊРЅР°СЏ (РїСЂСЏРјРѕСѓРіРѕР»СЊРЅР°СЏ)', subtitle: 'СЂСѓР±./Рї.Рј', items: rectPipes }
    );

    // 3) Р›РёСЃС‚РѕРІРѕР№ РјР°С‚РµСЂРёР°Р» вЂ” РґРѕРїРѕР»РЅСЏРµРј РїРѕ С€Р°РіР°Рј
    const pricePerTonHotRolled = Math.round(3800 / 0.039);
    const pricePerTon2mm = Math.round(4200 / 0.05);
    const pricePerTon3mm = Math.round(6100 / 0.075);
    // 3 РјРј 1,49Г—3 Рј вЂ” 8 000 в‚Ѕ/Р»РёСЃС‚ (РІРµСЃ Р»РёСЃС‚Р° ~0,105 С‚ РїРѕ РїР»РѕС‰Р°РґРё)
    const weight3mm149x3000 = 0.105;
    const pricePerTon3mm149x3000 = Math.round(8000 / weight3mm149x3000);
    // 4 РјРј 1,5Г—3 Рј вЂ” 0,144 С‚/Р»РёСЃС‚, 11 100 в‚Ѕ/Р»РёСЃС‚
    const pricePerTon4mm150x3000 = Math.round(11100 / 0.144);
    // 5 РјРј 1,5Г—3 Рј вЂ” 0,18 С‚/Р»РёСЃС‚, 13 500 в‚Ѕ/Р»РёСЃС‚
    const pricePerTon5mm150x3000 = Math.round(13500 / 0.18);
    // 6 РјРј 1,5Г—3 Рј вЂ” 0,216 С‚/Р»РёСЃС‚, 17 800 в‚Ѕ/Р»РёСЃС‚
    const pricePerTon6mm150x3000 = Math.round(17800 / 0.216);
    // 8 РјРј 1,5Г—3 Рј вЂ” 0,288 С‚/Р»РёСЃС‚, 22 179 в‚Ѕ/Р»РёСЃС‚
    const pricePerTon8mm150x3000 = Math.round(22179 / 0.288);
    // 10 РјРј 1,5Г—3 Рј вЂ” 0,36 С‚/Р»РёСЃС‚, 28 223 в‚Ѕ/Р»РёСЃС‚
    const pricePerTon10mm150x3000 = Math.round(28223 / 0.36);
    // 12 РјРј 1,5Г—3 Рј вЂ” 0,43 С‚/Р»РёСЃС‚, 34 129 в‚Ѕ/Р»РёСЃС‚
    const pricePerTon12mm150x3000 = Math.round(34129 / 0.43);
    // 16 РјРј 1,5Г—3 Рј вЂ” 0,576 С‚/Р»РёСЃС‚, 49 200 в‚Ѕ/Р»РёСЃС‚
    const pricePerTon16mm150x3000 = Math.round(49200 / 0.576);
    // 20 РјРј 1,5Г—3 Рј вЂ” 0,72 С‚/Р»РёСЃС‚, 64 295 в‚Ѕ/Р»РёСЃС‚
    const pricePerTon20mm150x3000 = Math.round(64295 / 0.72);
    const sheets = [
        {
            id: 'sheet-hotrolled-1.5-1250x2500',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 1,5 РјРј 1,25Г—2,5 Рј',
            prices: { 'Р»РёСЃС‚': 3800, 'С‚': pricePerTonHotRolled },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-2-1250x2500',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 2 РјРј 1,25Г—2,5 Рј',
            prices: { 'Р»РёСЃС‚': 4200, 'С‚': pricePerTon2mm },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-3-1250x2500',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 3 РјРј 1,25Г—2,5 Рј',
            prices: { 'Р»РёСЃС‚': 6100, 'С‚': pricePerTon3mm },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-3-1490x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 3 РјРј 1,49Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 8000, 'С‚': pricePerTon3mm149x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-4-1500x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 4 РјРј 1,5Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 11100, 'С‚': pricePerTon4mm150x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-5-1500x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 5 РјРј 1,5Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 13500, 'С‚': pricePerTon5mm150x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-6-1500x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 6 РјРј 1,5Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 17800, 'С‚': pricePerTon6mm150x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-8-1500x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 8 РјРј 1,5Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 22179, 'С‚': pricePerTon8mm150x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-10-1500x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 10 РјРј 1,5Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 28223, 'С‚': pricePerTon10mm150x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-12-1500x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 12 РјРј 1,5Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 34129, 'С‚': pricePerTon12mm150x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-16-1500x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 16 РјРј 1,5Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 49200, 'С‚': pricePerTon16mm150x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        },
        {
            id: 'sheet-hotrolled-20-1500x3000',
            name: 'Р›РёСЃС‚ РіРѕСЂСЏС‡РµРєР°С‚Р°РЅС‹Р№ 20 РјРј 1,5Г—3 Рј',
            prices: { 'Р»РёСЃС‚': 64295, 'С‚': pricePerTon20mm150x3000 },
            defaultUnit: 'Р»РёСЃС‚',
            steps: { 'Р»РёСЃС‚': 1, 'С‚': 0.001 }
        }
    ];
    sectionsData.push({ id: 'sheet', name: 'Р›РёСЃС‚РѕРІРѕР№ РјР°С‚РµСЂРёР°Р»', subtitle: null, items: sheets });

    // 4) РџРѕР»РѕСЃР° СЃС‚Р°Р»СЊ (СЂСѓР±./Рї.Рј; 6 Рј: 20Г—4 вЂ” 420 в‚Ѕ, 25Г—4 вЂ” 480 в‚Ѕ, 40Г—4 вЂ” 720 в‚Ѕ, 50Г—5 вЂ” 1300 в‚Ѕ)
    const strips = [
        { id: 'strip-20x4', name: 'РџРѕР»РѕСЃР° СЃС‚Р°Р»СЊ 20Г—4', prices: { 'Рј': 70 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'strip-25x4', name: 'РџРѕР»РѕСЃР° СЃС‚Р°Р»СЊ 25Г—4', prices: { 'Рј': 80 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'strip-40x4', name: 'РџРѕР»РѕСЃР° СЃС‚Р°Р»СЊ 40Г—4', prices: { 'Рј': 120 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'strip-50x5', name: 'РџРѕР»РѕСЃР° СЃС‚Р°Р»СЊ 50Г—5', prices: { 'Рј': 217 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } }
    ];
    sectionsData.push({ id: 'strip', name: 'РџРѕР»РѕСЃР° СЃС‚Р°Р»СЊ', subtitle: 'СЂСѓР±./Рј', items: strips });

    // 5) РљРІР°РґСЂР°С‚ СЃС‚Р°Р»СЊРЅРѕР№ (СЂСѓР±./Рї.Рј; 6 Рј: 10 вЂ” 420 в‚Ѕ, 12 вЂ” 670 в‚Ѕ, 14 вЂ” 812 в‚Ѕ, 16 вЂ” 1300 в‚Ѕ)
    const squares = [
        { id: 'square-10', name: 'РљРІР°РґСЂР°С‚ СЃС‚Р°Р»СЊРЅРѕР№ 10Г—10', prices: { 'Рј': 70 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'square-12', name: 'РљРІР°РґСЂР°С‚ СЃС‚Р°Р»СЊРЅРѕР№ 12Г—12', prices: { 'Рј': 112 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'square-14', name: 'РљРІР°РґСЂР°С‚ СЃС‚Р°Р»СЊРЅРѕР№ 14Г—14', prices: { 'Рј': 135 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'square-16', name: 'РљРІР°РґСЂР°С‚ СЃС‚Р°Р»СЊРЅРѕР№ 16Г—16', prices: { 'Рј': 217 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } }
    ];
    sectionsData.push({ id: 'square', name: 'РљРІР°РґСЂР°С‚', subtitle: 'СЂСѓР±./Рї.Рј', items: squares });

    // 6) РђСЂРјР°С‚СѓСЂР° Рђ3 (СЂСѓР±./Рї.Рј; 6 Рј РёР»Рё 11,7 Рј РїРѕ РїРѕР·РёС†РёСЏРј)
    const rebars = [
        { id: 'rebar-a3-6', name: 'РђСЂРјР°С‚СѓСЂР° Рђ3 Г6', prices: { 'Рј': 23 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'rebar-a3-8', name: 'РђСЂРјР°С‚СѓСЂР° Рђ3 Г8', prices: { 'Рј': 27 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'rebar-a3-10', name: 'РђСЂРјР°С‚СѓСЂР° Рђ3 Г10', prices: { 'Рј': 31 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'rebar-a3-12', name: 'РђСЂРјР°С‚СѓСЂР° Рђ3 Г12', prices: { 'Рј': 52 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'rebar-a3-14', name: 'РђСЂРјР°С‚СѓСЂР° Рђ3 Г14', prices: { 'Рј': 72 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'rebar-a3-16', name: 'РђСЂРјР°С‚СѓСЂР° Рђ3 Г16', prices: { 'Рј': 95 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'rebar-a3-18', name: 'РђСЂРјР°С‚СѓСЂР° Рђ3 Г18', prices: { 'Рј': 115 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'rebar-a3-20', name: 'РђСЂРјР°С‚СѓСЂР° Рђ3 Г20', prices: { 'Рј': 145 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } }
    ];
    sectionsData.push({ id: 'rebar', name: 'РђСЂРјР°С‚СѓСЂР°', subtitle: 'СЂСѓР±./Рї.Рј', items: rebars });

    // 7) РЁРІРµР»Р»РµСЂ (12 Рј; СЂСѓР±./Рї.Рј)
    const channels = [
        { id: 'channel-6.5', name: 'РЁРІРµР»Р»РµСЂ 6,5', prices: { 'Рј': 617 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-8', name: 'РЁРІРµР»Р»РµСЂ 8', prices: { 'Рј': 650 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-10', name: 'РЁРІРµР»Р»РµСЂ 10', prices: { 'Рј': 717 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-12', name: 'РЁРІРµР»Р»РµСЂ 12', prices: { 'Рј': 954 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-14', name: 'РЁРІРµР»Р»РµСЂ 14', prices: { 'Рј': 1158 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-16', name: 'РЁРІРµР»Р»РµСЂ 16', prices: { 'Рј': 1275 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-18', name: 'РЁРІРµР»Р»РµСЂ 18', prices: { 'Рј': 1575 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-20', name: 'РЁРІРµР»Р»РµСЂ 20', prices: { 'Рј': 2828 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-22', name: 'РЁРІРµР»Р»РµСЂ 22', prices: { 'Рј': 3000 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'channel-24', name: 'РЁРІРµР»Р»РµСЂ 24', prices: { 'Рј': 3833 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } }
    ];
    sectionsData.push({ id: 'channel', name: 'РЁРІРµР»Р»РµСЂ', subtitle: 'СЂСѓР±./Рї.Рј', items: channels });

    // 8) РЈРіРѕР»РѕРє (6 Рј; СЂСѓР±./Рї.Рј)
    const angles = [
        { id: 'angle-25x4', name: 'РЈРіРѕР»РѕРє 25Г—4', prices: { 'Рј': 138 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-32x4', name: 'РЈРіРѕР»РѕРє 32Г—4', prices: { 'Рј': 200 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-40x4', name: 'РЈРіРѕР»РѕРє 40Г—4', prices: { 'Рј': 217 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-45x5', name: 'РЈРіРѕР»РѕРє 45Г—5', prices: { 'Рј': 297 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-63x5', name: 'РЈРіРѕР»РѕРє 63Г—5', prices: { 'Рј': 422 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-75x6', name: 'РЈРіРѕР»РѕРє 75Г—6', prices: { 'Рј': 575 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-80x7', name: 'РЈРіРѕР»РѕРє 80Г—7', prices: { 'Рј': 767 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-90x7', name: 'РЈРіРѕР»РѕРє 90Г—7', prices: { 'Рј': 817 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-100x7', name: 'РЈРіРѕР»РѕРє 100Г—7', prices: { 'Рј': 932 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } },
        { id: 'angle-125x8', name: 'РЈРіРѕР»РѕРє 125Г—8', prices: { 'Рј': 1417 }, defaultUnit: 'Рј', steps: { 'Рј': 0.1 } }
    ];
    sectionsData.push({ id: 'angle', name: 'РЈРіРѕР»РѕРє', subtitle: 'СЂСѓР±./Рї.Рј', items: angles });

    // 9) РђР»СЋРјРёРЅРёР№ (С‚СЂСѓР±С‹, Р»РёСЃС‚ вЂ” С†РµРЅС‹ РїРѕ Р·Р°РїСЂРѕСЃСѓ)
    const aluminum = [
        { id: 'alum-pipe-round', name: 'РўСЂСѓР±Р° Р°Р»СЋРјРёРЅРёРµРІР°СЏ РєСЂСѓРіР»Р°СЏ', prices: { 'Р·Р°РїСЂРѕСЃ': 0 }, defaultUnit: 'Р·Р°РїСЂРѕСЃ', steps: { 'Р·Р°РїСЂРѕСЃ': 1 } },
        { id: 'alum-pipe-profile', name: 'РўСЂСѓР±Р° Р°Р»СЋРјРёРЅРёРµРІР°СЏ РїСЂРѕС„РёР»СЊРЅР°СЏ', prices: { 'Р·Р°РїСЂРѕСЃ': 0 }, defaultUnit: 'Р·Р°РїСЂРѕСЃ', steps: { 'Р·Р°РїСЂРѕСЃ': 1 } },
        { id: 'alum-sheet', name: 'Р›РёСЃС‚ Р°Р»СЋРјРёРЅРёРµРІС‹Р№', prices: { 'Р·Р°РїСЂРѕСЃ': 0 }, defaultUnit: 'Р·Р°РїСЂРѕСЃ', steps: { 'Р·Р°РїСЂРѕСЃ': 1 } },
        { id: 'alum-angle', name: 'РЈРіРѕР»РѕРє Р°Р»СЋРјРёРЅРёРµРІС‹Р№', prices: { 'Р·Р°РїСЂРѕСЃ': 0 }, defaultUnit: 'Р·Р°РїСЂРѕСЃ', steps: { 'Р·Р°РїСЂРѕСЃ': 1 } }
    ];
    sectionsData.push({ id: 'aluminum', name: 'РђР»СЋРјРёРЅРёР№', subtitle: 'Р¦РµРЅС‹ РїРѕ Р·Р°РїСЂРѕСЃСѓ', items: aluminum });

    // 10) РЎРІР°Рё РІРёРЅС‚РѕРІС‹Рµ + РѕРіРѕР»РѕРІРєРё (РїРѕ РїСЂР°Р№СЃ-Р»РёСЃС‚Сѓ)
    const piles = [
        { id: 'pile-57x1.5', name: 'РЎРІР°СЏ 57Г—1,5 Рј', prices: { 'С€С‚': 1300 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-57x2', name: 'РЎРІР°СЏ 57Г—2 Рј', prices: { 'С€С‚': 1600 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-57x2.5', name: 'РЎРІР°СЏ 57Г—2,5 Рј', prices: { 'С€С‚': 1900 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-57x3', name: 'РЎРІР°СЏ 57Г—3 Рј', prices: { 'С€С‚': 2100 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-76x2', name: 'РЎРІР°СЏ 76Г—2 Рј', prices: { 'С€С‚': 2100 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-76x2.5', name: 'РЎРІР°СЏ 76Г—2,5 Рј', prices: { 'С€С‚': 2400 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-76x3', name: 'РЎРІР°СЏ 76Г—3 Рј', prices: { 'С€С‚': 2800 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-89x2', name: 'РЎРІР°СЏ 89Г—2 Рј', prices: { 'С€С‚': 2400 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-89x2.5', name: 'РЎРІР°СЏ 89Г—2,5 Рј', prices: { 'С€С‚': 2800 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-89x3', name: 'РЎРІР°СЏ 89Г—3 Рј', prices: { 'С€С‚': 3400 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-108x2', name: 'РЎРІР°СЏ 108Г—2 Рј', prices: { 'С€С‚': 3000 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-108x2.5', name: 'РЎРІР°СЏ 108Г—2,5 Рј', prices: { 'С€С‚': 3400 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-108x3', name: 'РЎРІР°СЏ 108Г—3 Рј', prices: { 'С€С‚': 4100 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-102x2.5', name: 'РЎРІР°СЏ 102Г—2,5 Рј', prices: { 'С€С‚': 4800 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-102x3', name: 'РЎРІР°СЏ 102Г—3 Рј', prices: { 'С€С‚': 5400 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-cap-150', name: 'РћРіРѕР»РѕРІРѕРє 150Г—150', prices: { 'С€С‚': 350 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } },
        { id: 'pile-cap-200', name: 'РћРіРѕР»РѕРІРѕРє 200Г—200', prices: { 'С€С‚': 500 }, defaultUnit: 'С€С‚', steps: { 'С€С‚': 1 } }
    ];
    sectionsData.push({ id: 'piles', name: 'РЎРІР°Рё', subtitle: 'СЂСѓР±./С€С‚', items: piles });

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

// РќР°РІРёРіР°С†РёСЏ РјРµР¶РґСѓ СЌРєСЂР°РЅР°РјРё
function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const screens = document.querySelectorAll('.screen');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetScreen = btn.getAttribute('data-screen');
            
            // РћР±РЅРѕРІР»СЏРµРј Р°РєС‚РёРІРЅС‹Рµ РєРЅРѕРїРєРё
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // РћР±РЅРѕРІР»СЏРµРј Р°РєС‚РёРІРЅС‹Рµ СЌРєСЂР°РЅС‹
            screens.forEach(s => s.classList.remove('active'));
            document.getElementById(targetScreen).classList.add('active');
            
            // РћР±РЅРѕРІР»СЏРµРј РґР°РЅРЅС‹Рµ РїСЂРё РїРµСЂРµРєР»СЋС‡РµРЅРёРё
            if (targetScreen === 'basket') {
                renderBasket();
            } else if (targetScreen === 'catalog') {
                // Р’СЃРµРіРґР° РЅР°С‡РёРЅР°РµРј РєР°С‚Р°Р»РѕРі СЃ РјРµРЅСЋ СЂР°Р·РґРµР»РѕРІ
                currentSectionId = null;
                renderCatalog();
            } else if (targetScreen === 'order') {
                loadCustomerFromStorage();
                updateOrderSummary();
            }
        });
    });
}

// РРєРѕРЅРєРё РґР»СЏ СЂР°Р·РґРµР»РѕРІ РєР°С‚Р°Р»РѕРіР° (РјР°Р»РµРЅСЊРєРёР№ СЂРёСЃСѓРЅРѕРє: С‚СЂСѓР±Р°, Р»РёСЃС‚, РїРѕР»РѕСЃР° Рё С‚.Рґ.)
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

// РќРѕСЂРјР°Р»РёР·Р°С†РёСЏ СЃС‚СЂРѕРєРё РґР»СЏ РїРѕРёСЃРєР° (СЂСѓСЃ + Р»Р°С‚РёРЅРёС†Р°)
function normalizeForSearch(s) {
    return (s || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

// РџРѕРёСЃРє РїРѕ РєР°С‚Р°Р»РѕРіСѓ: РІРѕР·РІСЂР°С‰Р°РµС‚ РјР°СЃСЃРёРІ { section, item }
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

// Р РµРЅРґРµСЂРёРЅРі РєР°С‚Р°Р»РѕРіР°
function renderCatalog() {
    const catalogList = document.getElementById('catalog-list');
    const searchInput = document.getElementById('catalog-search');
    if (!catalogList) return;
    catalogList.innerHTML = '';

    const searchQuery = searchInput ? searchInput.value.trim() : '';

    // Р РµР¶РёРј РїРѕРёСЃРєР°: РµСЃС‚СЊ С‚РµРєСЃС‚ РІ РїРѕР»Рµ РїРѕРёСЃРєР°
    if (searchQuery) {
        setCatalogBackVisible(true);
        setCatalogTitle('Р РµР·СѓР»СЊС‚Р°С‚С‹ РїРѕРёСЃРєР°');
        const results = searchCatalog(searchQuery);
        if (results.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'empty-message';
            empty.textContent = 'РќРёС‡РµРіРѕ РЅРµ РЅР°Р№РґРµРЅРѕ. РР·РјРµРЅРёС‚Рµ Р·Р°РїСЂРѕСЃ.';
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

    // Р•СЃР»Рё СЂР°Р·РґРµР» РЅРµ РІС‹Р±СЂР°РЅ вЂ” РїРѕРєР°Р·С‹РІР°РµРј РјРµРЅСЋ СЂР°Р·РґРµР»РѕРІ
    if (!currentSectionId) {
        setCatalogBackVisible(false);
        setCatalogTitle('РљР°С‚Р°Р»РѕРі СЃС‚Р°Р»Рё');

        sections.forEach((sec) => {
            const card = document.createElement('div');
            card.className = 'section-card';
            card.innerHTML = `
                <span class="section-card-icon">${getSectionIcon(sec.id)}</span>
                <div class="section-card-body">
                    <div class="section-card-title">${sec.name}</div>
                    <div class="section-card-subtitle">${sec.subtitle ? sec.subtitle : 'РћС‚РєСЂС‹С‚СЊ СЂР°Р·РґРµР»'}</div>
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

    // РРЅР°С‡Рµ вЂ” РїРѕРєР°Р·С‹РІР°РµРј С‚РѕРІР°СЂС‹ РІС‹Р±СЂР°РЅРЅРѕРіРѕ СЂР°Р·РґРµР»Р°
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
                    <label for="qty-${item.id}">РљРѕР»РёС‡РµСЃС‚РІРѕ:</label>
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
                    <span style="color:#666;">РЎСѓРјРјР°:</span>
                    <span class="catalog-item-total" id="total-${item.id}">0 в‚Ѕ</span>
                </div>
            </div>
            <button class="btn btn-primary" id="add-${item.id}">
                Р’ РєРѕСЂР·РёРЅСѓ
            </button>
        `;
        catalogList.appendChild(catalogItem);

        // РРЅРёС†РёР°Р»РёР·Р°С†РёСЏ С€Р°РіР° Рё РѕС‚РѕР±СЂР°Р¶РµРЅРёСЏ С†РµРЅС‹/СЃСѓРјРјС‹
        const qtyInput = document.getElementById(`qty-${item.id}`);
        const unitSelect = hasUnitSelect ? document.getElementById(`unit-${item.id}`) : null;

        const syncCard = () => {
            const unit = unitSelect ? unitSelect.value : item.defaultUnit;
            const price = item.prices[unit];
            const step = (item.steps && item.steps[unit]) ? item.steps[unit] : 0.01;
            const isOnRequest = price === 0;

            qtyInput.step = String(step);
            document.getElementById(`price-${item.id}`).textContent = isOnRequest ? 'РџРѕ Р·Р°РїСЂРѕСЃСѓ' : `${formatPrice(price)} в‚Ѕ / ${unit}`;

            const quantity = parseFloat(qtyInput.value) || 0;
            const total = quantity * price;
            document.getElementById(`total-${item.id}`).textContent = isOnRequest && quantity > 0 ? 'РџРѕ Р·Р°РїСЂРѕСЃСѓ' : formatPrice(total) + ' в‚Ѕ';
        };

        qtyInput.addEventListener('input', syncCard);
        if (unitSelect) unitSelect.addEventListener('change', syncCard);
        syncCard();

        // РљРЅРѕРїРєР° "Р’ РєРѕСЂР·РёРЅСѓ"
        document.getElementById(`add-${item.id}`).addEventListener('click', () => addToBasket(item.id));
    });

    // РџСЂРѕРєСЂСѓС‚РєР° Рє РїРѕР·РёС†РёРё РїРѕСЃР»Рµ РїРµСЂРµС…РѕРґР° РёР· РїРѕРёСЃРєР°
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

// Р”РѕР±Р°РІР»РµРЅРёРµ С‚РѕРІР°СЂР° РІ РєРѕСЂР·РёРЅСѓ
function addToBasket(itemId) {
    const item = itemsIndex[itemId];
    if (!item) return;

    const qtyInput = document.getElementById(`qty-${itemId}`);
    const unitSelect = document.getElementById(`unit-${itemId}`);
    const unit = unitSelect ? unitSelect.value : item.defaultUnit;
    const price = item.prices[unit];
    const quantity = parseFloat(qtyInput.value) || 0;

    if (quantity <= 0) {
        alert('Р’РІРµРґРёС‚Рµ РєРѕР»РёС‡РµСЃС‚РІРѕ Р±РѕР»СЊС€Рµ РЅСѓР»СЏ');
        return;
    }

    // Р’ РєРѕСЂР·РёРЅРµ СЂР°Р·Р»РёС‡Р°РµРј РїРѕР·РёС†РёРё РїРѕ (id + РµРґРёРЅРёС†Р° РёР·РјРµСЂРµРЅРёСЏ)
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

    // РЎР±СЂР°СЃС‹РІР°РµРј РїРѕР»Рµ РєРѕР»РёС‡РµСЃС‚РІР°
    qtyInput.value = 0;
    document.getElementById(`total-${itemId}`).textContent = '0 в‚Ѕ';

    saveBasketToStorage();
    renderBasket();
    updateOrderSummary();
    
    // РџРµСЂРµРєР»СЋС‡Р°РµРјСЃСЏ РЅР° СЌРєСЂР°РЅ РєРѕСЂР·РёРЅС‹
    document.querySelector('[data-screen="basket"]').click();
}

// Р РµРЅРґРµСЂРёРЅРі РєРѕСЂР·РёРЅС‹
function renderBasket() {
    const basketList = document.getElementById('basket-list');
    const basketTotal = document.getElementById('total-amount');

    if (basket.length === 0) {
        basketList.innerHTML = '<p class="empty-message">РљРѕСЂР·РёРЅР° РїСѓСЃС‚Р°</p>';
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
            const priceStr = isOnRequest ? 'РџРѕ Р·Р°РїСЂРѕСЃСѓ' : `${formatPrice(item.price)} в‚Ѕ / ${item.unit}`;
            const totalStr = isOnRequest ? 'РџРѕ Р·Р°РїСЂРѕСЃСѓ' : `${formatPrice(itemTotal)} в‚Ѕ`;
            const step = (item.unit === 'С€С‚' || item.unit === 'Р»РёСЃС‚' || item.unit === 'Р·Р°РїСЂРѕСЃ') ? 1 : 0.1;

            const basketItem = document.createElement('div');
            basketItem.className = 'basket-item';
            basketItem.innerHTML = `
            <div class="basket-item-header">
                    <div class="basket-item-name">${item.name}</div>
                <button class="basket-item-remove" onclick="removeFromBasket(${index})">Г—</button>
            </div>
            <div class="basket-item-details">
                ${priceStr}
            </div>
            <div class="basket-item-qty-row">
                <button type="button" class="basket-qty-btn" data-action="minus" data-index="${index}">в€’</button>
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
    const step = (basket[index].unit === 'С€С‚' || basket[index].unit === 'Р»РёСЃС‚' || basket[index].unit === 'Р·Р°РїСЂРѕСЃ') ? 1 : 0.1;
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

// РЈРґР°Р»РµРЅРёРµ С‚РѕРІР°СЂР° РёР· РєРѕСЂР·РёРЅС‹
function removeFromBasket(index) {
    basket.splice(index, 1);
    saveBasketToStorage();
    renderBasket();
}

// РћС‡РёСЃС‚РєР° РєРѕСЂР·РёРЅС‹
document.getElementById('clear-basket').addEventListener('click', () => {
    if (basket.length === 0) {
        alert('РљРѕСЂР·РёРЅР° СѓР¶Рµ РїСѓСЃС‚Р°');
        return;
    }

    if (confirm('Р’С‹ СѓРІРµСЂРµРЅС‹, С‡С‚Рѕ С…РѕС‚РёС‚Рµ РѕС‡РёСЃС‚РёС‚СЊ РєРѕСЂР·РёРЅСѓ?')) {
        basket = [];
        saveBasketToStorage();
        renderBasket();
        updateOrderSummary();
    }
});

// РЎРѕС…СЂР°РЅРµРЅРёРµ Рё Р·Р°РіСЂСѓР·РєР° РІСЃРµР№ С„РѕСЂРјС‹ РєР»РёРµРЅС‚Р° (РїР°РјСЏС‚СЊ РїРѕР»РµР№)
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

/** РўРµРєСЃС‚ Р·Р°РєР°Р·Р° РґР»СЏ СѓРІРµРґРѕРјР»РµРЅРёСЏ РЅР° РїРѕС‡С‚Сѓ */
function buildOrderText(options) {
    const { name, phone, basket, total, needDelivery, address, needUnloading, paymentLabel, comment } = options;
    const lines = [
        'Р—Р°РєР°Р· СЃ СЃР°Р№С‚Р° РђРЅРёРєРµРёС‡',
        '',
        'РљРѕРЅС‚Р°РєС‚: ' + name + ', С‚РµР». ' + phone,
        '',
        'РЎРѕСЃС‚Р°РІ Р·Р°РєР°Р·Р°:'
    ];
    basket.forEach(function (item) {
        const sum = item.price * item.quantity;
        const sumStr = item.price === 0 ? 'РїРѕ Р·Р°РїСЂРѕСЃСѓ' : formatPrice(sum) + ' в‚Ѕ';
        lines.push('- ' + item.name + ' вЂ” ' + formatQty(item.quantity) + ' ' + item.unit + ' вЂ” ' + sumStr);
    });
    lines.push('');
    lines.push('РС‚РѕРіРѕ: ' + formatPrice(total) + ' в‚Ѕ');
    lines.push('');
    lines.push('Р”РѕСЃС‚Р°РІРєР°: ' + (needDelivery ? 'РґР°, Р°РґСЂРµСЃ: ' + (address || 'вЂ”') : 'РЅРµС‚'));
    if (needDelivery) lines.push('Р’СЂРµРјСЏ РґРѕСЃС‚Р°РІРєРё СЃРѕРіР»Р°СЃСѓРµРј РїРѕ С‚РµР»РµС„РѕРЅСѓ.');
    if (needDelivery && needUnloading) lines.push('Р Р°Р·РіСЂСѓР·РєР°: РЅСѓР¶РЅР°');
    lines.push('РћРїР»Р°С‚Р°: ' + (paymentLabel || 'вЂ”'));
    if (comment) lines.push('РљРѕРјРјРµРЅС‚Р°СЂРёР№: ' + comment);
    return lines.join('\n');
}

/** РћС‚РїСЂР°РІРєР° Р·Р°РєР°Р·Р° РЅР° РїРѕС‡С‚Сѓ С‡РµСЂРµР· Formspree (РІР°Рј) Рё РїСЂРё РЅРµРѕР±С…РѕРґРёРјРѕСЃС‚Рё РїРѕРґС‚РІРµСЂР¶РґРµРЅРёРµ РєР»РёРµРЅС‚Сѓ РЅР° РµРіРѕ email */
async function sendOrderNotification(orderText, name, phone, clientEmail) {
    if (!FORMSPREE_FORM_ID || FORMSPREE_FORM_ID.trim() === '') return;
    var payload = {
        _subject: 'РќРѕРІС‹Р№ Р·Р°РєР°Р· РјРµС‚Р°Р»Р»Р° вЂ” РђРЅРёРєРµРёС‡',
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

// РРЅРёС†РёР°Р»РёР·Р°С†РёСЏ С„РѕСЂРјС‹ Р·Р°РєР°Р·Р°
// РџРѕРґСЃРєР°Р·РєРё Р°РґСЂРµСЃРѕРІ РґРѕСЃС‚Р°РІРєРё: РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ
var DELIVERY_ADDRESS_SUGGESTIONS = [
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». Р С‹Р±Р°С†РєР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». Р›РµРЅРёРЅР°',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РЎРѕРІРµС‚СЃРєР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РњРёСЂР°',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РџСѓС€РєРёРЅР°',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». Р“Р°РіР°СЂРёРЅР°',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РќР°Р±РµСЂРµР¶РЅР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РљР°СЂР»Р° РњР°СЂРєСЃР°',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РћРєС‚СЏР±СЂСЊСЃРєР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РџСЂРѕР»РµС‚Р°СЂСЃРєР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РљРѕРјСЃРѕРјРѕР»СЊСЃРєР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». Р—Р°РІРѕРґСЃРєР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РќРѕРІР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». Р¦РµРЅС‚СЂР°Р»СЊРЅР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РњРѕР»РѕРґС‘Р¶РЅР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РЎР°РґРѕРІР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РџРѕР»РµРІР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». Р›РµСЃРЅР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». РЁРєРѕР»СЊРЅР°СЏ',
    'РўРІРµСЂСЃРєР°СЏ РѕР±Р»., Рі. РљР°Р»СЏР·РёРЅ, СѓР». Р‘РѕР»СЊС€Р°СЏ'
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

        // Р’Р°Р»РёРґР°С†РёСЏ
        if (basket.length === 0) {
            alert('РљРѕСЂР·РёРЅР° РїСѓСЃС‚Р°. Р”РѕР±Р°РІСЊС‚Рµ С‚РѕРІР°СЂС‹ РІ РєРѕСЂР·РёРЅСѓ РїРµСЂРµРґ РѕС„РѕСЂРјР»РµРЅРёРµРј Р·Р°РєР°Р·Р°.');
            return;
        }

        if (!name) {
            alert('РџРѕР¶Р°Р»СѓР№СЃС‚Р°, РІРІРµРґРёС‚Рµ РІР°С€Рµ РёРјСЏ');
            document.getElementById('customer-name').focus();
            return;
        }

        if (!phone) {
            alert('РџРѕР¶Р°Р»СѓР№СЃС‚Р°, РІРІРµРґРёС‚Рµ РІР°С€ С‚РµР»РµС„РѕРЅ');
            document.getElementById('customer-phone').focus();
            return;
        }

        const needDelivery = document.getElementById('delivery-needed') && document.getElementById('delivery-needed').checked;
        if (needDelivery) {
            const address = document.getElementById('delivery-address') && document.getElementById('delivery-address').value.trim();
            if (!address) {
                alert('РЈРєР°Р¶РёС‚Рµ Р°РґСЂРµСЃ РґРѕСЃС‚Р°РІРєРё');
                document.getElementById('delivery-address').focus();
                return;
            }
        }

        const paymentChecked = document.querySelector('input[name="payment"]:checked');
        if (!paymentChecked) {
            alert('Р’С‹Р±РµСЂРёС‚Рµ СЃРїРѕСЃРѕР± РѕРїР»Р°С‚С‹');
            return;
        }

        const total = getOrderTotal();
        const address = needDelivery && document.getElementById('delivery-address') ? document.getElementById('delivery-address').value.trim() : '';
        const needUnloading = document.getElementById('unloading-needed') && document.getElementById('unloading-needed').checked;
        const paymentLabels = { cash: 'РќР°Р»РёС‡РЅС‹РјРё РїСЂРё РїРѕР»СѓС‡РµРЅРёРё', card: 'РљР°СЂС‚РѕР№ РїСЂРё РїРѕР»СѓС‡РµРЅРёРё', invoice: 'РџРѕ СЃС‡С‘С‚Сѓ (Р±Р°РЅРєРѕРІСЃРєРёР№ РїРµСЂРµРІРѕРґ)', qr: 'РџРѕ QR-РєРѕРґСѓ' };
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

        // РћС‚РїСЂР°РІРєР° СѓРІРµРґРѕРјР»РµРЅРёСЏ РІР°Рј РЅР° РїРѕС‡С‚Сѓ (РµСЃР»Рё СѓРєР°Р·Р°РЅ FORMSPREE_FORM_ID)
        var clientEmail = document.getElementById('customer-email') ? document.getElementById('customer-email').value.trim() : '';
        try {
            await sendOrderNotification(orderText, name, phone, clientEmail);
        } catch (err) {
            console.warn('РЈРІРµРґРѕРјР»РµРЅРёРµ РЅРµ РѕС‚РїСЂР°РІР»РµРЅРѕ:', err);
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

// Р”РѕСЃС‚Р°РІРєР° РїРѕ РіРѕСЂРѕРґСѓ вЂ” С„РёРєСЃРёСЂРѕРІР°РЅРЅРѕ 1000 в‚Ѕ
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

// РћР±РЅРѕРІР»РµРЅРёРµ СЃРІРѕРґРєРё Р·Р°РєР°Р·Р°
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

// Р¤РѕСЂРјР°С‚РёСЂРѕРІР°РЅРёРµ С†РµРЅС‹
function formatPrice(price) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(price);
}

function formatQty(qty) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 }).format(qty);
}

// РЎРѕС…СЂР°РЅРµРЅРёРµ РєРѕСЂР·РёРЅС‹ РІ localStorage
function saveBasketToStorage() {
    localStorage.setItem('anikeich_basket', JSON.stringify(basket));
}

// Р—Р°РіСЂСѓР·РєР° РєРѕСЂР·РёРЅС‹ РёР· localStorage
function loadBasketFromStorage() {
    const savedBasket = localStorage.getItem('anikeich_basket');
    if (savedBasket) {
        try {
            basket = JSON.parse(savedBasket);
            renderBasket();
        } catch (e) {
            console.error('РћС€РёР±РєР° Р·Р°РіСЂСѓР·РєРё РєРѕСЂР·РёРЅС‹:', e);
        }
    }
}
