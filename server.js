// server.js - Servidor Cloud 24/7 para QuantVisor Pro Mobile
// Compatible con Render, Railway, Vercel, Fly.io, Replit y VPS Node.js

import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { ServerMT5Daemon } from './server_mt5_engine.js';
import { guardRequest, isAuthConfigured } from './auth_guard.js';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.on('unhandledRejection', (reason, promise) => {
    console.error('[Cloud Server SafeGuard] Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err) => {
    console.error('[Cloud Server SafeGuard] Uncaught Exception:', err);
});

const PORT = process.env.PORT || 3000;
const SRC_DIR = path.join(__dirname, 'src');

// Usar directorio temporal seguro para entornos en la nube (Render / Serverless)
const BASE_CACHE = process.env.CACHE_DIR || path.join(os.tmpdir(), 'quantvisor_cache');
const CACHE_DIR = path.join(BASE_CACHE, 'market_data');
const DRAWINGS_DIR = path.join(BASE_CACHE, 'drawings');

try { fs.mkdirSync(CACHE_DIR, { recursive: true }); } catch (e) {}
try { fs.mkdirSync(DRAWINGS_DIR, { recursive: true }); } catch (e) {}

// Inicializar y arrancar el motor MT5 24/7 en segundo plano
let mt5Daemon = null;

function sanitizarNombre(str) {
    return (str || '').replace(/[^a-zA-Z0-9_\-]/g, '_').toUpperCase();
}

// 1. Mapeo de Símbolos a Yahoo Finance
function mapearSimboloYahoo(simbolo) {
    const s = (simbolo || '').trim().toUpperCase();
    switch (s) {
        case 'XAUUSD': case 'GOLD': case 'ORO': return 'GC=F';
        case 'XAGUSD': case 'SILVER': case 'PLATA': return 'SI=F';
        case 'OIL': case 'WTI': case 'CRUDE': case 'PETROLEO': return 'CL=F';
        case 'BRENT': return 'BZ=F';
        case 'NATGAS': case 'GAS': return 'NG=F';
        case 'COPPER': case 'COBRE': return 'HG=F';

        case 'US100': case 'NASDAQ': case 'NQ': case 'NDX': return 'NQ=F';
        case 'SP500': case 'US500': case 'ES': case 'SPX': return 'ES=F';
        case 'US30': case 'DOW': case 'YM': case 'DJI': return 'YM=F';
        case 'RUT': case 'RUSSELL': case 'RTY': return 'RTY=F';
        case 'DAX': case 'GER40': return '^GDAXI';
        case 'FTSE': case 'UK100': return '^FTSE';
        case 'NIKKEI': case 'JP225': return '^N225';

        case 'EURUSD': return 'EURUSD=X';
        case 'GBPUSD': return 'GBPUSD=X';
        case 'USDJPY': return 'USDJPY=X';
        case 'USDCAD': return 'USDCAD=X';
        case 'AUDUSD': return 'AUDUSD=X';
        case 'USDCHF': return 'USDCHF=X';
        case 'NZDUSD': return 'NZDUSD=X';

        case 'BTC': case 'BTCUSD': case 'BTCUSDT': return 'BTC-USD';
        case 'ETH': case 'ETHUSD': case 'ETHUSDT': return 'ETH-USD';
        case 'SOL': case 'SOLUSD': case 'SOLUSDT': return 'SOL-USD';
        case 'BNB': case 'BNBUSD': case 'BNBUSDT': return 'BNB-USD';
        case 'XRP': case 'XRPUSD': case 'XRPUSDT': return 'XRP-USD';
        case 'ADA': case 'ADAUSD': case 'ADAUSDT': return 'ADA-USD';
        case 'DOGE': case 'DOGEUSD': case 'DOGEUSDT': return 'DOGE-USD';
        case 'AVAX': case 'AVAXUSD': case 'AVAXUSDT': return 'AVAX-USD';
        case 'BCH': case 'BCHUSD': case 'BCHUSDT': return 'BCH-USD';
        case 'DOT': case 'DOTUSD': case 'DOTUSDT': return 'DOT-USD';
        case 'LINK': case 'LINKUSD': case 'LINKUSDT': return 'LINK-USD';
        case 'LTC': case 'LTCUSD': case 'LTCUSDT': return 'LTC-USD';
        case 'NEAR': case 'NEARUSD': case 'NEARUSDT': return 'NEAR-USD';
        case 'SHIB': case 'SHIBUSD': case 'SHIBUSDT': return 'SHIB-USD';

        default:
            if (s.endsWith('USDT') && s.length > 4) {
                return `${s.slice(0, -4)}-USD`;
            } else if (s.endsWith('USD') && s.length > 3 && !s.includes('-') && !s.includes('=') && !s.includes('^')) {
                return `${s.slice(0, -3)}-USD`;
            }
            return s;
    }
}

// 2. Mapeo de Intervalos
function mapearIntervaloYahoo(intervalo) {
    const intClean = (intervalo || '1h').trim().toLowerCase();
    switch (intClean) {
        case '1m': return { interval: '1m', range: '5d' };
        case '2m': return { interval: '2m', range: '30d' };
        case '3m': case '5m': return { interval: '5m', range: '60d' };
        case '15m': return { interval: '15m', range: '60d' };
        case '30m': return { interval: '30m', range: '60d' };
        case '1h': case '60m': return { interval: '1h', range: '730d' };
        case '2h': return { interval: '1h', range: '730d' };
        case '4h': return { interval: '1h', range: '730d' };
        case '1d': case 'd': return { interval: '1d', range: '10y' };
        case '1w': case '1wk': case 'w': case '1s': case 's': return { interval: '1wk', range: '10y' };
        case '1mo': case 'm': return { interval: '1mo', range: '10y' };
        default: return { interval: '1h', range: '730d' };
    }
}

function duracionSegundos(intervalo) {
    const intClean = (intervalo || '1h').trim().toLowerCase();
    switch (intClean) {
        case '1m': return 60;
        case '2m': return 120;
        case '3m': return 180;
        case '5m': return 300;
        case '15m': return 900;
        case '30m': return 1800;
        case '1h': case '60m': return 3600;
        case '2h': return 7200;
        case '4h': return 14400;
        case '1d': case 'd': return 86400;
        case '1w': case '1wk': case 'w': case '1s': case 's': return 604800;
        case '1mo': case 'm': return 2592000;
        default: return 3600;
    }
}

// 3. Coalescencia y Fusión de Velas
function coalescerVelas(rawCandles, intervaloObjetivo) {
    if (!Array.isArray(rawCandles) || rawCandles.length === 0) return [];
    const durSec = duracionSegundos(intervaloObjetivo);
    const intClean = (intervaloObjetivo || '1h').toLowerCase();

    if (durSec <= 3600 && intClean !== '2h' && intClean !== '4h') {
        return rawCandles;
    }

    const bucketMap = new Map();
    for (const c of rawCandles) {
        if (!c.time || isNaN(c.open) || isNaN(c.close)) continue;
        const bucketTime = Math.floor(c.time / durSec) * durSec;
        if (!bucketMap.has(bucketTime)) {
            bucketMap.set(bucketTime, {
                time: bucketTime,
                open: c.open,
                high: c.high,
                low: c.low,
                close: c.close,
                volume: c.volume || 0
            });
        } else {
            const b = bucketMap.get(bucketTime);
            b.high = Math.max(b.high, c.high);
            b.low = Math.min(b.low, c.low);
            b.close = c.close;
            b.volume += (c.volume || 0);
        }
    }

    return Array.from(bucketMap.values()).sort((a, b) => a.time - b.time);
}

function fusionarVelas(cached, incoming, intervalo) {
    const rawMap = new Map();
    for (const c of cached) rawMap.set(c.time, c);
    for (const c of incoming) rawMap.set(c.time, c);

    const sortedRaw = Array.from(rawMap.values()).sort((a, b) => a.time - b.time);
    return coalescerVelas(sortedRaw, intervalo);
}

// 4. Ingesta desde Yahoo Finance
async function fetchYahooCandles(simbolo, intervalo) {
    const symYahoo = mapearSimboloYahoo(simbolo);
    const { interval: intYahoo, range } = mapearIntervaloYahoo(intervalo);
    const intClean = (intervalo || '1h').toLowerCase();

    const cacheFile = path.join(CACHE_DIR, `${sanitizarNombre(simbolo)}_${sanitizarNombre(intervalo)}.json`);
    let cached = [];
    if (fs.existsSync(cacheFile)) {
        try { cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch (e) {}
    }

    const endpoints = [
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symYahoo)}?interval=${intYahoo}&range=${range}`,
        `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symYahoo)}?interval=${intYahoo}&range=${range}`
    ];

    for (const url of endpoints) {
        try {
            const res = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'application/json'
                }
            });

            if (!res.ok) continue;

            const data = await res.json();
            const result = data.chart?.result?.[0];
            if (!result || !result.timestamp) continue;

            const timestamps = result.timestamp;
            const quote = result.indicators?.quote?.[0] || {};
            const opens = quote.open || [];
            const highs = quote.high || [];
            const lows = quote.low || [];
            const closes = quote.close || [];
            const volumes = quote.volume || [];

            const incoming = [];
            for (let i = 0; i < timestamps.length; i++) {
                const time = timestamps[i];
                const open = opens[i];
                const high = highs[i] ?? open;
                const low = lows[i] ?? open;
                const close = closes[i] ?? open;
                const volume = volumes[i] ?? 0;

                if (time && open > 0 && close > 0) {
                    incoming.push({ time, open, high, low, close, volume });
                }
            }

            if (incoming.length > 0) {
                const merged = fusionarVelas(cached, incoming, intClean);
                try { fs.writeFileSync(cacheFile, JSON.stringify(merged)); } catch (e) {}
                return merged;
            }
        } catch (err) {}
    }

    return cached.length > 0 ? cached : [];
}

// Inicializar y arrancar el motor MT5 24/7 en segundo plano
try {
    mt5Daemon = new ServerMT5Daemon({
        cacheDir: CACHE_DIR,
        fetchCandlesFn: fetchYahooCandles
    });
    const persistence = mt5Daemon.getPersistenceInfo();
    if (persistence.backend === 'file') {
        console.warn(`[Persistence] ⚠️ ${persistence.warning}`);
    }
    // Restaurar primero el estado remoto (si existe) y luego arrancar
    mt5Daemon.cargarEstadoRemoto()
        .catch(e => console.error('[Persistence] Error inesperado:', e))
        .finally(() => mt5Daemon.start());
} catch (e) {
    console.error('Error al arrancar mt5Daemon:', e);
}

// Volcar estado remoto antes de que Render detenga/reinicie el proceso
let shuttingDown = false;
async function apagadoOrdenado(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[Shutdown] ${signal} recibido. Guardando estado...`);
    try {
        if (mt5Daemon) {
            mt5Daemon.guardarEstadoPersistente();
            await Promise.race([mt5Daemon.guardarEstadoRemoto(), new Promise(r => setTimeout(r, 8000))]);
        }
    } catch (e) {
        console.error('[Shutdown] Error al guardar estado:', e.message);
    }
    process.exit(0);
}
process.on('SIGTERM', () => apagadoOrdenado('SIGTERM'));
process.on('SIGINT', () => apagadoOrdenado('SIGINT'));
if (!isAuthConfigured()) {
    console.warn('[Auth] ⚠️ QV_PASSWORD no está configurada: la interfaz y la API permanecerán bloqueadas hasta definirla.');
}

