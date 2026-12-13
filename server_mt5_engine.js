/**
 * server_mt5_engine.js - Motor Autónomo de Ejecución Virtual MT5 24/7 Multi-Activo
 * Ejecuta bots de trading institucionales de forma continua en segundo plano en Node.js
 * Compatible con Render Cloud, VPS y servidores locales.
 */

import fs from 'fs';
import path from 'path';

// =========================================================================
// DEFINICIÓN INSTITUCIONAL: QUANT ENGINE PRO PORTFOLIOS (VORONOI V22)
// =========================================================================
const QUANT_PORTFOLIO_V22_CENTROIDS = [
    // Pattern #1: EURUSD MultiChannel BUY (offset 0)
    -0.039669, -0.068399, -0.020032, -0.068753, 0.036939, 0.002130, 0.009721, 0.019322, 0.007465, 0.047692, 
    0.226570, 0.231722, 0.207459, 0.205554, 0.215485, 0.222908, 0.222886, 0.188941, 0.200979, 0.208084, 
    0.223063, 0.205061, 0.178057, 0.204222, 0.207702, 0.201739, 0.196347, 0.187087, 0.198814, 0.192874, 
    -0.313182, -0.456937, -0.663775, -0.660840, -0.706325, -0.675805, -0.657673, -0.725226, -0.661286, -0.598897, 
    2.903000, -0.068903,

    // Pattern #2: EURUSD MultiChannel BUY (offset 42)
    -0.039669, -0.068399, -0.020032, -0.068753, 0.036939, 0.002130, 0.009721, 0.019322, 0.007465, 0.047692, 
    0.226570, 0.231722, 0.207459, 0.205554, 0.215485, 0.222908, 0.222886, 0.188941, 0.200979, 0.208084, 
    0.223063, 0.205061, 0.178057, 0.204222, 0.207702, 0.201739, 0.196347, 0.187087, 0.198814, 0.192874, 
    -0.313182, -0.456937, -0.663775, -0.660840, -0.706325, -0.675805, -0.657673, -0.725226, -0.661286, -0.598897, 
    2.903000, -0.068903,

    // Pattern #3: XAUUSD Regime SELL (offset 84)
    0.043666, 0.076782, 0.122585, 0.170043, 0.563951, 0.280932, -0.134208, 0.395974, 0.082856, 0.256238, 
    0.226833, 0.234255, 0.200290, 0.151096, 0.211542, 0.326652, 0.328147, 0.306281, 0.297911, 0.301204, 
    0.170033, 0.197085, 0.201958, 0.201720, 0.199905, 0.293051, 0.320398, 0.260530, 0.293956, 0.317755, 
    -0.937938, -0.886358, -0.854826, -0.731741, 0.172086, 1.244040, 1.012704, 0.683825, 0.559899, 1.001910, 
    0.043668, 0.000274,

    // Pattern #4: XAUUSD Regime BUY (offset 126)
    -0.054092, 0.077148, 0.054771, 0.001063, 0.101509, 0.081565, 0.012815, 0.166060, 0.176456, 0.100875, 
    0.207766, 0.211232, 0.174765, 0.199693, 0.170029, 0.169178, 0.150174, 0.230205, 0.216928, 0.230472, 
    0.171447, 0.172173, 0.170869, 0.188811, 0.185567, 0.200271, 0.205189, 0.165134, 0.206145, 0.238304, 
    -1.172953, -1.356691, -1.433244, -1.299548, -1.273120, -1.056001, -1.018452, -0.703622, -0.358895, -0.089524, 
    -0.854949, 0.993361
];

const QUANT_PORTFOLIO_V22_SCALERS = {
    'EURUSD': {
        atr_mean: 0.00074286,
        atr_std: 0.00034908,
        vsa_mean: 7.2993029342e-13,
        vsa_std: 1.7285123050e-12
    },
    'XAUUSD': {
        atr_mean: 8.12734225,
        atr_std: 2.06717516,
        vsa_mean: 7.7689706309e-04,
        vsa_std: 3.1069393766e-04
    }
};

const QUANT_PORTFOLIO_V22_PATTERNS = [
    {
        id: 1,
        symbol: 'EURUSD',
        magic: 920000,
        direction: 1, // BUY
        pattern_type: 1, // MultiChannel
        window_size: 10,
        centroid_len: 42,
        centroid_offset: 0,
        tolerance: 4.2154,
        tp_multiplier: 2.0,
        sl_multiplier: 1.5,
        max_bars: 12,
        weight: 0.25
    },
    {
        id: 1,
        symbol: 'EURUSD',
        magic: 920001,
        direction: 1, // BUY
        pattern_type: 1, // MultiChannel
        window_size: 10,
        centroid_len: 42,
        centroid_offset: 42,
        tolerance: 4.2154,
        tp_multiplier: 1.5,
        sl_multiplier: 1.5,
        max_bars: 12,
        weight: 0.25
    },
    {
        id: 1,
        symbol: 'XAUUSD',
        magic: 920002,
        direction: -1, // SELL
        pattern_type: 3, // Regime
        window_size: 10,
        centroid_len: 42,
        centroid_offset: 84,
        tolerance: 4.4025,
        tp_multiplier: 2.0,
        sl_multiplier: 1.0,
        max_bars: 12,
        weight: 0.25,
        regime_code: 1, // Trend
        regime_threshold: 0.35,
        er_period: 20
    },
    {
        id: 12,
        symbol: 'XAUUSD',
        magic: 920003,
        direction: 1, // BUY
        pattern_type: 3, // Regime
        window_size: 10,
        centroid_len: 42,
        centroid_offset: 126,
        tolerance: 3.5648,
        tp_multiplier: 2.0,
        sl_multiplier: 1.0,
        max_bars: 12,
        weight: 0.25,
        regime_code: 1, // Trend
        regime_threshold: 0.35,
        er_period: 20
    }
];