// 5. Tipos MIME
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf'
};

// 6. Servidor HTTP
const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    let parsedUrl;
    try {
        parsedUrl = new URL(req.url, 'http://localhost');
    } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'URL inválida' }));
        return;
    }
    const query = Object.fromEntries(parsedUrl.searchParams);
    const pathname = parsedUrl.pathname;

    // Límite de tamaño de body (1 MB) para todos los POST: evita agotar memoria
    req.on('error', () => {});
    if (req.method === 'POST') {
        let received = 0;
        req.on('data', chunk => {
            received += chunk.length;
            if (received > 1048576 && !res.headersSent) {
                res.writeHead(413, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Body demasiado grande (máx 1 MB)' }));
                req.destroy();
            }
        });
    }

    // Control de acceso (Basic Auth + anti-CSRF). /health y /api/ping quedan públicos para keep-alive.
    if (!guardRequest(req, res, pathname, 'cloud')) return;

    // API: /api/mt5/daemon_state
    if (pathname === '/api/mt5/daemon_state') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(mt5Daemon ? mt5Daemon.getState() : { error: 'Daemon not running' }));
        return;
    }

    // API: /api/mt5/daemon_control
    if (pathname === '/api/mt5/daemon_control' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body || '{}');
                if (mt5Daemon) {
                    if (data.action === 'START') mt5Daemon.start();
                    else if (data.action === 'PAUSE') mt5Daemon.pause();
                    else if (data.action === 'RESET') mt5Daemon.resetChallenge(data.tier || 100000);
                    else if (data.action === 'PANIC') mt5Daemon.cerrarTodasLasPosiciones('Pánico Cloud 24/7');
                }
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: true, state: mt5Daemon ? mt5Daemon.getState() : null }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: /api/mt5/daemon_configure
    if (pathname === '/api/mt5/daemon_configure' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body || '{}');
                if (mt5Daemon) {
                    if (data.bot && typeof data.bot === 'object') {
                        const rawBot = data.bot;
                        const safeBot = {
                            id: String(rawBot.id || `custom_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
                            name: String(rawBot.name || 'Custom Bot').slice(0, 120),
                            enabled: rawBot.enabled !== false,
                            multiAsset: Boolean(rawBot.multiAsset),
                            symbols: Array.isArray(rawBot.symbols) ? rawBot.symbols.map(s => String(s).trim().toUpperCase()).filter(Boolean).slice(0, 20) : ['BTC-USD'],
                            timeframe: String(rawBot.timeframe || '1h').toLowerCase().slice(0, 8),
                            strategyType: String(rawBot.strategyType || 'donchian_breakout').slice(0, 40),
                            magic: Math.max(1, Math.min(99999999, parseInt(rawBot.magic, 10) || 8801)),
                            allocatedCapital: Math.max(100, Math.min(10000000, parseFloat(rawBot.allocatedCapital) || 25000)),
                            riskMode: rawBot.riskMode === 'LOTS' ? 'LOTS' : 'PCT',
                            riskValue: Math.max(0.01, Math.min(20.0, parseFloat(rawBot.riskValue) || 1.0)),
                            params: (rawBot.params && typeof rawBot.params === 'object') ? rawBot.params : {}
                        };
                        mt5Daemon.setBot(safeBot);
                    }
                    if (Array.isArray(data.symbols)) mt5Daemon.setSymbols(data.symbols);
                    if (data.riskMode === 'LOTS' || data.riskMode === 'PCT') mt5Daemon.challengeConfig.riskMode = data.riskMode;
                    if (data.riskValue !== undefined) {
                        const rv = parseFloat(data.riskValue);
                        if (Number.isFinite(rv) && rv > 0 && rv <= 20) mt5Daemon.challengeConfig.riskValue = rv;
                    }
                    if (data.tier) {
                        const t = parseFloat(data.tier);
                        if (Number.isFinite(t) && t >= 1000 && t <= 10000000) mt5Daemon.challengeConfig.tier = t;
                    }
                    mt5Daemon.guardarEstadoPersistente();
                }
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: true, state: mt5Daemon ? mt5Daemon.getState() : null }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: /api/mt5/manual_order
    if (pathname === '/api/mt5/manual_order' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body || '{}');
                if (!mt5Daemon) throw new Error('Daemon no disponible');
                const sym = data.symbol || 'BTC-USD';
                const type = data.type || 'BUY';
                const lots = parseFloat(data.lots) || 0.10;
                const price = parseFloat(data.price) || 0;
                const sl = parseFloat(data.sl) || 0;
                const tp = parseFloat(data.tp) || 0;
                const ticket = mt5Daemon.orderSend(sym, type, lots, price, sl, tp, 'Manual Cloud');
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: true, ticket }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: /api/mt5/close_order
    if (pathname === '/api/mt5/close_order' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body || '{}');
                if (!mt5Daemon) throw new Error('Daemon no disponible');
                const ok = mt5Daemon.cerrarPosicion(parseInt(data.ticket, 10), null, 'Cierre Manual Cloud');
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: ok }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: /api/mt5/fleet_toggle_bot
    if (pathname === '/api/mt5/fleet_toggle_bot' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body || '{}');
                if (!mt5Daemon) throw new Error('Daemon no disponible');
                const ok = mt5Daemon.toggleBot(data.botId, data.enabled, {
                    riskMode: data.riskMode,
                    riskValue: data.riskValue
                });
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: ok, state: mt5Daemon.getState() }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: /api/mt5/fleet_control
    if (pathname === '/api/mt5/fleet_control' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body || '{}');
                if (!mt5Daemon) throw new Error('Daemon no disponible');
                if (data.action === 'START_ALL') mt5Daemon.setAllBots(true);
                else if (data.action === 'PAUSE_ALL') mt5Daemon.setAllBots(false);
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: true, state: mt5Daemon.getState() }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: /api/mt5/delete_bot
    if (pathname === '/api/mt5/delete_bot' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body || '{}');
                if (!mt5Daemon || typeof mt5Daemon.deleteBot !== 'function') {
                    throw new Error('Daemon no soporta eliminación de bots');
                }
                const ok = mt5Daemon.deleteBot(data.botId, data.closePositions !== false);
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ success: Boolean(ok), state: mt5Daemon.getState() }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: /api/mobile_access_info (URL HTTPS fija en Render para abrir/compartir QR)
    if (pathname === '/api/mobile_access_info') {
        const renderEnv = String(process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');
        const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
        const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
        const isLoopback = /^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(rawHost);
        const inferredScheme = (forwardedProto === 'http' || forwardedProto === 'https')
            ? forwardedProto
            : (isLoopback ? 'http' : 'https');
        const publicUrl = renderEnv || (rawHost ? `${inferredScheme}://${rawHost}` : null);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
            port: Number(PORT),
            httpsPort: null,
            lanUrls: [],
            tunnelUrl: publicUrl,
            primaryUrl: publicUrl,
            qrEndpoint: '/api/qr.svg',
            installReady: Boolean(publicUrl && publicUrl.startsWith('https://')),
            authEnabled: isAuthConfigured(),
            cloudMode: true
        }));
        return;
    }

    // API: /api/qr.svg (Generación local ISO/IEC 18004 de código QR sin servicios externos)
    if (pathname === '/api/qr.svg') {
        const rawUrl = String(parsedUrl.searchParams.get('url') || '').trim();
        if (!rawUrl || rawUrl.length > 512) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'Parámetro url inválido o vacío (1..512 caracteres)' }));
            return;
        }
        let targetUrl = null;
        try {
            targetUrl = new URL(rawUrl);
        } catch (e) {
            targetUrl = null;
        }
        if (!targetUrl || (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:')) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'El esquema de URL debe ser http: o https:' }));
            return;
        }
        try {
            const svg = await QRCode.toString(targetUrl.toString(), {
                type: 'svg',
                margin: 2,
                width: 220,
                color: { dark: '#131722', light: '#ffffff' }
            });
            res.writeHead(200, {
                'Content-Type': 'image/svg+xml; charset=utf-8',
                'Cache-Control': 'no-store'
            });
            res.end(svg);
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: /api/history
    if (pathname === '/api/history') {
        const symbol = parsedUrl.searchParams.get('symbol') || 'BTC-USD';
        const interval = parsedUrl.searchParams.get('interval') || '1h';

        try {
            const candles = await fetchYahooCandles(symbol, interval);
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(candles));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: /api/drawings
    if (pathname === '/api/drawings') {
        if (req.method === 'GET') {
            const symbol = parsedUrl.searchParams.get('symbol') || 'BTC-USD';
            const safeName = sanitizarNombre(symbol);
            const filePath = path.join(DRAWINGS_DIR, `${safeName}.json`);
            if (fs.existsSync(filePath)) {
                try {
                    const content = fs.readFileSync(filePath, 'utf8');
                    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ symbol, drawingsJson: content }));
                    return;
                } catch (e) {}
            }
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ symbol, drawingsJson: '[]' }));
            return;
        }

        if (req.method === 'POST') {
            let body = '';
            req.on('data', chunk => { body += chunk; });
            req.on('end', () => {
                try {
                    const data = JSON.parse(body);
                    const symbol = data.symbol || 'BTC-USD';
                    const safeName = sanitizarNombre(symbol);
                    const drawingsJson = typeof data.drawingsJson === 'string'
                        ? data.drawingsJson
                        : JSON.stringify(data.drawingsJson || []);
                    const filePath = path.join(DRAWINGS_DIR, `${safeName}.json`);
                    fs.writeFileSync(filePath, drawingsJson, 'utf8');
                    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ success: true, symbol }));
                } catch (err) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: err.message }));
                }
            });
            return;
        }
    }

    // API: /api/backtest/list_csvs
    if (pathname === '/api/backtest/list_csvs') {
        try {
            const scanDirs = [
                __dirname,
                path.join(__dirname, '..'),
                path.join(__dirname, 'datasets'),
                path.join(__dirname, 'data'),
                path.join(__dirname, 'csv')
            ];
            const foundFiles = [];
            const seenNames = new Set();

            scanDirs.forEach(dir => {
                try {
                    if (fs.existsSync(dir)) {
                        const items = fs.readdirSync(dir);
                        items.forEach(file => {
                            if (file.toLowerCase().endsWith('.csv') && !seenNames.has(file.toLowerCase())) {
                                seenNames.add(file.toLowerCase());
                                const fullPath = path.join(dir, file);
                                const stats = fs.statSync(fullPath);
                                let detectedSym = 'CUSTOM';
                                const clean = file.toUpperCase();
                                if (clean.includes('XAU') || clean.includes('GOLD')) detectedSym = 'XAUUSD';
                                else if (clean.includes('BTC')) detectedSym = 'BTC-USD';
                                else if (clean.includes('ETH')) detectedSym = 'ETH-USD';
                                else if (clean.includes('SOL')) detectedSym = 'SOL-USD';
                                else if (clean.includes('EURUSD')) detectedSym = 'EURUSD';
                                else if (clean.includes('NASDAQ') || clean.includes('NDX')) detectedSym = 'NASDAQ';
                                else if (clean.includes('SP500') || clean.includes('SPX')) detectedSym = 'SP500';
                                else {
                                    const m = file.replace(/\.csv$/i, '').match(/^[a-zA-Z0-9_\-]+/);
                                    if (m) detectedSym = m[0].toUpperCase();
                                }

                                foundFiles.push({
                                    name: file,
                                    filename: file,
                                    path: fullPath,
                                    size: stats.size,
                                    sizeBytes: stats.size,
                                    symbol: detectedSym,
                                    sizeFormatted: (stats.size / (1024 * 1024)).toFixed(2) + ' MB'
                                });
                            }
                        });
                    }
                } catch(e) {}
            });

            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: true, count: foundFiles.length, files: foundFiles }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, error: err.message }));
        }
        return;
    }

    // API: /api/backtest/read_csv?file=<name>&limit=50000
    if (pathname === '/api/backtest/read_csv') {
        try {
            const fileName = (query.file || '').trim();
            if (!fileName || !/\.csv$/i.test(fileName) || fileName !== path.basename(fileName) || fileName.includes('..')) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Nombre de archivo no válido o prohibido' }));
                return;
            }

            const candidatePaths = [
                path.join(__dirname, fileName),
                path.join(__dirname, '..', fileName),
                path.join(__dirname, 'datasets', fileName),
                path.join(__dirname, 'data', fileName),
                path.join(__dirname, 'csv', fileName)
            ];

            let targetPath = null;
            for (const p of candidatePaths) {
                if (fs.existsSync(p)) {
                    targetPath = p;
                    break;
                }
            }

            if (!targetPath) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: `Archivo '${fileName}' no encontrado` }));
                return;
            }

            const stat = fs.statSync(targetPath);
            const maxBytes = Math.min(stat.size, 16 * 1024 * 1024);
            const buf = Buffer.alloc(maxBytes);
            const fd = fs.openSync(targetPath, 'r');
            try {
                fs.readSync(fd, buf, 0, maxBytes, 0);
            } finally {
                fs.closeSync(fd);
            }
            const content = buf.toString('utf8');
            const limit = Math.min(Math.max(parseInt(query.limit, 10) || 50000, 1), 200000);
            const lines = content.split(/\r?\n/);
            const truncated = lines.slice(0, limit).join('\n');

            res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8' });
            res.end(truncated);
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: /api/backtest/find_bot_source (Buscar código fuente .mq5 o .json compañero para un .ex5)
    if (pathname === '/api/backtest/find_bot_source') {
        try {
            const rawName = (query.name || parsedUrl.searchParams.get('name') || '').trim();
            if (!rawName) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Falta parámetro name' }));
                return;
            }

            const baseName = path.basename(rawName).replace(/\.(ex5|mq5|json)$/i, '').toLowerCase();
            const searchDirs = [
                __dirname,
                path.join(__dirname, '..'),
                path.join(__dirname, 'bots'),
                path.join(__dirname, 'datasets'),
                path.join(__dirname, 'src'),
                path.join(__dirname, '..', 'pattern_discovery_engine', 'data', 'output'),
                path.join(__dirname, '..', 'pattern_discovery_engine', 'artifacts'),
                path.join(__dirname, '..', 'Bots'),
                path.join(__dirname, '..', 'Proyectos'),
                path.join(__dirname, '..', 'MQL5', 'Experts')
            ];

            let foundFile = null;
            for (const d of searchDirs) {
                if (!fs.existsSync(d)) continue;
                try {
                    const files = fs.readdirSync(d);
                    for (const f of files) {
                        if (f.toLowerCase().replace(/\.(mq5|json)$/i, '') === baseName && (f.toLowerCase().endsWith('.mq5') || f.toLowerCase().endsWith('.json'))) {
                            foundFile = path.join(d, f);
                            break;
                        }
                    }
                } catch (e) {}
                if (foundFile) break;
            }

            if (!foundFile) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, message: 'Fuente de bot no encontrada' }));
                return;
            }

            const content = fs.readFileSync(foundFile, 'utf8');
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                success: true,
                filename: path.basename(foundFile),
                isMq5: foundFile.toLowerCase().endsWith('.mq5'),
                isJson: foundFile.toLowerCase().endsWith('.json'),
                content: content
            }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // Keep-alive público: no expone información de la cuenta
    if (pathname === '/api/ping' || pathname === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok' }));
        return;
    }

    // API: /api/status (protegido por guardRequest)
    if (pathname === '/api/status') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'ok',
            server: 'QuantVisor Cloud Engine',
            version: '2.1.0',
            mode: 'SIMULATION',
            dataSource: 'Yahoo Finance (puede tener retraso)',
            uptime: Math.floor(process.uptime()),
            daemonStatus: mt5Daemon?.account?.status || 'UNKNOWN',
            openPositions: mt5Daemon?.openPositions?.length || 0,
            persistence: mt5Daemon?.getPersistenceInfo ? mt5Daemon.getPersistenceInfo() : 'file',
            authEnabled: isAuthConfigured(),
            platform: process.platform
        }));
        return;
    }

    // Rutas /api/* desconocidas: 404 JSON (no caer al fallback SPA)
    if (pathname.startsWith('/api/')) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Endpoint no encontrado' }));
        return;
    }

    // Static Files
    let filePath = path.join(SRC_DIR, pathname === '/' ? 'index.html' : pathname);
    if (filePath !== SRC_DIR && !filePath.startsWith(SRC_DIR + path.sep)) {
        res.writeHead(403);
        res.end('Acceso denegado');
        return;
    }

    let isFile = false;
    try { isFile = fs.statSync(filePath).isFile(); } catch (e) { isFile = false; }
    if (!isFile) {
        filePath = path.join(SRC_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const isManifest = path.basename(filePath).toLowerCase() === 'manifest.json';
    const isSw = path.basename(filePath).toLowerCase() === 'sw.js';
    const contentType = isManifest
        ? 'application/manifest+json; charset=utf-8'
        : (MIME_TYPES[ext] || 'application/octet-stream');
    const isHtmlOrSw = filePath.endsWith('index.html') || isSw;
    const headers = { 'Content-Type': contentType };
    if (isManifest) {
        headers['Cache-Control'] = 'no-cache';
    }
    if (isSw) {
        headers['Service-Worker-Allowed'] = '/';
    }
    if (isHtmlOrSw) {
        headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
        headers['Pragma'] = 'no-cache';
        headers['Expires'] = '0';
    }

    try {
        const content = fs.readFileSync(filePath);
        res.writeHead(200, headers);
        res.end(content);
    } catch (err) {
        res.writeHead(500);
        res.end('Error al leer archivo estático');
    }
});

server.listen(PORT, () => {
    console.log(`🌐 QuantVisor Cloud Engine corriendo exitosamente en el puerto ${PORT}`);

    // Auto Keep-Alive nativo para Render Free (evita que el servidor entre en reposo)
    const keepAliveUrl = process.env.RENDER_EXTERNAL_URL || process.env.KEEP_ALIVE_URL;
    if (keepAliveUrl) {
        console.log(`[KeepAlive] Activando auto-ping automático cada 10 min para: ${keepAliveUrl}`);
        setInterval(async () => {
            try {
                const pingRes = await fetch(`${keepAliveUrl}/health`);
                if (pingRes.ok) {
                    console.log(`[KeepAlive] Auto-ping exitoso a ${keepAliveUrl}/health`);
                }
            } catch (e) {
                console.error('[KeepAlive] Auto-ping error:', e.message);
            }
        }, 10 * 60 * 1000);
    }
});