export class ServerMT5Daemon {
    constructor(options = {}) {
        this.cacheDir = options.cacheDir || './quantvisor_cache';
        this.stateFile = path.join(this.cacheDir, 'mt5_daemon_state.json');
        this.fetchCandlesFn = options.fetchCandlesFn || null;

        // Persistencia remota opcional (Upstash Redis REST)
        this.remoteUrl = String(options.redisUrl || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
        this.remoteToken = options.redisToken || process.env.UPSTASH_REDIS_REST_TOKEN || '';
        this.remoteKey = options.redisKey || process.env.QV_STATE_KEY || 'quantvisor:mt5_daemon_state';
        this.remoteSaveDelayMs = options.remoteSaveDelayMs || 15000;
        this.remoteSaveTimer = null;
        this.remoteReady = false; // solo true tras una lectura remota exitosa
        this.remoteLastSavedAt = null;
        this.remoteLastError = null;

        // Notificaciones opcionales por Telegram
        this.telegramToken = options.telegramToken || process.env.TELEGRAM_BOT_TOKEN || '';
        this.telegramChatId = options.telegramChatId || process.env.TELEGRAM_CHAT_ID || '';

        this.isRunning = false;
        this.timer = null;
        this._cycleInFlight = false;
        this.pollIntervalMs = options.pollIntervalMs || 10000; // 10 segundos por ciclo

        // Control institucional de frecuencia y sobre-operativa (Anti-churning & Cooldown)
        this.lastTradeBarTimes = {};
        this.tradeCooldowns = {};

        // Símbolos por defecto del Portafolio Multi-Activo
        this.symbols = ['BTC-USD', 'ETH-USD', 'SOL-USD', 'XAUUSD', 'EURUSD'];
        this.activeBotId = 'multiasset_champion';

        // Especificaciones Institucionales de Contrato MT5 (con apalancamiento específico por clase de activo)
        this.symbolSpecs = {
            'XAUUSD':   { contractSize: 100,    pointVal: 100,    spread: 1.2,     commPerLot: 5.0, digits: 2, leverage: 100 },
            'BTC-USD':  { contractSize: 1,      pointVal: 1,      spread: 4.5,     commPerLot: 3.0, digits: 2, leverage: 100 },
            'ETH-USD':  { contractSize: 1,      pointVal: 1,      spread: 0.5,     commPerLot: 2.0, digits: 2, leverage: 100 },
            'SOL-USD':  { contractSize: 1,      pointVal: 1,      spread: 0.1,     commPerLot: 1.5, digits: 2, leverage: 100 },
            'EURUSD':   { contractSize: 100000, pointVal: 100000, spread: 0.00008, commPerLot: 5.0, digits: 5, leverage: 100 },
            'NASDAQ':   { contractSize: 20,     pointVal: 20,     spread: 1.5,     commPerLot: 4.0, digits: 2, leverage: 50 },
            'SP500':    { contractSize: 50,     pointVal: 50,     spread: 0.4,     commPerLot: 4.0, digits: 2, leverage: 50 }
        };

        // Configuración de Challenge Prop Firm
        this.challengeConfig = {
            tier: 100000,
            dailyLossLimitPct: 5.0,
            maxTotalLossPct: 10.0,
            profitTargetPct: 8.0,
            leverage: 100,
            riskMode: 'PCT',         // 'LOTS' (Fijo) o 'PCT' (%)
            riskValue: 1.0,          // 1.0% o 0.10 lotes
            maxOpenPerAsset: 1,      // Máximo 1 orden abierta por activo por bot
            maxOpenPerSymbolGlobal: 2, // Máximo 2 órdenes simultáneas por símbolo en toda la flota
            maxTotalOpen: 12         // Máximo 12 órdenes en todo el portafolio
        };

        // Estado de Cuenta
        this.account = {
            initialBalance: 100000,
            balance: 100000,
            equity: 100000,
            margin: 0,
            freeMargin: 100000,
            marginLevel: 0,
            dayStartEquity: 100000,
            peakEquity: 100000,
            lastDayResetTimestamp: Math.floor(Date.now() / 1000),
            floatingPnL: 0,
            status: 'ACTIVE'         // 'ACTIVE', 'WARNING', 'PASSED', 'VIOLATED'
        };

        this.openPositions = [];
        this.closedPositions = [];
        this.nextTicket = 508001;
        this.equityHistory = [{
            time: Math.floor(Date.now() / 1000),
            balance: 100000,
            equity: 100000
        }];
        this.journalLogs = [];

        // Estado en tiempo real de cada activo del portafolio
        this.assetMatrix = {};
        this.symbols.forEach(sym => {
            this.assetMatrix[sym] = {
                symbol: sym,
                price: 0,
                signal: 'WAITING',
                openTradesCount: 0,
                floatingPnL: 0,
                atr: 0,
                lastUpdate: Math.floor(Date.now() / 1000)
            };
        });

        // Catálogo de Bots Multi-Activo (Flota Concurrente - Solo Multi-Activo)
        this.botsCatalog = {
            port_v22_2assets: {
                id: 'port_v22_2assets',
                name: 'QuantEngine Pro V22 — 2-Assets Portfolio (EURUSD + XAUUSD M15)',
                enabled: true,
                multiAsset: true,
                symbols: ['EURUSD', 'XAUUSD'],
                timeframe: '15m',
                strategyType: 'quant_portfolio_v22',
                magic: 920000,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.03,
                description: 'Portafolio cuantitativo institucional auditado: 4 patrones matemáticos de centroides Voronoi.',
                params: {
                    atrPeriod: 14,
                    timeExitBars: 12,
                    maxConcurrent: 4,
                    patternsCount: 4
                }
            },
            port_v22_2s: {
                id: 'port_v22_2s',
                name: 'QuantEngine Pro V22 — Multi-Strategy Alpha (XAUUSD + BTC-USD H1)',
                enabled: true,
                multiAsset: true,
                symbols: ['XAUUSD', 'BTC-USD'],
                timeframe: '1h',
                strategyType: 'quant_portfolio_h1',
                magic: 930000,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.10,
                description: 'Portafolio Multi-Estrategia H1 auditado (XAUUSD Donchian Breakout + BTC-USD Squeeze Expansion).',
                params: {
                    atrPeriod: 14,
                    timeExitBars: 24,
                    maxConcurrent: 2
                }
            },
            port_v21_btc_quad: {
                id: 'port_v21_btc_quad',
                name: 'QuantEngine Pro V21 — Quad Portfolio (XAUUSD + USTEC + BTCUSD + EURUSD)',
                enabled: true,
                multiAsset: true,
                symbols: ['XAUUSD', 'NASDAQ', 'BTC-USD', 'EURUSD'],
                timeframe: '1h',
                strategyType: 'donchian_breakout',
                magic: 940000,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.30,
                description: 'Portafolio multi-activo de 4 activos no correlacionados para diversificación macro.',
                params: {
                    donchianPeriod: 24,
                    atrPeriod: 14,
                    slAtrMult: 1.5,
                    tpAtrMult: 2.5
                }
            },
            multiasset_champion: {
                id: 'multiasset_champion',
                name: 'Mega Alpha Multi-Asset Champion (Crypto + Oro + Forex)',
                enabled: true,
                multiAsset: true,
                symbols: ['BTC-USD', 'ETH-USD', 'SOL-USD', 'XAUUSD', 'EURUSD'],
                timeframe: '1h',
                strategyType: 'donchian_breakout',
                magic: 8801,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.10,
                description: 'Estrategia institucional que opera concurrentemente sobre Bitcoin, Ethereum, Solana, Oro y EURUSD.',
                params: {
                    donchianPeriod: 24,
                    atrPeriod: 14,
                    slAtrMult: 1.5,
                    tpAtrMult: 3.0,
                    useTrailing: true,
                    trailingAtrMult: 1.2
                }
            },
            gold_m30_squeeze: {
                id: 'gold_m30_squeeze',
                name: 'QuantEngine Gold M30 SuperTrend Squeeze (Champion 82/100)',
                enabled: true,
                multiAsset: false,
                symbols: ['XAUUSD'],
                timeframe: '30m',
                strategyType: 'vcp_squeeze',
                magic: 883030,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.10,
                description: 'Campeón M30 Oro con SuperTrend, Squeeze Release y filtro macro EMA 50.',
                params: {
                    donchianPeriod: 20,
                    atrPeriod: 14,
                    slAtrMult: 1.25,
                    tpAtrMult: 3.0,
                    emaPeriod: 50,
                    timeExitBars: 24,
                    useTrailing: true,
                    trailingAtrMult: 1.2
                }
            },
            pine_ustec_h1: {
                id: 'pine_ustec_h1',
                name: 'QuantEngine Pine USTEC H1 — NASDAQ Squeeze Momentum (87.8/100)',
                enabled: true,
                multiAsset: false,
                symbols: ['NASDAQ'],
                timeframe: '1h',
                strategyType: 'vcp_squeeze',
                magic: 882001,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.03,
                description: 'Estrategia validada Squeeze Momentum con DMI/ADX y EMA 200 en NASDAQ.',
                params: {
                    donchianPeriod: 20,
                    atrPeriod: 14,
                    slAtrMult: 1.25,
                    tpAtrMult: 3.0,
                    emaPeriod: 200,
                    timeExitBars: 24,
                    useTrailing: true,
                    trailingAtrMult: 1.2
                }
            },
            pine_btc_h1: {
                id: 'pine_btc_h1',
                name: 'QuantEngine Pine BTC H1 — Bitcoin Squeeze Momentum (84.8/100)',
                enabled: true,
                multiAsset: false,
                symbols: ['BTC-USD'],
                timeframe: '1h',
                strategyType: 'vcp_squeeze',
                magic: 882002,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.10,
                description: 'Estrategia validada Squeeze Momentum con DMI/ADX y EMA 50 en Bitcoin.',
                params: {
                    donchianPeriod: 20,
                    atrPeriod: 14,
                    slAtrMult: 1.25,
                    tpAtrMult: 3.0,
                    emaPeriod: 50,
                    timeExitBars: 24,
                    useTrailing: true,
                    trailingAtrMult: 1.2
                }
            },
            suite_4assets_multi: {
                id: 'suite_4assets_multi',
                name: 'QuantEngine 4-Assets Multi-Indicator Suite (Oro + BTC + USTEC + EURUSD)',
                enabled: true,
                multiAsset: true,
                symbols: ['XAUUSD', 'BTC-USD', 'NASDAQ', 'EURUSD'],
                timeframe: '1h',
                strategyType: 'donchian_breakout',
                magic: 20261030,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.10,
                description: 'Suite institucional 4-activos simultáneos con filtros dinámicos y trailing stop.',
                params: {
                    donchianPeriod: 20,
                    atrPeriod: 14,
                    slAtrMult: 1.5,
                    tpAtrMult: 3.0,
                    useTrailing: true,
                    trailingAtrMult: 1.2
                }
            }
        };

        this.cargarEstadoPersistente();
        this.log(`[DaemonInit] Motor MT5 24/7 inicializado con cesta: [${this.symbols.join(', ')}].`);
    }

    // =========================================================================
    // PERSISTENCIA EN DISCO (ATÓMICA CON BACKUP .BAK)
    // =========================================================================
    cargarEstadoPersistente() {
        const bakFile = `${this.stateFile}.bak`;
        let parsed = null;
        try {
            if (fs.existsSync(this.stateFile)) {
                const raw = fs.readFileSync(this.stateFile, 'utf8');
                parsed = JSON.parse(raw);
            }
        } catch (e) {
            console.warn('[Daemon] Archivo primario corrupto, intentando recuperar desde .bak:', e.message);
            try {
                if (fs.existsSync(bakFile)) {
                    const rawBak = fs.readFileSync(bakFile, 'utf8');
                    parsed = JSON.parse(rawBak);
                    console.log('[Daemon] Estado recuperado exitosamente desde respaldo .bak');
                }
            } catch (bakErr) {
                console.warn('[Daemon] Respaldo .bak también inválido:', bakErr.message);
            }
        }
        if (parsed) {
            this.aplicarEstadoGuardado(parsed);
        }
    }

    aplicarEstadoGuardado(saved) {
        if (!saved || typeof saved !== 'object') return;
        const isSafeKey = (k) => k && k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
        if (saved.account && typeof saved.account === 'object') {
            Object.keys(saved.account).filter(isSafeKey).forEach(k => {
                this.account[k] = saved.account[k];
            });
        }
        if (Array.isArray(saved.openPositions)) this.openPositions = saved.openPositions;
        if (Array.isArray(saved.closedPositions)) this.closedPositions = saved.closedPositions;
        if (Array.isArray(saved.equityHistory)) this.equityHistory = saved.equityHistory;
        if (Array.isArray(saved.symbols) && saved.symbols.length > 0) {
            this.symbols = [...new Set(['BTC-USD', 'ETH-USD', 'SOL-USD', 'XAUUSD', 'EURUSD', ...saved.symbols])];
            this.symbols.forEach(sym => {
                if (!this.assetMatrix[sym]) {
                    this.assetMatrix[sym] = {
                        symbol: sym,
                        price: 0,
                        signal: 'WAITING',
                        openTradesCount: 0,
                        floatingPnL: 0,
                        atr: 0,
                        lastUpdate: Math.floor(Date.now() / 1000)
                    };
                }
            });
        }
        if (saved.botsCatalog && typeof saved.botsCatalog === 'object') {
            Object.keys(saved.botsCatalog).filter(isSafeKey).forEach(k => {
                const src = saved.botsCatalog[k];
                if (!src || typeof src !== 'object') return;
                if (this.botsCatalog[k]) {
                    Object.keys(src).filter(isSafeKey).forEach(prop => {
                        this.botsCatalog[k][prop] = src[prop];
                    });
                } else {
                    const cleanBot = {};
                    Object.keys(src).filter(isSafeKey).forEach(prop => {
                        cleanBot[prop] = src[prop];
                    });
                    this.botsCatalog[k] = cleanBot;
                }
            });
        }
        if (saved.activeBotId && isSafeKey(saved.activeBotId) && this.botsCatalog[saved.activeBotId]) {
            this.activeBotId = saved.activeBotId;
        }
        if (saved.challengeConfig && typeof saved.challengeConfig === 'object') {
            Object.keys(saved.challengeConfig).filter(isSafeKey).forEach(k => {
                this.challengeConfig[k] = saved.challengeConfig[k];
            });
        }
        if (saved.lastTradeBarTimes && typeof saved.lastTradeBarTimes === 'object') {
            Object.keys(saved.lastTradeBarTimes).filter(isSafeKey).forEach(k => {
                this.lastTradeBarTimes[k] = saved.lastTradeBarTimes[k];
            });
        }
        if (saved.tradeCooldowns && typeof saved.tradeCooldowns === 'object') {
            Object.keys(saved.tradeCooldowns).filter(isSafeKey).forEach(k => {
                this.tradeCooldowns[k] = saved.tradeCooldowns[k];
            });
        }
        if (saved.nextTicket) this.nextTicket = saved.nextTicket;
        if (saved.isRunning !== undefined) this.isRunning = saved.isRunning;
    }

    serializarEstado() {
        return {
            account: this.account,
            openPositions: this.openPositions,
            closedPositions: this.closedPositions.slice(0, 100),
            equityHistory: this.equityHistory.slice(-500),
            symbols: this.symbols,
            activeBotId: this.activeBotId,
            botsCatalog: this.botsCatalog,
            challengeConfig: this.challengeConfig,
            lastTradeBarTimes: this.lastTradeBarTimes,
            tradeCooldowns: this.tradeCooldowns,
            nextTicket: this.nextTicket,
            isRunning: this.isRunning,
            lastSavedAt: new Date().toISOString()
        };
    }

    guardarEstadoPersistente() {
        try {
            if (!fs.existsSync(this.cacheDir)) {
                fs.mkdirSync(this.cacheDir, { recursive: true });
            }
            const tmpFile = `${this.stateFile}.tmp`;
            const bakFile = `${this.stateFile}.bak`;
            const payload = JSON.stringify(this.serializarEstado(), null, 2);
            fs.writeFileSync(tmpFile, payload, 'utf8');
            if (fs.existsSync(this.stateFile)) {
                try {
                    fs.copyFileSync(this.stateFile, bakFile);
                } catch (_) {}
            }
            fs.renameSync(tmpFile, this.stateFile);
        } catch (e) {
            console.warn('[Daemon] Error al guardar estado persistente:', e.message);
        }
        this.programarGuardadoRemoto();
    }

    // =========================================================================
    // PERSISTENCIA REMOTA (Upstash Redis REST - opcional, plan gratuito)
    // Necesaria en hosts con disco efímero (Render Free): sin ella el estado
    // se pierde en cada reinicio/redeploy.
    // =========================================================================
    hasRemoteStore() {
        return Boolean(this.remoteUrl && this.remoteToken);
    }

    getPersistenceInfo() {
        if (this.hasRemoteStore()) {
            return { backend: 'upstash-redis', key: this.remoteKey, lastSavedAt: this.remoteLastSavedAt, lastError: this.remoteLastError };
        }
        return { backend: 'file', path: this.stateFile, warning: 'En hosts con disco efímero (Render Free) el estado se pierde al reiniciar. Configure UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN.' };
    }

    async cargarEstadoRemoto(maxAttempts = 3) {
        if (!this.hasRemoteStore()) return false;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                const resp = await fetch(`${this.remoteUrl}/get/${encodeURIComponent(this.remoteKey)}`, {
                    headers: { Authorization: `Bearer ${this.remoteToken}` }
                });
                if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
                const json = await resp.json();
                this.remoteReady = true;
                this.remoteLastError = null;
                if (json && typeof json.result === 'string' && json.result.length > 0) {
                    this.aplicarEstadoGuardado(JSON.parse(json.result));
                    this.log(`[Persistence] Estado restaurado desde Upstash Redis (balance $${Number(this.account.balance).toFixed(2)}, ${this.openPositions.length} posiciones abiertas).`);
                    return true;
                }
                this.log('[Persistence] Upstash Redis conectado, sin estado previo. Se usa el estado inicial.');
                return false;
            } catch (e) {
                this.remoteLastError = e.message;
                if (attempt < maxAttempts) {
                    await new Promise(r => setTimeout(r, 1000 * attempt * attempt));
                }
            }
        }
        // No se habilitan escrituras remotas para no sobrescribir un estado válido que no pudimos leer
        this.log(`[Persistence ERROR] No se pudo leer el estado remoto tras ${maxAttempts} intentos (${this.remoteLastError}). Guardado remoto desactivado hasta reiniciar.`);
        return false;
    }

    programarGuardadoRemoto() {
        if (!this.hasRemoteStore() || !this.remoteReady || this.remoteSaveTimer) return;
        // Agrupa escrituras para respetar la cuota gratuita de Upstash
        this.remoteSaveTimer = setTimeout(() => {
            this.remoteSaveTimer = null;
            this.guardarEstadoRemoto();
        }, this.remoteSaveDelayMs);
        if (typeof this.remoteSaveTimer.unref === 'function') this.remoteSaveTimer.unref();
    }

    async guardarEstadoRemoto() {
        if (!this.hasRemoteStore() || !this.remoteReady) return false;
        if (this.remoteSaveTimer) {
            clearTimeout(this.remoteSaveTimer);
            this.remoteSaveTimer = null;
        }
        try {
            const resp = await fetch(`${this.remoteUrl}/set/${encodeURIComponent(this.remoteKey)}`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${this.remoteToken}`, 'Content-Type': 'text/plain' },
                body: JSON.stringify(this.serializarEstado())
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            this.remoteLastSavedAt = new Date().toISOString();
            this.remoteLastError = null;
            return true;
        } catch (e) {
            this.remoteLastError = e.message;
            console.warn('[Daemon] Error al guardar estado remoto:', e.message);
            return false;
        }
    }

    // =========================================================================
    // NOTIFICACIONES TELEGRAM (opcional)
    // =========================================================================
    notificar(msg) {
        if (!this.telegramToken || !this.telegramChatId || typeof fetch === 'undefined') return;
        if (!/OrderSend SUCCESS|OrderClose|PanicClose|ChallengeReset|ACCOUNT VIOLATED|CHALLENGE PASSED|Persistence ERROR/.test(msg)) return;
        fetch(`https://api.telegram.org/bot${this.telegramToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: this.telegramChatId, text: `QuantVisor (SIMULACIÓN)\n${msg}`, disable_web_page_preview: true })
        }).catch(e => console.warn('[Telegram] Error al enviar:', e.message));
    }

    log(msg) {
        const timeStr = new Date().toLocaleTimeString();
        const entry = { time: timeStr, msg };
        this.journalLogs.unshift(entry);
        if (this.journalLogs.length > 300) this.journalLogs.pop();
        console.log(`[MT5 24/7] ${timeStr} - ${msg}`);
        this.notificar(msg);
    }

    // =========================================================================
    // CONTROL DEL DAEMON 24/7 & FLOTA MULTI-BOT
    // =========================================================================
    start() {
        if (this.isRunning && this.timer) return;
        this.isRunning = true;
        this.guardarEstadoPersistente();
        const activeCount = this.getActiveBots().length;
        this.log(`🚀 [DaemonStarted] Flota MT5 24/7 activada en segundo plano (${activeCount} bots activos concurrentes).`);

        if (!this.timer) {
            this.timer = setInterval(() => this.ejecutarCiclo(), this.pollIntervalMs);
        }
        this.ejecutarCiclo();
    }

    pause() {
        this.isRunning = false;
        this.guardarEstadoPersistente();
        this.log(`⏸ [DaemonPaused] Flota MT5 pausada en segundo plano.`);
    }

    stop() {
        this.pause();
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    getActiveBots() {
        return Object.values(this.botsCatalog).filter(b => b.enabled !== false);
    }

    toggleBot(botId, enabled, options = {}) {
        if (!botId || botId === '__proto__' || botId === 'constructor' || botId === 'prototype' || !Object.hasOwn(this.botsCatalog, botId)) return false;
        this.botsCatalog[botId].enabled = !!enabled;
        if (options.riskMode) this.botsCatalog[botId].riskMode = options.riskMode;
        if (options.riskValue !== undefined) this.botsCatalog[botId].riskValue = parseFloat(options.riskValue);
        this.guardarEstadoPersistente();
        this.log(`[FleetToggle] Bot '${this.botsCatalog[botId].name}' (${botId}) -> ${enabled ? 'ACTIVADO 🟢' : 'PAUSADO ⏸'}`);
        return true;
    }

    setAllBots(enabled) {
        Object.values(this.botsCatalog).forEach(b => {
            b.enabled = !!enabled;
        });
        this.guardarEstadoPersistente();
        this.log(`[FleetControl] Toda la flota de bots ha sido ${enabled ? 'ACTIVADA' : 'PAUSADA'}.`);
    }

    setBotRisk(botId, riskMode, riskValue) {
        if (!botId || botId === '__proto__' || botId === 'constructor' || botId === 'prototype' || !Object.hasOwn(this.botsCatalog, botId)) return false;
        if (riskMode) this.botsCatalog[botId].riskMode = riskMode;
        if (riskValue !== undefined) this.botsCatalog[botId].riskValue = parseFloat(riskValue);
        this.guardarEstadoPersistente();
        this.log(`[FleetRisk] Riesgo de '${this.botsCatalog[botId].name}' fijado a ${this.botsCatalog[botId].riskValue} (${this.botsCatalog[botId].riskMode})`);
        return true;
    }

    puedeOperar(magic, symbol, curBarTime) {
        if (!this.tradeCooldowns) this.tradeCooldowns = {};
        if (!this.lastTradeBarTimes) this.lastTradeBarTimes = {};

        const tradeKey = `${magic}_${symbol}`;
        const now = Date.now();

        if (this.tradeCooldowns[tradeKey] && now < this.tradeCooldowns[tradeKey]) {
            return false;
        }
        if (curBarTime && this.lastTradeBarTimes[tradeKey] === curBarTime) {
            return false;
        }
        return true;
    }

    registrarOperacion(magic, symbol, barTime) {
        if (!this.lastTradeBarTimes) this.lastTradeBarTimes = {};
        if (!this.tradeCooldowns) this.tradeCooldowns = {};
        const tradeKey = `${magic}_${symbol}`;
        if (barTime) {
            this.lastTradeBarTimes[tradeKey] = barTime;
        }
        this.tradeCooldowns[tradeKey] = Date.now() + 15000;
    }

    getFleetStats() {
        const stats = {};
        Object.values(this.botsCatalog).forEach(bot => {
            const magic = bot.magic;
            const matchBotMagic = (p) => p.magic === magic || (bot.id === 'port_v22_2assets' && p.magic >= 920000 && p.magic < 920004);
            const openForBot = this.openPositions.filter(matchBotMagic);
            const closedForBot = this.closedPositions.filter(matchBotMagic);
            
            let wins = 0;
            let grossProfit = 0;
            let grossLoss = 0;
            let netPnL = 0;

            closedForBot.forEach(p => {
                netPnL += p.profit;
                if (p.profit > 0) {
                    wins++;
                    grossProfit += p.profit;
                } else if (p.profit < 0) {
                    grossLoss += Math.abs(p.profit);
                }
            });

            const totalTrades = closedForBot.length;
            const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
            const floatingPnL = openForBot.reduce((acc, p) => acc + (p.profit || 0), 0);

            stats[bot.id] = {
                id: bot.id,
                name: bot.name,
                magic: bot.magic,
                enabled: bot.enabled !== false,
                symbols: Array.isArray(bot.symbols) ? bot.symbols : [bot.symbol || 'BTC-USD'],
                timeframe: bot.timeframe || '1h',
                strategyType: bot.strategyType || 'donchian_breakout',
                riskMode: bot.riskMode || 'PCT',
                riskValue: bot.riskValue !== undefined ? bot.riskValue : 1.0,
                openCount: openForBot.length,
                floatingPnL: parseFloat(floatingPnL.toFixed(2)),
                tradesCount: totalTrades,
                winRate: parseFloat(winRate.toFixed(1)),
                netPnL: parseFloat(netPnL.toFixed(2))
            };
        });
        return stats;
    }

    setSymbols(symbolsArray) {
        if (!Array.isArray(symbolsArray) || symbolsArray.length === 0) return;
        this.symbols = [...new Set(symbolsArray)];
        this.symbols.forEach(s => {
            if (!this.assetMatrix[s]) {
                this.assetMatrix[s] = {
                    symbol: s,
                    price: 0,
                    signal: 'WAITING',
                    openTradesCount: 0,
                    floatingPnL: 0,
                    atr: 0,
                    lastUpdate: Math.floor(Date.now() / 1000)
                };
            }
        });
        this.guardarEstadoPersistente();
        this.log(`[SymbolsUpdated] Cesta general actualizada: [${this.symbols.join(', ')}]`);
    }

    setBot(botConfig) {
        if (!botConfig || !botConfig.name) return;
        const id = botConfig.id || `custom_bot_${Date.now()}`;
        if (id === '__proto__' || id === 'constructor' || id === 'prototype') return;
        botConfig.id = id;
        if (botConfig.enabled === undefined) botConfig.enabled = true;
        this.botsCatalog[id] = botConfig;
        this.activeBotId = id;
        if (Array.isArray(botConfig.symbols) && botConfig.symbols.length > 0) {
            this.setSymbols(botConfig.symbols);
        }
        this.guardarEstadoPersistente();
        this.log(`[BotInstalled] Bot '${botConfig.name}' añadido a la flota 24/7.`);
    }

    deleteBot(botId, closePositions = true) {
        if (!botId || botId === '__proto__' || botId === 'constructor' || botId === 'prototype') return false;
        const bot = this.botsCatalog[botId];
        if (!bot) return false;
        if (closePositions && Array.isArray(this.openPositions)) {
            const isBotMagic = (m) => bot.id === 'port_v22_2assets'
                ? (m >= 920000 && m <= 920003)
                : (m === (bot.magic || 8801));
            const toClose = this.openPositions.filter(p => isBotMagic(p.magic));
            toClose.forEach(pos => {
                this.cerrarPosicion(pos.ticket, pos.currentPrice, 'Bot eliminado');
            });
        }
        delete this.botsCatalog[botId];
        if (this.activeBotId === botId) {
            this.activeBotId = Object.keys(this.botsCatalog)[0] || null;
        }
        this.guardarEstadoPersistente();
        this.log(`[BotDeleted] Bot '${bot.name}' (${botId}) eliminado de la flota 24/7.`);
        return true;
    }

    // =========================================================================
    // CICLO PERIÓDICO MULTI-BOT CONCURRENTE (EVERY 10 SECONDS, CON MUTEX)
    // =========================================================================
    async ejecutarCiclo() {
        if (this._cycleInFlight) return;
        this._cycleInFlight = true;
        try {
            const activeBots = this.getActiveBots();

            // 1. Unificar todos los símbolos necesarios (cesta base + símbolos de bots activos)
            const neededSymbolsSet = new Set(this.symbols);
            const neededPairs = new Map();
            this.symbols.forEach(s => neededPairs.set(`${s}_1h`, { sym: s, tf: '1h' }));
            activeBots.forEach(bot => {
                const tf = (bot.timeframe || '1h').toLowerCase();
                const syms = Array.isArray(bot.symbols) ? bot.symbols : (bot.symbol ? [bot.symbol] : []);
                syms.forEach(s => {
                    neededSymbolsSet.add(s);
                    neededPairs.set(`${s}_${tf}`, { sym: s, tf });
                });
            });
            const neededSymbols = Array.from(neededSymbolsSet);

            // 0. Reset diario de Equidad a las 00:00 GMT (Regla Prop Firm Guardian)
            const nowSec = Math.floor(Date.now() / 1000);
            const currentDay = Math.floor(nowSec / 86400);
            const lastResetDay = Math.floor((this.account.lastDayResetTimestamp || nowSec) / 86400);
            if (currentDay > lastResetDay) {
                this.account.dayStartEquity = this.account.equity;
                this.account.lastDayResetTimestamp = nowSec;
                this.log(`[DailyReset] Medianoche GMT detectada en Daemon 24/7. Equidad base fijada en: $${this.account.dayStartEquity.toFixed(2)}`);
                this.guardarEstadoPersistente();
            }

            // 2. Procesar velas, cotizaciones y posiciones abiertas para cada símbolo y temporalidad requerida
            const candlesByPair = {};
            const candlesBySymbol = {};
            for (const sym of neededSymbols) {
                const primaryCandles = await this.procesarSimbolo(sym, '1h', true);
                candlesBySymbol[sym] = primaryCandles;
                candlesByPair[`${sym}_1h`] = primaryCandles;
            }
            for (const [pairKey, { sym, tf }] of neededPairs.entries()) {
                if (candlesByPair[pairKey] !== undefined) continue;
                candlesByPair[pairKey] = await this.procesarSimbolo(sym, tf, false);
            }

            // Evaluar reglas Prop Firm inmediatamente tras actualizar PnL flotante y cierres SL/TP
            this.evaluarReglasPropFirm();

            // 3. Si la flota está activa y la cuenta no violó reglas, evaluar señales para CADA bot activo
            if (this.isRunning && this.account.status !== 'VIOLATED') {
                for (const bot of activeBots) {
                    const tf = (bot.timeframe || '1h').toLowerCase();
                    const botSyms = Array.isArray(bot.symbols) && bot.symbols.length > 0 ? bot.symbols : [bot.symbol || 'BTC-USD'];
                    for (const sym of botSyms) {
                        const candles = candlesByPair[`${sym}_${tf}`] || candlesBySymbol[sym];
                        if (candles && candles.length >= 25 && !candles._isSyntheticFallback) {
                            this.evaluarEstrategiaParaBot(sym, candles, bot);
                        }
                    }
                }
            }

            // 4. Re-evaluar reglas de cumplimiento Prop Firm tras posibles aperturas
            this.evaluarReglasPropFirm();

            // 5. Registrar curva de capital
            const lastEq = this.equityHistory[this.equityHistory.length - 1];
            if (!lastEq || Math.abs(lastEq.equity - this.account.equity) >= 1 || (nowSec - lastEq.time >= 60)) {
                this.equityHistory.push({
                    time: nowSec,
                    balance: this.account.balance,
                    equity: this.account.equity
                });
                if (this.equityHistory.length > 1000) this.equityHistory.shift();
                this.guardarEstadoPersistente();
            }
        } catch (err) {
            console.error('[Daemon Error en ciclo]:', err.message);
        } finally {
            this._cycleInFlight = false;
        }
    }

    async procesarSimbolo(sym, tf = '1h', updatePositions = true) {
        let candles = [];
        const hasLiveFeed = typeof this.fetchCandlesFn === 'function';
        if (hasLiveFeed) {
            try {
                candles = await this.fetchCandlesFn(sym, tf);
            } catch (e) {}
            if (!Array.isArray(candles) || candles.length < 25) {
                return null;
            }
        } else {
            // Modo test unitario offline (sin proveedor de red configurado)
            candles = this.generarVelasFallback(sym, 100);
        }

        const lastBar = candles[candles.length - 1];
        if (!lastBar || !(lastBar.close > 0)) return null;

        if (!updatePositions) {
            return candles;
        }

        const curPrice = lastBar.close;
        const atr = this.calcularATR(candles, 14);

        // Actualizar matriz de activos en tiempo real
        if (!this.assetMatrix[sym]) {
            this.assetMatrix[sym] = { symbol: sym };
        }
        this.assetMatrix[sym].price = curPrice;
        this.assetMatrix[sym].atr = parseFloat(atr.toFixed(specDigits(sym)));
        this.assetMatrix[sym].lastUpdate = Math.floor(Date.now() / 1000);

        // Procesar posiciones abiertas de este activo (SL, TP, Horizon Exit, Trailing stop)
        this.procesarTicksEnPosiciones(sym, lastBar, atr, candles);

        // Actualizar estadísticas de matriz para este activo
        const symOpen = this.openPositions.filter(p => p.symbol === sym);
        this.assetMatrix[sym].openTradesCount = symOpen.length;
        this.assetMatrix[sym].floatingPnL = parseFloat(symOpen.reduce((acc, p) => acc + p.profit, 0).toFixed(2));

        return candles;
    }

    procesarTicksEnPosiciones(sym, candle, atr, candles = null) {
        const spec = this.symbolSpecs[sym] || { contractSize: 1, pointVal: 1, digits: 2 };
        const curPrice = candle.close;

        for (let i = this.openPositions.length - 1; i >= 0; i--) {
            const pos = this.openPositions[i];
            if (pos.symbol !== sym) continue;

            const isBuy = pos.type === 'BUY';
            const halfSpread = (spec.spread || 0) * 0.5;
            const markPrice = parseFloat((isBuy ? (curPrice - halfSpread) : (curPrice + halfSpread)).toFixed(spec.digits));
            pos.currentPrice = markPrice;
            const priceDiff = isBuy ? (markPrice - pos.openPrice) : (pos.openPrice - markPrice);
            pos.profit = (priceDiff * pos.lots * spec.pointVal) - pos.commission;

            // Stop Loss en tiempo real (con slippage realista ante gaps: llena al peor entre pos.sl y markPrice)
            if (pos.sl > 0) {
                const hitSL = isBuy ? (markPrice <= pos.sl) : (markPrice >= pos.sl);
                if (hitSL) {
                    const slExecPrice = isBuy ? Math.min(pos.sl, markPrice) : Math.max(pos.sl, markPrice);
                    this.cerrarPosicion(pos.ticket, slExecPrice, 'Stop Loss (SL)');
                    continue;
                }
            }

            // Take Profit en tiempo real
            if (pos.tp > 0) {
                const hitTP = isBuy ? (markPrice >= pos.tp) : (markPrice <= pos.tp);
                if (hitTP) {
                    this.cerrarPosicion(pos.ticket, pos.tp, 'Take Profit (TP)');
                    continue;
                }
            }

            // Salida por Horizonte Temporal (maxBars)
            if (pos.maxBars && pos.maxBars > 0 && candle.time && pos.time) {
                let barSeconds = 3600;
                if (Array.isArray(candles) && candles.length >= 2) {
                    const diffSec = candles[candles.length - 1].time - candles[candles.length - 2].time;
                    if (diffSec > 0) barSeconds = diffSec;
                }
                const barsElapsed = Math.floor((candle.time - pos.time) / barSeconds);
                if (barsElapsed >= pos.maxBars) {
                    this.cerrarPosicion(pos.ticket, markPrice, `Time Exit (${pos.maxBars} bars)`);
                    continue;
                }
            }

            // Trailing Stop dinámico estrictamente para el bot propietario de la posición (por Magic Number)
            const bot = Object.values(this.botsCatalog).find(b =>
                b.magic === pos.magic || (b.id === 'port_v22_2assets' && pos.magic >= 920000 && pos.magic < 920004)
            );
            if (bot && bot.params && bot.params.useTrailing && pos.profit > 0) {
                const mult = bot.params.trailingAtrMult || 1.2;
                const trailDist = (atr && atr > 0) ? (atr * mult) : (pos.openPrice * 0.015);
                if (isBuy) {
                    const newSL = markPrice - trailDist;
                    if (newSL > (pos.sl || 0) && newSL > pos.openPrice) {
                        pos.sl = parseFloat(newSL.toFixed(spec.digits));
                        this.log(`[TrailingStop] Ticket #${pos.ticket} (${bot.name} en ${sym}) SL ajustado a ${pos.sl}`);
                    }
                } else {
                    const newSL = markPrice + trailDist;
                    if ((pos.sl === 0 || newSL < pos.sl) && newSL < pos.openPrice) {
                        pos.sl = parseFloat(newSL.toFixed(spec.digits));
                        this.log(`[TrailingStop] Ticket #${pos.ticket} (${bot.name} en ${sym}) SL ajustado a ${pos.sl}`);
                    }
                }
            }
        }

        // Recalcular métricas de cuenta consolidadas
        const totalFloating = this.openPositions.reduce((acc, p) => acc + p.profit, 0);
        this.account.floatingPnL = parseFloat(totalFloating.toFixed(2));
        this.account.equity = parseFloat((this.account.balance + totalFloating).toFixed(2));
        this.account.peakEquity = Math.max(this.account.peakEquity, this.account.equity);
        this.account.freeMargin = parseFloat((this.account.equity - this.account.margin).toFixed(2));
        this.account.marginLevel = this.account.margin > 0 ? (this.account.equity / this.account.margin) * 100 : 0;
    }

    evaluarPatronQuantPortfolio(candles, pattern, scaler) {
        const w = pattern.window_size || 10;
        if (!candles || candles.length < w + 22) return null;

        // Filtro de régimen de Kaufman ER para patrones tipo 3 (Regime Trend)
        if (pattern.pattern_type === 3 && pattern.regime_threshold) {
            const er = this.calcularKaufmanER(candles.slice(0, -1), pattern.er_period || 20);
            if (pattern.regime_code === 1 && er < pattern.regime_threshold) {
                return null;
            }
        }

        // Extraer velas cerradas previas (1..w) sin sesgo de vela en formación
        const closed = candles.slice(-w - 1, -1);
        if (closed.length < w) return null;

        const atr = this.calcularATR(candles.slice(0, -1), 14);
        const lastClosed = closed[closed.length - 1];
        const cSpread = Math.max(0, lastClosed.high - lastClosed.low);
        const vSafe = (lastClosed.volume > 0) ? lastClosed.volume : 1;
        const vsaVal = cSpread / vSafe;

        const safeAtrStd = (!scaler || scaler.atr_std <= 1e-12) ? 1.0 : scaler.atr_std;
        const safeVsaStd = (!scaler || scaler.vsa_std <= 1e-9) ? 1.0 : scaler.vsa_std;
        let scaledAtr = scaler ? ((atr - scaler.atr_mean) / safeAtrStd) : 0;
        let scaledVsa = (scaler && scaler.vsa_std > 1e-9 && lastClosed.volume > 0)
            ? ((vsaVal - scaler.vsa_mean) / safeVsaStd)
            : ((cSpread / Math.max(atr, 1e-8)) - 1.0);

        scaledAtr = Math.max(-3.0, Math.min(3.0, scaledAtr));
        scaledVsa = Math.max(-3.0, Math.min(3.0, scaledVsa));

        const vec = new Float64Array(42);
        const volLookback = candles.slice(-w - 22, -1).map(c => c.volume || 1);

        for (let i = 0; i < w; i++) {
            const bar = closed[i];
            const barAtr = Math.max(atr, 1e-8);

            let bNorm = (bar.close - bar.open) / barAtr;
            bNorm = Math.max(-3.0, Math.min(3.0, bNorm));
            vec[i] = bNorm;

            let uwNorm = (bar.high - Math.max(bar.open, bar.close)) / barAtr;
            uwNorm = Math.max(0.0, Math.min(3.0, uwNorm));
            vec[w + i] = uwNorm;

            let lwNorm = (Math.min(bar.open, bar.close) - bar.low) / barAtr;
            lwNorm = Math.max(0.0, Math.min(3.0, lwNorm));
            vec[2 * w + i] = lwNorm;

            const vEndIdx = volLookback.length - (w - i);
            const vWindow = volLookback.slice(Math.max(0, vEndIdx - 20), vEndIdx);
            let vMean = 1.0, vStd = 1.0;
            if (vWindow.length > 0) {
                const sum = vWindow.reduce((a, b) => a + b, 0);
                vMean = sum / vWindow.length;
                const variance = vWindow.reduce((a, b) => a + Math.pow(b - vMean, 2), 0) / Math.max(1, vWindow.length - 1);
                vStd = Math.sqrt(variance);
                if (vStd <= 1e-8) vStd = 1.0;
            }
            let vNorm = ((bar.volume || 1) - vMean) / vStd;
            vNorm = Math.max(-3.0, Math.min(3.0, vNorm));
            vec[3 * w + i] = vNorm;
        }

        vec[40] = scaledAtr;
        vec[41] = scaledVsa;

        const offset = pattern.centroid_offset;
        let sqSum = 0;
        for (let k = 0; k < 42; k++) {
            const diff = vec[k] - QUANT_PORTFOLIO_V22_CENTROIDS[offset + k];
            sqSum += diff * diff;
        }
        const distance = Math.sqrt(sqSum);

        // Evaluación estricta contra el radio de tolerancia auditado (sin multiplicadores artificiales)
        if (distance <= pattern.tolerance) {
            return {
                match: true,
                distance,
                direction: pattern.direction === 1 ? 'BUY' : 'SELL',
                tpMult: pattern.tp_multiplier,
                slMult: pattern.sl_multiplier,
                maxBars: pattern.max_bars || 12,
                atr,
                weight: pattern.weight || 0.25
            };
        }

        return null;
    }

    evaluarEstrategiaParaBot(sym, candles, bot) {
        if (!candles || candles.length < 25) return;

        // Reglas de portafolio y límites de concurrencia globales
        const maxTotal = this.challengeConfig.maxTotalOpen || 12;
        if (this.openPositions.length >= maxTotal) return;

        const maxPerSymGlobal = this.challengeConfig.maxOpenPerSymbolGlobal || 2;
        const symGlobalOpen = this.openPositions.filter(p => p.symbol === sym).length;
        if (symGlobalOpen >= maxPerSymGlobal) return;

        const stratType = bot.strategyType || bot.id || 'donchian_breakout';
        const curBar = candles[candles.length - 1];
        const signalBar = candles[candles.length - 2]; // Vela cerrada confirmada (anti-repintado)
        const prevBar = candles[candles.length - 3];
        if (!signalBar || !prevBar) return;
        const curPrice = curBar.close;

        // 0. Portafolio Cuantitativo V22 (Centroides Voronoi 42-D)
        if (stratType === 'quant_portfolio_v22' || bot.id === 'port_v22_2assets') {
            const patternsForSym = QUANT_PORTFOLIO_V22_PATTERNS.filter(p => p.symbol === sym);
            const portOpen = this.openPositions.filter(p => p.magic >= 920000 && p.magic < 920004);
            if (portOpen.length >= ((bot.params && bot.params.maxConcurrent) || 4)) return;

            for (let patIdx = 0; patIdx < patternsForSym.length; patIdx++) {
                const pattern = patternsForSym[patIdx];
                if (this.openPositions.some(p => p.magic === pattern.magic)) continue;
                if (!this.puedeOperar(pattern.magic, sym, signalBar.time)) continue;

                const scaler = QUANT_PORTFOLIO_V22_SCALERS[sym];
                const matchRes = this.evaluarPatronQuantPortfolio(candles, pattern, scaler);
                if (matchRes && matchRes.match) {
                    const isBuy = matchRes.direction === 'BUY';
                    const slPrice = isBuy ? (curPrice - matchRes.atr * matchRes.slMult) : (curPrice + matchRes.atr * matchRes.slMult);
                    const tpPrice = isBuy ? (curPrice + matchRes.atr * matchRes.tpMult) : (curPrice - matchRes.atr * matchRes.tpMult);
                    const lots = this.calcularLotajeParaBot(bot, sym, curPrice, slPrice, pattern.weight);
                    const comment = `P#${pattern.id} [${sym}] Dist:${matchRes.distance.toFixed(3)}`;
                    if (this.assetMatrix[sym]) {
                        this.assetMatrix[sym].signal = `${matchRes.direction} (V22 P#${pattern.id})`;
                    }
                    const ticket = this.orderSend(sym, matchRes.direction, lots, curPrice, slPrice, tpPrice, comment, pattern.magic, bot.name, matchRes.maxBars);
                    if (ticket) {
                        this.registrarOperacion(pattern.magic, sym, signalBar.time);
                    }
                }
            }
            return;
        }

        // Limitar a máximo 1 orden abierta por este bot en este activo
        const botOpenInSym = this.openPositions.filter(p => p.symbol === sym && p.magic === bot.magic).length;
        if (botOpenInSym >= (bot.maxOpenPerAsset || 1)) return;
        if (!this.puedeOperar(bot.magic, sym, signalBar.time)) return;

        const closedCandles = candles.slice(0, -1);
        const atr = this.calcularATR(closedCandles, (bot.params && bot.params.atrPeriod) || 14);

        let signal = null;
        let slPrice = 0;
        let tpPrice = 0;
        const maxBars = (bot.params && bot.params.timeExitBars) || 0;

        // 0b. Portafolio Multi-Estrategia H1 (XAUUSD Donchian + BTC-USD Squeeze Expansion)
        if (stratType === 'quant_portfolio_h1' || bot.id === 'port_v22_2s') {
            const lookback = candles.slice(-26, -2);
            if (lookback.length >= 24) {
                const maxH = Math.max(...lookback.map(c => c.high));
                const minL = Math.min(...lookback.map(c => c.low));
                if (sym === 'XAUUSD') {
                    if (signalBar.high >= maxH && signalBar.close > prevBar.close) {
                        signal = 'BUY';
                        slPrice = curPrice - (atr * 1.5);
                        tpPrice = curPrice + (atr * 3.0);
                    } else if (signalBar.low <= minL && signalBar.close < prevBar.close) {
                        signal = 'SELL';
                        slPrice = curPrice + (atr * 1.5);
                        tpPrice = curPrice - (atr * 3.0);
                    }
                } else {
                    const emaVal = this.calcularEMA(closedCandles, 50);
                    if (signalBar.close > emaVal && signalBar.high >= maxH && signalBar.close > prevBar.close) {
                        signal = 'BUY';
                        slPrice = curPrice - (atr * 1.25);
                        tpPrice = curPrice + (atr * 3.2);
                    } else if (signalBar.close < emaVal && signalBar.low <= minL && signalBar.close < prevBar.close) {
                        signal = 'SELL';
                        slPrice = curPrice + (atr * 1.25);
                        tpPrice = curPrice - (atr * 3.2);
                    }
                }
            }
        }
        // 1. Donchian Breakout (evaluado sobre vela cerrada signalBar)
        else if (stratType === 'donchian_breakout' || stratType === 'multiasset_champion' || stratType === 'gold_rush' || stratType === 'eurusd_vcp') {
            const period = (bot.params && bot.params.donchianPeriod) || 20;
            const lookback = candles.slice(-period - 2, -2);
            if (lookback.length >= period) {
                const maxH = Math.max(...lookback.map(c => c.high));
                const minL = Math.min(...lookback.map(c => c.low));
                const slMult = (bot.params && bot.params.slAtrMult) || 1.5;
                const tpMult = (bot.params && bot.params.tpAtrMult) || 3.0;

                if (signalBar.high >= maxH && signalBar.close > prevBar.close) {
                    signal = 'BUY';
                    slPrice = curPrice - (atr * slMult);
                    tpPrice = curPrice + (atr * tpMult);
                } else if (signalBar.low <= minL && signalBar.close < prevBar.close) {
                    signal = 'SELL';
                    slPrice = curPrice + (atr * slMult);
                    tpPrice = curPrice - (atr * tpMult);
                }
            }
        }
        // 2. VCP Squeeze
        else if (stratType === 'vcp_squeeze' || stratType === 'btc_vcp' || stratType === 'crypto_vcp_ensemble') {
            const emaPeriod = (bot.params && bot.params.emaPeriod) || 200;
            const emaVal = this.calcularEMA(closedCandles, emaPeriod);
            const period = (bot.params && bot.params.donchianPeriod) || 20;
            const lookback = candles.slice(-period - 2, -2);
            if (lookback.length >= period) {
                const maxH = Math.max(...lookback.map(c => c.high));
                const minL = Math.min(...lookback.map(c => c.low));
                const slMult = (bot.params && bot.params.slAtrMult) || 1.25;
                const tpMult = (bot.params && bot.params.tpAtrMult) || 3.2;

                if (signalBar.close > emaVal && signalBar.high >= maxH) {
                    signal = 'BUY';
                    slPrice = curPrice - (atr * slMult);
                    tpPrice = curPrice + (atr * tpMult);
                } else if (signalBar.close < emaVal && signalBar.low <= minL) {
                    signal = 'SELL';
                    slPrice = curPrice + (atr * slMult);
                    tpPrice = curPrice - (atr * tpMult);
                }
            }
        }
        // 3. Squeeze Momentum Breakout
        else if (stratType === 'sqz_momentum') {
            const len = (bot.params && bot.params.bbLength) || 20;
            const ema = this.calcularEMA(closedCandles, len);
            const slPct = ((bot.params && bot.params.slPct) || 2.0) / 100;
            const tpPct = ((bot.params && bot.params.tpPct) || 4.5) / 100;

            if (signalBar.close > prevBar.high && signalBar.close > ema) {
                signal = 'BUY';
                slPrice = curPrice * (1 - slPct);
                tpPrice = curPrice * (1 + tpPct);
            } else if (signalBar.close < prevBar.low && signalBar.close < ema) {
                signal = 'SELL';
                slPrice = curPrice * (1 + slPct);
                tpPrice = curPrice * (1 - tpPct);
            }
        }
        // 4. Cruce EMA Tendencial
        else if (stratType === 'ema_cross' || stratType === 'cruce_ema') {
            const fastP = (bot.params && bot.params.fastPeriod) || 20;
            const slowP = (bot.params && bot.params.slowPeriod) || 50;
            const prevSlice = closedCandles.slice(0, -1);
            const emaFastPrev = this.calcularEMA(prevSlice, fastP);
            const emaSlowPrev = this.calcularEMA(prevSlice, slowP);
            const emaFastCur = this.calcularEMA(closedCandles, fastP);
            const emaSlowCur = this.calcularEMA(closedCandles, slowP);
            const slMult = (bot.params && bot.params.slAtrMult) || 2.0;
            const tpMult = (bot.params && bot.params.tpAtrMult) || 4.0;

            if (emaFastPrev <= emaSlowPrev && emaFastCur > emaSlowCur) {
                signal = 'BUY';
                slPrice = curPrice - (atr * slMult);
                tpPrice = curPrice + (atr * tpMult);
            } else if (emaFastPrev >= emaSlowPrev && emaFastCur < emaSlowCur) {
                signal = 'SELL';
                slPrice = curPrice + (atr * slMult);
                tpPrice = curPrice - (atr * tpMult);
            }
        }
        // 5. Reversión a la Media RSI
        else if (stratType === 'rsi_reversion' || stratType === 'rsi') {
            const rsiPeriod = (bot.params && bot.params.rsiPeriod) || 14;
            const oversold = (bot.params && bot.params.oversold) || 30;
            const overbought = (bot.params && bot.params.overbought) || 70;
            const rsiPrev = this.calcularRSI(closedCandles.slice(0, -1), rsiPeriod);
            const rsiCur = this.calcularRSI(closedCandles, rsiPeriod);
            const slMult = (bot.params && bot.params.slAtrMult) || 1.5;
            const tpMult = (bot.params && bot.params.tpAtrMult) || 2.5;

            if (rsiPrev <= oversold && rsiCur > oversold) {
                signal = 'BUY';
                slPrice = curPrice - (atr * slMult);
                tpPrice = curPrice + (atr * tpMult);
            } else if (rsiPrev >= overbought && rsiCur < overbought) {
                signal = 'SELL';
                slPrice = curPrice + (atr * slMult);
                tpPrice = curPrice - (atr * tpMult);
            }
        }
        // 6. Fallback genérico para bot personalizado importado (.mq5 / .ex5)
        else {
            const period = (bot.params && (bot.params.donchianPeriod || bot.params.period)) || 20;
            const lookback = candles.slice(-period - 2, -2);
            if (lookback.length >= period) {
                const maxH = Math.max(...lookback.map(c => c.high));
                const minL = Math.min(...lookback.map(c => c.low));
                const slMult = (bot.params && bot.params.slAtrMult) || 1.5;
                const tpMult = (bot.params && bot.params.tpAtrMult) || 3.0;
                if (signalBar.high >= maxH && signalBar.close > prevBar.close) {
                    signal = 'BUY';
                    slPrice = curPrice - (atr * slMult);
                    tpPrice = curPrice + (atr * tpMult);
                } else if (signalBar.low <= minL && signalBar.close < prevBar.close) {
                    signal = 'SELL';
                    slPrice = curPrice + (atr * slMult);
                    tpPrice = curPrice - (atr * tpMult);
                }
            }
        }

        // Actualizar señal en la matriz
        if (this.assetMatrix[sym] && signal) {
            this.assetMatrix[sym].signal = `${signal} (${bot.name.slice(0, 10)})`;
        }

        // Ejecutar orden con el Magic Number y Nombre del Bot
        if (signal) {
            const lots = this.calcularLotajeParaBot(bot, sym, curPrice, slPrice);
            const ticket = this.orderSend(sym, signal, lots, curPrice, slPrice, tpPrice, `[${bot.name}]`, bot.magic, bot.name, maxBars);
            if (ticket) {
                this.registrarOperacion(bot.magic, sym, signalBar.time);
            }
        }
    }

    calcularLotajeParaBot(bot, sym, entryPrice, slPrice, customWeight = null) {
        const spec = this.symbolSpecs[sym] || { contractSize: 1, pointVal: 1, digits: 2 };
        const riskMode = bot.riskMode || this.challengeConfig.riskMode || 'PCT';
        const riskValue = bot.riskValue !== undefined ? bot.riskValue : (this.challengeConfig.riskValue || 1.0);

        if (riskMode === 'LOTS') {
            const fixedLots = Math.max(0.01, parseFloat(riskValue) || 0.10) * (customWeight !== null ? customWeight : 1.0);
            return Math.max(0.01, Math.min(20.0, Math.round(fixedLots * 100) / 100));
        }

        // Modo Porcentaje (%) dividido entre los símbolos o peso del patrón del bot
        const symbolsCount = (Array.isArray(bot.symbols) && bot.symbols.length > 0) ? bot.symbols.length : 1;
        const weight = customWeight !== null ? customWeight : (1 / symbolsCount);
        const riskPct = (parseFloat(riskValue) || 1.0) * weight;
        const botCapital = (bot.allocatedCapital && bot.allocatedCapital > 0)
            ? bot.allocatedCapital
            : (this.account.balance / Math.max(1, Object.keys(this.botsCatalog).length));
        const riskUSD = (riskPct / 100) * botCapital;
        const slDist = Math.abs(entryPrice - slPrice);
        if (slDist <= 0) return 0.10;

        let lots = riskUSD / (slDist * spec.pointVal);
        lots = Math.max(0.01, Math.min(20.0, Math.round(lots * 100) / 100));
        return lots;
    }

    orderSend(symbol, type, lots, price, sl, tp, comment = '', magic = 0, botName = 'Manual', maxBars = 0) {
        if (this.account.status === 'VIOLATED') {
            this.log(`[OrderSend REJECTED] Cuenta en estado VIOLATED. Operación bloqueada.`);
            return null;
        }
        const spec = this.symbolSpecs[symbol] || { contractSize: 1, pointVal: 1, spread: 1.0, digits: 2, leverage: 100 };
        const isBuy = type === 'BUY';
        const spreadOffset = isBuy ? (spec.spread * 0.5) : (-spec.spread * 0.5);
        const execPrice = parseFloat((price + spreadOffset).toFixed(spec.digits));

        // Guardia direccional: SL y TP deben estar del lado correcto de la entrada
        const slBad = sl > 0 && (isBuy ? sl >= execPrice : sl <= execPrice);
        const tpBad = tp > 0 && (isBuy ? tp <= execPrice : tp >= execPrice);
        if (slBad || tpBad || !Number.isFinite(execPrice) || !(lots > 0)) {
            this.log(`[OrderSend REJECTED] Niveles inválidos para ${type} ${symbol} @ ${execPrice} | SL: ${sl} TP: ${tp} | Lotes: ${lots}`);
            return null;
        }

        const lev = spec.leverage || this.challengeConfig.leverage || 100;
        const requiredMargin = (lots * spec.contractSize * execPrice) / lev;
        if (requiredMargin > this.account.freeMargin) {
            this.log(`[OrderSend REJECTED] Margen insuficiente para ${symbol}. Requerido: $${requiredMargin.toFixed(2)}, Libre: $${this.account.freeMargin.toFixed(2)}`);
            return null;
        }

        const commission = lots * (spec.commPerLot || 5.0);

        // Guardia Pre-Trade de Pérdida Diaria: verificar que el riesgo al SL no viole el límite diario
        if (sl > 0 && this.account.dayStartEquity > 0) {
            const tradeRiskUSD = (Math.abs(execPrice - sl) * lots * spec.pointVal) + commission;
            const currentDailyLossUSD = Math.max(0, this.account.dayStartEquity - this.account.equity);
            const maxAllowedDailyLossUSD = (this.challengeConfig.dailyLossLimitPct / 100) * this.account.dayStartEquity;
            if (currentDailyLossUSD + tradeRiskUSD >= maxAllowedDailyLossUSD) {
                this.log(`[OrderSend REJECTED] Guardia Pre-Trade: Riesgo a SL ($${tradeRiskUSD.toFixed(2)}) excedería el límite diario restante ($${Math.max(0, maxAllowedDailyLossUSD - currentDailyLossUSD).toFixed(2)}).`);
                return null;
            }
        }

        const ticket = this.nextTicket++;

        const position = {
            ticket,
            time: Math.floor(Date.now() / 1000),
            symbol,
            type,
            lots,
            openPrice: execPrice,
            currentPrice: execPrice,
            sl: parseFloat((sl || 0).toFixed(spec.digits)),
            tp: parseFloat((tp || 0).toFixed(spec.digits)),
            profit: -commission,
            commission,
            usedLeverage: lev,
            maxBars: maxBars || 0,
            comment,
            magic: magic !== undefined && magic !== null ? magic : 0,
            botName: botName || 'Manual'
        };

        this.openPositions.push(position);
        this.account.margin += requiredMargin;
        this.account.freeMargin = this.account.equity - this.account.margin;

        this.log(`[OrderSend SUCCESS] Ticket #${ticket} ${type} ${lots.toFixed(2)} lots ${symbol} @ ${execPrice} [Bot: ${position.botName} #${position.magic}] | SL: ${position.sl} TP: ${position.tp}`);
        this.guardarEstadoPersistente();
        return ticket;
    }

    cerrarPosicion(ticket, closePrice, exitReason = 'Manual') {
        const idx = this.openPositions.findIndex(p => p.ticket === ticket);
        if (idx === -1) return false;

        const pos = this.openPositions[idx];
        const spec = this.symbolSpecs[pos.symbol] || { contractSize: 1, pointVal: 1, digits: 2, leverage: 100 };
        const isBuy = pos.type === 'BUY';
        const finalPrice = closePrice !== undefined && closePrice !== null ? closePrice : pos.currentPrice;
        const priceDiff = isBuy ? (finalPrice - pos.openPrice) : (pos.openPrice - finalPrice);
        const netProfit = (priceDiff * pos.lots * spec.pointVal) - pos.commission;

        const closedRecord = {
            ticket: pos.ticket,
            openTime: pos.time,
            closeTime: Math.floor(Date.now() / 1000),
            symbol: pos.symbol,
            type: pos.type,
            lots: pos.lots,
            openPrice: pos.openPrice,
            closePrice: finalPrice,
            commission: pos.commission,
            profit: netProfit,
            reason: exitReason,
            magic: pos.magic !== undefined ? pos.magic : 0,
            botName: pos.botName || 'Manual'
        };

        this.closedPositions.unshift(closedRecord);
        this.openPositions.splice(idx, 1);

        // Cooldown institucional post-cierre (90s tras SL para evitar revenge-trading, 30s tras TP/cierre)
        if (pos.magic && pos.symbol) {
            if (!this.tradeCooldowns) this.tradeCooldowns = {};
            const isSL = String(exitReason).toLowerCase().includes('stop loss') || String(exitReason).includes('SL');
            this.tradeCooldowns[`${pos.magic}_${pos.symbol}`] = Date.now() + (isSL ? 90000 : 30000);
        }

        const lev = pos.usedLeverage || spec.leverage || this.challengeConfig.leverage || 100;
        const freedMargin = (pos.lots * spec.contractSize * pos.openPrice) / lev;
        this.account.balance += netProfit;
        this.account.margin = Math.max(0, this.account.margin - freedMargin);
        this.account.equity = this.account.balance + this.openPositions.reduce((acc, p) => acc + p.profit, 0);
        this.account.freeMargin = this.account.equity - this.account.margin;

        this.equityHistory.push({
            time: Math.floor(Date.now() / 1000),
            balance: this.account.balance,
            equity: this.account.equity
        });
        if (this.equityHistory.length > 1000) this.equityHistory.shift();

        this.log(`[OrderClose] Ticket #${ticket} (${pos.symbol} - ${pos.botName}) cerrado a ${Number(finalPrice).toFixed(spec.digits)} | PnL: ${netProfit >= 0 ? '+' : ''}$${netProfit.toFixed(2)} [${exitReason}]`);
        this.guardarEstadoPersistente();
        return true;
    }

    cerrarTodasLasPosiciones(motivo = 'Pánico') {
        const copy = [...this.openPositions];
        copy.forEach(pos => {
            this.cerrarPosicion(pos.ticket, pos.currentPrice, motivo);
        });
        this.log(`[PanicClose] Todas las posiciones del portafolio cerradas. Motivo: ${motivo}`);
        this.guardarEstadoPersistente();
    }

    evaluarReglasPropFirm() {
        // VIOLATED es un estado terminal: solo resetChallenge() lo revierte.
        if (this.account.status === 'VIOLATED') return;

        const initial = this.account.initialBalance;
        const dayStart = this.account.dayStartEquity;
        const currentEquity = this.account.equity;

        const dailyLossUSD = Math.max(0, dayStart - currentEquity);
        const dailyLossPct = dayStart > 0 ? (dailyLossUSD / dayStart) * 100 : 0;
        const totalLossUSD = Math.max(0, initial - currentEquity);
        const totalLossPct = initial > 0 ? (totalLossUSD / initial) * 100 : 0;
        const profitUSD = Math.max(0, currentEquity - initial);
        const profitPct = initial > 0 ? (profitUSD / initial) * 100 : 0;

        if (dailyLossPct >= this.challengeConfig.dailyLossLimitPct) {
            this.account.status = 'VIOLATED';
            this.isRunning = false;
            this.cerrarTodasLasPosiciones(`Prop Firm Rule: Pérdida Diaria Superada (${this.challengeConfig.dailyLossLimitPct}%)`);
            this.log(`🚨 [ACCOUNT VIOLATED] Has alcanzado el límite de pérdida diaria (${dailyLossPct.toFixed(2)}% >= ${this.challengeConfig.dailyLossLimitPct}%).`);
        } else if (totalLossPct >= this.challengeConfig.maxTotalLossPct) {
            this.account.status = 'VIOLATED';
            this.isRunning = false;
            this.cerrarTodasLasPosiciones(`Prop Firm Rule: Max Drawdown Total Superado (${this.challengeConfig.maxTotalLossPct}%)`);
            this.log(`🚨 [ACCOUNT VIOLATED] Has alcanzado el Drawdown Máximo Total (${totalLossPct.toFixed(2)}% >= ${this.challengeConfig.maxTotalLossPct}%).`);
        } else if (this.account.status === 'PASSED') {
            // Objetivo ya alcanzado: se mantiene PASSED
        } else if (profitPct >= this.challengeConfig.profitTargetPct) {
            this.account.status = 'PASSED';
            this.log(`🏆 [CHALLENGE PASSED!] ¡Felicidades! Objetivo alcanzado: +${profitPct.toFixed(2)}% en cuenta.`);
        } else if (dailyLossPct >= 3.8 || totalLossPct >= 8.0) {
            this.account.status = 'WARNING';
        } else {
            this.account.status = 'ACTIVE';
        }
    }

    resetChallenge(tier = 100000) {
        this.openPositions = [];
        this.closedPositions = [];
        this.lastTradeBarTimes = {};
        this.tradeCooldowns = {};
        this.account.initialBalance = tier;
        this.account.balance = tier;
        this.account.equity = tier;
        this.account.margin = 0;
        this.account.freeMargin = tier;
        this.account.marginLevel = 0;
        this.account.dayStartEquity = tier;
        this.account.peakEquity = tier;
        this.account.floatingPnL = 0;
        this.account.status = 'ACTIVE';
        this.isRunning = false;

        this.equityHistory = [{
            time: Math.floor(Date.now() / 1000),
            balance: tier,
            equity: tier
        }];

        this.log(`[ChallengeReset] Cuenta reiniciada con capital de $${tier.toLocaleString()} USD.`);
        this.guardarEstadoPersistente();
    }

    getState() {
        return {
            isRunning: this.isRunning,
            activeBotId: this.activeBotId,
            bot: this.botsCatalog[this.activeBotId] || null,
            botsCatalog: this.botsCatalog,
            fleetStats: this.getFleetStats(),
            symbols: this.symbols,
            assetMatrix: this.assetMatrix,
            account: this.account,
            openPositions: this.openPositions,
            closedPositions: this.closedPositions.slice(0, 50),
            equityHistory: this.equityHistory.slice(-500),
            journalLogs: this.journalLogs.slice(0, 100),
            challengeConfig: this.challengeConfig
        };
    }

    // =========================================================================
    // MATEMÁTICAS AUXILIARES (WILDER RMA ATR, SMA-SEEDED EMA, KAUFMAN ER, RSI)
    // =========================================================================
    calcularATR(candles, period = 14) {
        if (!candles || candles.length < period + 1) return 10.0;
        let atr = 0;
        for (let i = 1; i <= period; i++) {
            const c = candles[i];
            const prev = candles[i - 1];
            atr += Math.max(c.high - c.low, Math.abs(c.high - prev.close), Math.abs(c.low - prev.close));
        }
        atr /= period;
        for (let i = period + 1; i < candles.length; i++) {
            const c = candles[i];
            const prev = candles[i - 1];
            const tr = Math.max(c.high - c.low, Math.abs(c.high - prev.close), Math.abs(c.low - prev.close));
            atr = ((atr * (period - 1)) + tr) / period;
        }
        return atr;
    }

    calcularEMA(candles, period = 200) {
        if (!candles || candles.length === 0) return 1;
        const p = Math.min(period, candles.length);
        if (p <= 1) return candles[candles.length - 1].close;
        let sum = 0;
        for (let i = 0; i < p; i++) {
            sum += candles[i].close;
        }
        let ema = sum / p;
        const k = 2 / (p + 1);
        for (let i = p; i < candles.length; i++) {
            ema = (candles[i].close * k) + (ema * (1 - k));
        }
        return ema;
    }

    calcularRSI(candles, period = 14) {
        if (!candles || candles.length < period + 1) return 50.0;
        let avgGain = 0;
        let avgLoss = 0;
        for (let i = 1; i <= period; i++) {
            const diff = candles[i].close - candles[i - 1].close;
            if (diff >= 0) avgGain += diff;
            else avgLoss += Math.abs(diff);
        }
        avgGain /= period;
        avgLoss /= period;
        for (let i = period + 1; i < candles.length; i++) {
            const diff = candles[i].close - candles[i - 1].close;
            const gain = diff > 0 ? diff : 0;
            const loss = diff < 0 ? Math.abs(diff) : 0;
            avgGain = ((avgGain * (period - 1)) + gain) / period;
            avgLoss = ((avgLoss * (period - 1)) + loss) / period;
        }
        if (avgLoss <= 1e-12) return 100.0;
        const rs = avgGain / avgLoss;
        return 100.0 - (100.0 / (1.0 + rs));
    }

    calcularKaufmanER(candles, erPeriod = 20) {
        if (!candles || candles.length < erPeriod + 1) return 0;
        const closes = candles.slice(-erPeriod - 1).map(c => c.close);
        const netChange = Math.abs(closes[closes.length - 1] - closes[0]);
        let sumChanges = 0;
        for (let i = 0; i < erPeriod; i++) {
            sumChanges += Math.abs(closes[i + 1] - closes[i]);
        }
        return sumChanges > 0 ? (netChange / sumChanges) : 0;
    }

    generarVelasFallback(sym = 'BTC-USD', count = 100) {
        let basePrice = 100;
        const s = (sym || '').toUpperCase();
        if (s.includes('BTC')) basePrice = 85000;
        else if (s.includes('ETH')) basePrice = 3500;
        else if (s.includes('SOL')) basePrice = 185;
        else if (s.includes('XAU') || s.includes('GOLD')) basePrice = 4050;
        else if (s.includes('EUR')) basePrice = 1.113;
        else if (s.includes('NASDAQ')) basePrice = 29700;

        const now = Math.floor(Date.now() / 1000) - count * 3600;
        const candles = [];
        let price = basePrice;
        for (let i = 0; i < count; i++) {
            const delta = (Math.random() - 0.50) * (basePrice * 0.005);
            const open = price;
            const close = open + delta;
            const high = Math.max(open, close) + Math.random() * (basePrice * 0.002);
            const low = Math.min(open, close) - Math.random() * (basePrice * 0.002);
            candles.push({
                time: now + (i * 3600),
                open, high, low, close, volume: 100
            });
            price = close;
        }
        candles._isSyntheticFallback = true;
        return candles;
    }
}

function specDigits(sym) {
    return String(sym).toUpperCase().includes('EUR') ? 5 : 2;
}
