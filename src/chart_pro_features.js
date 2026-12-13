/**
 * QuantVisor - Chart Pro Features Module ("Pack Completo sin ruido visual")
 * Implementa Paleta de Comandos (Ctrl+K), Atajos Silenciosos, Alertas Arrastrables,
 * Capas Opcionales (Sesiones + PDH/PDL), Exportación PNG limpia, Countdown de Vela,
 * Micro-Telemetría en Leyenda y Posición Rápida Interactiva (Long/Short con TP/SL).
 */
(function initChartProModule(root) {
    'use strict';

    const STORAGE_ALERTS_KEY = 'quantvisor_price_alerts_v1';
    const STORAGE_SESSIONS_KEY = 'quantvisor_layer_sessions';
    const STORAGE_PDHPDL_KEY = 'quantvisor_layer_pdhpdl';
    const STORAGE_POSITIONS_KEY = 'quantvisor_quick_positions_v1';

    const TF_SHORTCUT_MAP = {
        '1': '15m',
        '2': '30m',
        '3': '1h',
        '4': '2h',
        '5': '4h',
        '6': '1d',
        '7': '1w'
    };

    const TIMEFRAMES_CATALOG = [
        { tf: '15m', label: '15 Minutos', kbd: '1' },
        { tf: '30m', label: '30 Minutos', kbd: '2' },
        { tf: '1h', label: '1 Hora', kbd: '3' },
        { tf: '2h', label: '2 Horas', kbd: '4' },
        { tf: '4h', label: '4 Horas', kbd: '5' },
        { tf: '1d', label: '1 Día', kbd: '6' },
        { tf: '1w', label: '1 Semana', kbd: '7' }
    ];

    const state = {
        initialized: false,
        alertsBySymbol: {},
        positionsBySymbol: {},
        layers: {
            sessions: false,
            pdhPdl: false
        },
        liveSource: 'YAHOO',
        lastPriceBySymbol: {},
        lastCursorY: null,
        lastCursorPrice: null,
        countdownTimerId: null,
        toastTimerId: null,
        paletteOpen: false,
        paletteActiveIdx: 0,
        paletteItems: [],
        dragging: null,
        pillRefs: new Map(),
        audioCtx: null
    };

    /**
     * Convierte una cadena de temporalidad ('15m', '1h', '1d', etc.) en segundos.
     */
    function intervalToSeconds(tf) {
        switch (String(tf || '1h').toLowerCase()) {
            case '1m': return 60;
            case '5m': return 300;
            case '15m': return 900;
            case '30m': return 1800;
            case '1h': return 3600;
            case '2h': return 7200;
            case '4h': return 14400;
            case '1d': return 86400;
            case '1w': return 604800;
            case '1mo': return 2592000;
            default: return 3600;
        }
    }

    function normalizeTimestampSec(ts) {
        if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) return null;
        return ts > 10000000000 ? Math.floor(ts / 1000) : Math.floor(ts);
    }

    function pad2(n) {
        return n < 10 ? `0${n}` : `${n}`;
    }

    /**
     * Formatea el tiempo restante hasta el cierre de la vela actual.
     */
    function formatCountdown(lastCandleTimeSec, tfStr, nowMs) {
        const startSec = normalizeTimestampSec(lastCandleTimeSec);
        if (startSec === null || typeof nowMs !== 'number' || !Number.isFinite(nowMs)) {
            return '--:--';
        }
        const periodSec = intervalToSeconds(tfStr);
        const candleEndMs = (startSec + periodSec) * 1000;
        const remSec = Math.max(0, Math.floor((candleEndMs - nowMs) / 1000));
        if (remSec === 0) return '00:00';

        const days = Math.floor(remSec / 86400);
        const hours = Math.floor((remSec % 86400) / 3600);
        const mins = Math.floor((remSec % 3600) / 60);
        const secs = remSec % 60;

        if (days > 0) {
            return `${days}d ${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;
        }
        if (hours > 0) {
            return `${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;
        }
        return `${pad2(mins)}:${pad2(secs)}`;
    }

    /**
     * Calcula Máximo (PDH) y Mínimo (PDL) del día UTC inmediatamente anterior.
     */
    function computePreviousDayHighLow(candles) {
        if (!Array.isArray(candles) || candles.length === 0) return null;
        const dayMap = new Map();
        const orderedDays = [];

        for (let i = 0; i < candles.length; i++) {
            const c = candles[i];
            const sec = normalizeTimestampSec(c && c.time);
            if (sec === null) continue;
            const dayKey = new Date(sec * 1000).toISOString().slice(0, 10);
            const hi = Number(c.high !== undefined ? c.high : c.close);
            const lo = Number(c.low !== undefined ? c.low : c.close);
            if (!Number.isFinite(hi) || !Number.isFinite(lo)) continue;

            if (!dayMap.has(dayKey)) {
                dayMap.set(dayKey, { day: dayKey, pdh: hi, pdl: lo });
                orderedDays.push(dayKey);
            } else {
                const entry = dayMap.get(dayKey);
                if (hi > entry.pdh) entry.pdh = hi;
                if (lo < entry.pdl) entry.pdl = lo;
            }
        }

        if (orderedDays.length < 2) return null;
        orderedDays.sort();
        const prevDayKey = orderedDays[orderedDays.length - 2];
        return dayMap.get(prevDayKey) || null;
    }

    /**
     * Agrupa velas intradía en segmentos de sesiones (ASIA, LONDRES, NY en UTC).
     */
    function computeSessionSegments(candles, tfStr) {
        if (!Array.isArray(candles) || candles.length === 0) return [];
        if (intervalToSeconds(tfStr) >= 86400) return [];

        const slice = candles.length > 600 ? candles.slice(candles.length - 600) : candles;
        const sessionDefs = [
            {
                id: 'ASIA',
                label: 'ASIA',
                startHour: 0,
                endHour: 8,
                fillColor: 'rgba(0, 188, 212, 0.06)',
                borderColor: 'rgba(0, 188, 212, 0.35)',
                labelColor: 'rgba(0, 212, 236, 0.85)'
            },
            {
                id: 'LONDRES',
                label: 'LONDRES',
                startHour: 8,
                endHour: 16,
                fillColor: 'rgba(41, 98, 255, 0.065)',
                borderColor: 'rgba(41, 98, 255, 0.38)',
                labelColor: 'rgba(116, 160, 255, 0.9)'
            },
            {
                id: 'NY',
                label: 'NY',
                startHour: 13,
                endHour: 21,
                fillColor: 'rgba(240, 185, 11, 0.055)',
                borderColor: 'rgba(240, 185, 11, 0.35)',
                labelColor: 'rgba(240, 185, 11, 0.88)'
            }
        ];

        const grouped = new Map();
        const segments = [];

        for (let i = 0; i < slice.length; i++) {
            const c = slice[i];
            const sec = normalizeTimestampSec(c && c.time);
            if (sec === null) continue;
            const dt = new Date(sec * 1000);
            const dayKey = dt.toISOString().slice(0, 10);
            const hour = dt.getUTCHours();

            for (let sIdx = 0; sIdx < sessionDefs.length; sIdx++) {
                const def = sessionDefs[sIdx];
                if (hour >= def.startHour && hour < def.endHour) {
                    const key = `${dayKey}_${def.id}`;
                    const hi = Number(c.high !== undefined ? c.high : c.close);
                    const lo = Number(c.low !== undefined ? c.low : c.close);
                    if (!grouped.has(key)) {
                        const seg = {
                            session: def.id,
                            label: def.label,
                            day: dayKey,
                            startTime: c.time,
                            endTime: c.time,
                            high: hi,
                            low: lo,
                            fillColor: def.fillColor,
                            borderColor: def.borderColor,
                            labelColor: def.labelColor
                        };
                        grouped.set(key, seg);
                        segments.push(seg);
                    } else {
                        const seg = grouped.get(key);
                        seg.endTime = c.time;
                        if (Number.isFinite(hi) && hi > seg.high) seg.high = hi;
                        if (Number.isFinite(lo) && lo < seg.low) seg.low = lo;
                    }
                }
            }
        }
        return segments;
    }

    function computeFallbackATR(candles, period) {
        if (!Array.isArray(candles) || candles.length < period + 1) return null;
        let trSum = 0;
        let count = 0;
        const startIdx = Math.max(1, candles.length - period);
        for (let i = startIdx; i < candles.length; i++) {
            const cur = candles[i];
            const prev = candles[i - 1];
            const hi = Number(cur.high);
            const lo = Number(cur.low);
            const prevClose = Number(prev.close);
            if (!Number.isFinite(hi) || !Number.isFinite(lo) || !Number.isFinite(prevClose)) continue;
            const tr = Math.max(hi - lo, Math.abs(hi - prevClose), Math.abs(lo - prevClose));
            trSum += tr;
            count++;
        }
        return count > 0 ? trSum / count : null;
    }

    function describeLiveSource(liveSource) {
        if (liveSource === 'BINANCE') {
            return {
                code: 'BINANCE',
                label: 'Binance WS (15ms)',
                cssClass: 'src-binance',
                badgeBg: 'rgba(8, 153, 129, 0.18)',
                badgeColor: '#089981'
            };
        }
        if (liveSource === 'MT5') {
            return {
                code: 'MT5',
                label: 'MetaTrader 5 (<1ms)',
                cssClass: 'src-mt5',
                badgeBg: 'rgba(56, 136, 255, 0.18)',
                badgeColor: '#5b9eff'
            };
        }
        return {
            code: 'YAHOO',
            label: 'Yahoo Finance (15m)',
            cssClass: 'src-yahoo',
            badgeBg: 'rgba(240, 185, 11, 0.16)',
            badgeColor: '#f0b90b'
        };
    }

    /**
     * Calcula métricas en vivo (ATR(14), rango del día, distancias y PDH/PDL) para el tooltip de telemetría.
     */
    function computeTelemetryStats(candles, liveSource, tfStr) {
        const source = describeLiveSource(liveSource);
        if (!Array.isArray(candles) || candles.length === 0) {
            return {
                source,
                lastClose: null,
                atr14: null,
                atrPct: 0,
                sessionHigh: null,
                sessionLow: null,
                sessionRangePct: 0,
                distToHighPct: 0,
                distToLowPct: 0,
                pdhPdl: null,
                interval: tfStr || '1h'
            };
        }

        const lastCandle = candles[candles.length - 1];
        const lastClose = Number(lastCandle.close);
        const lastSec = normalizeTimestampSec(lastCandle.time);
        const lastDayKey = lastSec !== null ? new Date(lastSec * 1000).toISOString().slice(0, 10) : null;

        let atr14 = null;
        if (root.IndicatorsEngine && typeof root.IndicatorsEngine.calcularATR === 'function') {
            try {
                const atrArr = root.IndicatorsEngine.calcularATR(candles, 14);
                if (Array.isArray(atrArr) && atrArr.length > 0) {
                    const lastAtr = atrArr[atrArr.length - 1];
                    if (lastAtr && Number.isFinite(lastAtr.value)) atr14 = lastAtr.value;
                }
            } catch (e) {}
        }
        if (atr14 === null) {
            atr14 = computeFallbackATR(candles, 14);
        }

        const dayCandles = [];
        if (lastDayKey) {
            for (let i = candles.length - 1; i >= 0; i--) {
                const sec = normalizeTimestampSec(candles[i] && candles[i].time);
                if (sec === null) continue;
                const key = new Date(sec * 1000).toISOString().slice(0, 10);
                if (key === lastDayKey) dayCandles.push(candles[i]);
                else if (dayCandles.length > 0) break;
            }
        }
        const rangeWindow = dayCandles.length >= 2 ? dayCandles : candles.slice(Math.max(0, candles.length - 24));
        let sessionHigh = -Infinity;
        let sessionLow = Infinity;
        for (let i = 0; i < rangeWindow.length; i++) {
            const hi = Number(rangeWindow[i].high !== undefined ? rangeWindow[i].high : rangeWindow[i].close);
            const lo = Number(rangeWindow[i].low !== undefined ? rangeWindow[i].low : rangeWindow[i].close);
            if (Number.isFinite(hi) && hi > sessionHigh) sessionHigh = hi;
            if (Number.isFinite(lo) && lo < sessionLow) sessionLow = lo;
        }
        if (!Number.isFinite(sessionHigh)) sessionHigh = lastClose;
        if (!Number.isFinite(sessionLow)) sessionLow = lastClose;

        const atrPct = (lastClose > 0 && atr14 !== null) ? (atr14 / lastClose) * 100 : 0;
        const sessionRangePct = sessionLow > 0 ? ((sessionHigh - sessionLow) / sessionLow) * 100 : 0;
        const distToHighPct = lastClose > 0 ? ((sessionHigh - lastClose) / lastClose) * 100 : 0;
        const distToLowPct = lastClose > 0 ? ((lastClose - sessionLow) / lastClose) * 100 : 0;
        const pdhPdl = computePreviousDayHighLow(candles);

        return {
            source,
            lastClose,
            atr14,
            atrPct,
            sessionHigh,
            sessionLow,
            sessionRangePct,
            distToHighPct,
            distToLowPct,
            pdhPdl,
            interval: tfStr || '1h'
        };
    }

    /**
     * Evalúa si una actualización de precio cruza alguna alerta activa del símbolo.
     */
    function checkAlertCrossings(alerts, prevPrice, newPrice, symbol) {
        if (!Array.isArray(alerts) || alerts.length === 0) {
            return { triggeredAlerts: [], remainingAlerts: [] };
        }
        if (!Number.isFinite(newPrice) || !Number.isFinite(prevPrice)) {
            return { triggeredAlerts: [], remainingAlerts: alerts.slice() };
        }

        const triggeredAlerts = [];
        const remainingAlerts = [];

        for (let i = 0; i < alerts.length; i++) {
            const alert = alerts[i];
            if (!alert || (symbol && alert.symbol && alert.symbol !== symbol)) {
                remainingAlerts.push(alert);
                continue;
            }
            const target = Number(alert.price);
            const crossedUp = prevPrice < target && newPrice >= target;
            const crossedDown = prevPrice > target && newPrice <= target;
            const exactTouch = prevPrice !== newPrice && Math.abs(newPrice - target) <= 1e-12;
            if (crossedUp || crossedDown || exactTouch) {
                triggeredAlerts.push(Object.assign({}, alert, {
                    triggered: true,
                    direction: crossedUp ? 'UP' : 'DOWN',
                    triggeredPrice: newPrice
                }));
            } else {
                remainingAlerts.push(alert);
            }
        }
        return { triggeredAlerts, remainingAlerts };
    }

    /**
     * Calcula métricas R:R, PnL flotante y detección de impacto en TP/SL para una posición rápida.
     */
    function computePositionMetrics(position, currentPrice) {
        if (!position || !Number.isFinite(position.entryPrice)) {
            return { pnlUsd: 0, pnlPct: 0, rrRatio: 0, hitTarget: null };
        }
        const side = position.side === 'SHORT' ? 'SHORT' : 'LONG';
        const entry = Number(position.entryPrice);
        const tp = Number(position.tpPrice);
        const sl = Number(position.slPrice);
        const qty = Number(position.qty) > 0 ? Number(position.qty) : 1;
        const price = Number.isFinite(currentPrice) ? currentPrice : entry;

        const diff = side === 'LONG' ? (price - entry) : (entry - price);
        const pnlUsd = diff * qty;
        const pnlPct = entry > 0 ? (diff / entry) * 100 : 0;

        const rewardAbs = side === 'LONG' ? Math.max(0, tp - entry) : Math.max(0, entry - tp);
        const riskAbs = side === 'LONG' ? Math.max(0, entry - sl) : Math.max(0, sl - entry);
        const rrRatio = riskAbs > 0 ? (rewardAbs / riskAbs) : 0;

        let hitTarget = null;
        if (Number.isFinite(tp) && ((side === 'LONG' && price >= tp) || (side === 'SHORT' && price <= tp))) {
            hitTarget = 'TP';
        } else if (Number.isFinite(sl) && ((side === 'LONG' && price <= sl) || (side === 'SHORT' && price >= sl))) {
            hitTarget = 'SL';
        }

        return { pnlUsd, pnlPct, rrRatio, hitTarget };
    }

    function formatProPrice(price) {
        if (typeof root.formatPrice === 'function') {
            return root.formatPrice(price);
        }
        if (price === undefined || price === null || Number.isNaN(price)) return '0.00';
        const absP = Math.abs(price);
        if (absP === 0) return '0.00';
        if (absP < 0.0001) return Number(price).toFixed(8);
        if (absP < 1) return Number(price).toFixed(5);
        if (absP < 50) return Number(price).toFixed(4);
        return Number(price).toFixed(2);
    }

    function readStorageJson(key, fallback) {
        try {
            if (typeof localStorage === 'undefined') return fallback;
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            return JSON.parse(raw);
        } catch (e) {
            return fallback;
        }
    }

    function writeStorageJson(key, value) {
        try {
            if (typeof localStorage === 'undefined') return;
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {}
    }

    function readStorageBool(key, defaultVal) {
        try {
            if (typeof localStorage === 'undefined') return defaultVal;
            const raw = localStorage.getItem(key);
            if (raw === null) return defaultVal;
            return raw === '1' || raw === 'true';
        } catch (e) {
            return defaultVal;
        }
    }

    function loadPersistedState() {
        const savedAlerts = readStorageJson(STORAGE_ALERTS_KEY, {});
        state.alertsBySymbol = (savedAlerts && typeof savedAlerts === 'object' && !Array.isArray(savedAlerts)) ? savedAlerts : {};
        const savedPos = readStorageJson(STORAGE_POSITIONS_KEY, {});
        state.positionsBySymbol = (savedPos && typeof savedPos === 'object' && !Array.isArray(savedPos)) ? savedPos : {};
        state.layers.sessions = readStorageBool(STORAGE_SESSIONS_KEY, false);
        state.layers.pdhPdl = readStorageBool(STORAGE_PDHPDL_KEY, false);
    }

    function getAppState() {
        if (root.QuantVisorAPI && typeof root.QuantVisorAPI.getState === 'function') {
            return root.QuantVisorAPI.getState();
        }
        return {
            currentSymbol: 'BTC-USD',
            currentInterval: '1h',
            liveSource: state.liveSource,
            candles: root.historialVelas || [],
            indicators: [],
            chart: null,
            oscillatorChart: null,
            activePriceSeries: null,
            drawingEngine: null,
            mainContainer: typeof document !== 'undefined' ? document.getElementById('main-chart-container') : null,
            oscContainer: typeof document !== 'undefined' ? document.getElementById('oscillator-chart-container') : null
        };
    }

    function getCurrentPrice(appState) {
        const candles = appState && appState.candles;
        if (Array.isArray(candles) && candles.length > 0) {
            return Number(candles[candles.length - 1].close);
        }
        return null;
    }

    function showToast(message, accentColor) {
        if (typeof document === 'undefined') return;
        const toast = document.getElementById('chart-pro-toast');
        if (!toast) return;
        toast.textContent = message;
        toast.style.borderColor = accentColor || 'rgba(41, 98, 255, 0.55)';
        toast.style.display = 'block';
        if (state.toastTimerId) clearTimeout(state.toastTimerId);
        state.toastTimerId = setTimeout(() => {
            toast.style.display = 'none';
        }, 3400);
    }

    function playAlertChime() {
        try {
            const AudioCtx = root.AudioContext || root.webkitAudioContext;
            if (!AudioCtx) return;
            if (!state.audioCtx) state.audioCtx = new AudioCtx();
            if (state.audioCtx.state === 'suspended') {
                state.audioCtx.resume().catch(() => {});
            }
            const now = state.audioCtx.currentTime;
            const osc = state.audioCtx.createOscillator();
            const gain = state.audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.connect(gain);
            gain.connect(state.audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.3);
        } catch (e) {}
    }

    function requestDrawingRedraw() {
        const appState = getAppState();
        if (appState.drawingEngine && typeof appState.drawingEngine.redraw === 'function') {
            appState.drawingEngine.redraw();
        } else {
            syncOverlayPills();
        }
    }

    function getPlotRightX(engine, ctx) {
        const targetChart = (engine && engine.chart) || getAppState().chart;
        if (targetChart && typeof targetChart.timeScale === 'function') {
            const ts = targetChart.timeScale();
            if (ts && typeof ts.width === 'function') {
                const w = ts.width();
                if (w && w > 40) return w;
            }
        }
        const canvasW = (ctx && ctx.canvas) ? ctx.canvas.width : 800;
        return Math.max(80, canvasW - 68);
    }

    function getPillRightOffsetPx(engine) {
        const appState = getAppState();
        const container = appState.mainContainer;
        const containerW = container ? container.clientWidth : 800;
        const plotW = getPlotRightX(engine, null);
        const axisWidth = containerW > plotW ? (containerW - plotW) : 68;
        return Math.max(52, Math.round(axisWidth) + 6);
    }

    function resolvePriceAtPixel(pixelY) {
        const appState = getAppState();
        if (appState.activePriceSeries && typeof appState.activePriceSeries.coordinateToPrice === 'function') {
            const y = (typeof pixelY === 'number' && Number.isFinite(pixelY))
                ? pixelY
                : state.lastCursorY;
            if (typeof y === 'number' && Number.isFinite(y)) {
                const p = appState.activePriceSeries.coordinateToPrice(y);
                if (p !== null && Number.isFinite(p) && p > 0) return p;
            }
        }
        if (Number.isFinite(state.lastCursorPrice) && state.lastCursorPrice > 0) {
            return state.lastCursorPrice;
        }
        return getCurrentPrice(appState);
    }

    function addAlert(price, explicitSymbol) {
        const appState = getAppState();
        const symbol = explicitSymbol || appState.currentSymbol || 'BTC-USD';
        const numPrice = Number(price);
        if (!Number.isFinite(numPrice) || numPrice <= 0) {
            showToast('No se pudo determinar el precio para la alerta.', '#f23645');
            return null;
        }
        if (!Array.isArray(state.alertsBySymbol[symbol])) {
            state.alertsBySymbol[symbol] = [];
        }
        const item = {
            id: `al_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            symbol,
            price: numPrice,
            createdAt: Date.now()
        };
        state.alertsBySymbol[symbol].push(item);
        writeStorageJson(STORAGE_ALERTS_KEY, state.alertsBySymbol);
        showToast(`🔔 Alerta creada en ${symbol}: ${formatProPrice(numPrice)}`, '#f0b90b');
        requestDrawingRedraw();
        return item;
    }

    function removeAlert(id, explicitSymbol) {
        const symbol = explicitSymbol || getAppState().currentSymbol || 'BTC-USD';
        const list = state.alertsBySymbol[symbol];
        if (!Array.isArray(list)) return;
        state.alertsBySymbol[symbol] = list.filter(a => a.id !== id);
        writeStorageJson(STORAGE_ALERTS_KEY, state.alertsBySymbol);
        requestDrawingRedraw();
    }

    function addAlertAtPixel(pixelY) {
        const price = resolvePriceAtPixel(pixelY);
        return addAlert(price);
    }

    function addAlertAtCursor() {
        return addAlertAtPixel(state.lastCursorY);
    }

    function addHorizontalLineAtPixel(pixelY) {
        const appState = getAppState();
        const engine = appState.drawingEngine;
        if (!engine) return null;
        const price = resolvePriceAtPixel(pixelY);
        if (!Number.isFinite(price) || price <= 0) return null;
        const candles = appState.candles || [];
        const time = candles.length > 0 ? candles[candles.length - 1].time : Math.floor(Date.now() / 1000);
        const raw = {
            id: `hl_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            type: 'horzline',
            p1: { time, price },
            color: '#ff9800'
        };
        const drawing = typeof engine.ensureId === 'function' ? engine.ensureId(raw) : raw;
        engine.drawings.push(drawing);
        if (typeof engine.notifyChange === 'function') engine.notifyChange();
        if (typeof engine.redraw === 'function') engine.redraw();
        showToast(`➖ Línea horizontal añadida en ${formatProPrice(price)}`, '#ff9800');
        return drawing;
    }

    function addHorizontalLineAtCursor() {
        return addHorizontalLineAtPixel(state.lastCursorY);
    }

    function toggleSessionsLayer(forceState) {
        state.layers.sessions = (typeof forceState === 'boolean') ? forceState : !state.layers.sessions;
        writeStorageJson(STORAGE_SESSIONS_KEY, state.layers.sessions ? 1 : 0);
        requestDrawingRedraw();
        showToast(
            state.layers.sessions
                ? '🕒 Sesiones de mercado (ASIA / LONDRES / NY) activadas'
                : '🕒 Sesiones de mercado ocultas',
            state.layers.sessions ? '#3888ff' : '#787b86'
        );
        return state.layers.sessions;
    }

    function togglePdhPdlLayer(forceState) {
        state.layers.pdhPdl = (typeof forceState === 'boolean') ? forceState : !state.layers.pdhPdl;
        writeStorageJson(STORAGE_PDHPDL_KEY, state.layers.pdhPdl ? 1 : 0);
        requestDrawingRedraw();
        showToast(
            state.layers.pdhPdl
                ? '📊 Niveles PDH / PDL del día anterior activados'
                : '📊 Niveles PDH / PDL ocultos',
            state.layers.pdhPdl ? '#089981' : '#787b86'
        );
        return state.layers.pdhPdl;
    }

    /**
     * Abre o reemplaza una posición interactiva rápida (LONG / SHORT) con líneas TP / Entrada / SL arrastrables.
     */
    function openQuickPosition(side) {
        const appState = getAppState();
        const symbol = appState.currentSymbol || 'BTC-USD';
        const price = getCurrentPrice(appState);
        if (!Number.isFinite(price) || price <= 0) {
            showToast('Esperando datos de precio para abrir posición rápida.', '#f23645');
            return null;
        }

        const qtyInput = typeof document !== 'undefined' ? document.getElementById('quick-order-qty') : null;
        const parsedQty = qtyInput ? parseFloat(qtyInput.value) : 1;
        const qty = (Number.isFinite(parsedQty) && parsedQty > 0) ? parsedQty : 1;

        const stats = computeTelemetryStats(appState.candles, appState.liveSource, appState.currentInterval);
        const baseRisk = (stats.atr14 && stats.atr14 > 0) ? stats.atr14 * 1.5 : price * 0.01;
        const isLong = side !== 'SHORT';

        const position = {
            id: `pos_${Date.now()}`,
            symbol,
            side: isLong ? 'LONG' : 'SHORT',
            entryPrice: price,
            tpPrice: isLong ? (price + baseRisk * 2) : Math.max(0.00001, price - baseRisk * 2),
            slPrice: isLong ? Math.max(0.00001, price - baseRisk) : (price + baseRisk),
            qty,
            openedAt: Date.now()
        };

        state.positionsBySymbol[symbol] = position;
        writeStorageJson(STORAGE_POSITIONS_KEY, state.positionsBySymbol);
        showToast(
            `${isLong ? '🟢 LONG' : '🔴 SHORT'} ${symbol} · Entrada ${formatProPrice(price)} · Lote ${qty}`,
            isLong ? '#089981' : '#f23645'
        );
        requestDrawingRedraw();
        return position;
    }

    function closeQuickPosition(explicitSymbol, reasonLabel) {
        const appState = getAppState();
        const symbol = explicitSymbol || appState.currentSymbol || 'BTC-USD';
        const pos = state.positionsBySymbol[symbol];
        if (!pos) return null;
        const currentPrice = getCurrentPrice(appState);
        const metrics = computePositionMetrics(pos, currentPrice);
        delete state.positionsBySymbol[symbol];
        writeStorageJson(STORAGE_POSITIONS_KEY, state.positionsBySymbol);
        const sign = metrics.pnlUsd >= 0 ? '+' : '';
        const prefix = reasonLabel ? `🎯 ${reasonLabel} alcanzado · ` : '✕ Posición cerrada · ';
        showToast(
            `${prefix}${pos.side} ${symbol}: ${sign}$${metrics.pnlUsd.toFixed(2)} (${sign}${metrics.pnlPct.toFixed(2)}%)`,
            metrics.pnlUsd >= 0 ? '#089981' : '#f23645'
        );
        requestDrawingRedraw();
        return metrics;
    }

    function getActivePosition(explicitSymbol) {
        const symbol = explicitSymbol || getAppState().currentSymbol || 'BTC-USD';
        return state.positionsBySymbol[symbol] || null;
    }

    function updateCountdownUI() {
        if (typeof document === 'undefined') return;
        const appState = getAppState();
        const badge = document.getElementById('candle-countdown-badge');
        const chip = document.getElementById('legend-countdown-chip');
        const candles = appState.candles || [];

        if (!Array.isArray(candles) || candles.length === 0) {
            if (badge) badge.style.display = 'none';
            if (chip) chip.style.display = 'none';
            return;
        }

        const lastCandle = candles[candles.length - 1];
        const txt = formatCountdown(lastCandle.time, appState.currentInterval, Date.now());

        if (chip) {
            chip.textContent = `⏱ ${txt}`;
            chip.style.display = txt === '--:--' ? 'none' : 'inline-flex';
        }

        if (badge) {
            let yCoord = null;
            if (appState.activePriceSeries && typeof appState.activePriceSeries.priceToCoordinate === 'function') {
                yCoord = appState.activePriceSeries.priceToCoordinate(lastCandle.close);
            }
            const container = appState.mainContainer;
            const maxH = container ? Math.max(30, container.clientHeight - 24) : 400;
            if (yCoord !== null && Number.isFinite(yCoord)) {
                const clampedTop = Math.max(8, Math.min(maxH, Math.round(yCoord + 11)));
                badge.style.top = `${clampedTop}px`;
                badge.textContent = txt;
                badge.style.display = 'block';
            } else {
                badge.style.display = 'none';
            }
        }
    }

    function renderTelemetryTooltip() {
        if (typeof document === 'undefined') return;
        const tip = document.getElementById('chart-telemetry-tooltip');
        if (!tip) return;
        const appState = getAppState();
        const stats = computeTelemetryStats(appState.candles, appState.liveSource || state.liveSource, appState.currentInterval);
        if (stats.lastClose === null) {
            tip.style.display = 'none';
            return;
        }

        const pdhRow = stats.pdhPdl
            ? `<span class="telem-lbl">PDH / PDL (${stats.pdhPdl.day})</span><span class="telem-val">${formatProPrice(stats.pdhPdl.pdh)} / ${formatProPrice(stats.pdhPdl.pdl)}</span>`
            : `<span class="telem-lbl">PDH / PDL</span><span class="telem-val">--</span>`;

        tip.innerHTML = `
            <div class="telem-header">
                <span>${appState.currentSymbol} · ${stats.interval.toUpperCase()}</span>
                <span class="telem-badge" style="background:${stats.source.badgeBg}; color:${stats.source.badgeColor};">${stats.source.label}</span>
            </div>
            <div class="telem-grid">
                <span class="telem-lbl">ATR (14)</span>
                <span class="telem-val">${stats.atr14 !== null ? `${formatProPrice(stats.atr14)} (${stats.atrPct.toFixed(2)}%)` : '--'}</span>
                <span class="telem-lbl">Rango Sesión</span>
                <span class="telem-val">${formatProPrice(stats.sessionLow)} – ${formatProPrice(stats.sessionHigh)} (${stats.sessionRangePct.toFixed(2)}%)</span>
                <span class="telem-lbl">Dist. Máximo / Mínimo</span>
                <span class="telem-val">+${stats.distToHighPct.toFixed(2)}% / -${stats.distToLowPct.toFixed(2)}%</span>
                ${pdhRow}
            </div>
        `;
    }

    function renderBackgroundLayers(ctx, engine) {
        if (!ctx || !engine || !engine.chart) return;
        const appState = getAppState();
        const candles = appState.candles || [];
        if (candles.length === 0) return;

        const plotRightX = getPlotRightX(engine, ctx);
        const h = ctx.canvas ? ctx.canvas.height : 400;

        if (state.layers.sessions) {
            const segments = computeSessionSegments(candles, appState.currentInterval);
            const timeScale = engine.chart.timeScale();
            if (timeScale && segments.length > 0) {
                ctx.save();
                ctx.beginPath();
                ctx.rect(0, 0, plotRightX, h);
                ctx.clip();
                ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, sans-serif';

                for (let i = 0; i < segments.length; i++) {
                    const seg = segments[i];
                    const xStart = timeScale.timeToCoordinate(seg.startTime);
                    const xEnd = timeScale.timeToCoordinate(seg.endTime);
                    if (xStart === null && xEnd === null) continue;
                    const left = Math.max(0, Math.min(xStart !== null ? xStart : 0, xEnd !== null ? xEnd : plotRightX));
                    const right = Math.min(plotRightX, Math.max(xStart !== null ? xStart : plotRightX, xEnd !== null ? xEnd : 0) + 6);
                    const width = Math.max(6, right - left);
                    if (right < 0 || left > plotRightX) continue;

                    ctx.fillStyle = seg.fillColor;
                    ctx.fillRect(left, 0, width, h);

                    ctx.strokeStyle = seg.borderColor;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(left, 0);
                    ctx.lineTo(left, h);
                    ctx.stroke();

                    if (width > 28) {
                        ctx.fillStyle = seg.labelColor;
                        ctx.fillText(seg.label, left + 5, 16);
                    }
                }
                ctx.restore();
            }
        }

        if (state.layers.pdhPdl && engine.mainSeries) {
            const pdhPdl = computePreviousDayHighLow(candles);
            if (pdhPdl) {
                ctx.save();
                const levels = [
                    { label: 'PDH', price: pdhPdl.pdh, color: '#26a69a' },
                    { label: 'PDL', price: pdhPdl.pdl, color: '#ef5350' }
                ];
                ctx.font = 'bold 10px Consolas, Monaco, monospace';
                for (let i = 0; i < levels.length; i++) {
                    const lv = levels[i];
                    const y = engine.mainSeries.priceToCoordinate(lv.price);
                    if (y === null || !Number.isFinite(y) || y < 4 || y > h - 4) continue;
                    ctx.beginPath();
                    ctx.setLineDash([5, 4]);
                    ctx.strokeStyle = lv.color;
                    ctx.lineWidth = 1.25;
                    ctx.moveTo(0, y);
                    ctx.lineTo(plotRightX, y);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    const tagText = `${lv.label} ${formatProPrice(lv.price)}`;
                    ctx.fillStyle = 'rgba(19, 23, 34, 0.88)';
                    const tw = ctx.measureText(tagText).width + 10;
                    ctx.fillRect(Math.max(4, plotRightX - tw - 8), y - 15, tw, 14);
                    ctx.fillStyle = lv.color;
                    ctx.fillText(tagText, Math.max(8, plotRightX - tw - 3), y - 5);
                }
                ctx.restore();
            }
        }

        const pos = state.positionsBySymbol[appState.currentSymbol || 'BTC-USD'];
        if (pos && engine.mainSeries) {
            drawQuickPositionZones(ctx, engine, pos, plotRightX, h);
        }
    }

    function drawQuickPositionZones(ctx, engine, pos, plotRightX, h) {
        const yEntry = engine.mainSeries.priceToCoordinate(pos.entryPrice);
        const yTp = engine.mainSeries.priceToCoordinate(pos.tpPrice);
        const ySl = engine.mainSeries.priceToCoordinate(pos.slPrice);
        if (yEntry === null) return;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, plotRightX, h);
        ctx.clip();

        if (yTp !== null && Number.isFinite(yTp)) {
            const top = Math.min(yEntry, yTp);
            const height = Math.abs(yTp - yEntry);
            ctx.fillStyle = 'rgba(8, 153, 129, 0.14)';
            ctx.fillRect(0, top, plotRightX, height);
        }
        if (ySl !== null && Number.isFinite(ySl)) {
            const top = Math.min(yEntry, ySl);
            const height = Math.abs(ySl - yEntry);
            ctx.fillStyle = 'rgba(242, 54, 69, 0.14)';
            ctx.fillRect(0, top, plotRightX, height);
        }

        const lines = [
            { y: yTp, color: '#089981', dash: [6, 4], width: 1.8 },
            { y: yEntry, color: '#2962ff', dash: [], width: 1.8 },
            { y: ySl, color: '#f23645', dash: [6, 4], width: 1.8 }
        ];
        for (let i = 0; i < lines.length; i++) {
            const ln = lines[i];
            if (ln.y === null || !Number.isFinite(ln.y)) continue;
            ctx.beginPath();
            ctx.setLineDash(ln.dash);
            ctx.strokeStyle = ln.color;
            ctx.lineWidth = ln.width;
            ctx.moveTo(0, ln.y);
            ctx.lineTo(plotRightX, ln.y);
            ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
    }

    function renderForegroundLayers(ctx, engine) {
        const appState = getAppState();
        const symbol = appState.currentSymbol || 'BTC-USD';
        const alerts = state.alertsBySymbol[symbol] || [];

        if (ctx && engine && engine.mainSeries && alerts.length > 0) {
            const plotRightX = getPlotRightX(engine, ctx);
            const h = ctx.canvas ? ctx.canvas.height : 400;
            ctx.save();
            for (let i = 0; i < alerts.length; i++) {
                const y = engine.mainSeries.priceToCoordinate(alerts[i].price);
                if (y === null || !Number.isFinite(y) || y < 2 || y > h - 2) continue;
                ctx.beginPath();
                ctx.setLineDash([6, 4]);
                ctx.strokeStyle = '#f0b90b';
                ctx.lineWidth = 1.6;
                ctx.moveTo(0, y);
                ctx.lineTo(plotRightX, y);
                ctx.stroke();
            }
            ctx.setLineDash([]);
            ctx.restore();
        }

        syncOverlayPills(engine);
        updateCountdownUI();
    }

    function syncOverlayPills(engine) {
        if (typeof document === 'undefined') return;
        const container = document.getElementById('chart-pro-overlays');
        if (!container) return;

        const appState = getAppState();
        const series = (engine && engine.mainSeries) || appState.activePriceSeries;
        if (!series || typeof series.priceToCoordinate !== 'function') {
            container.innerHTML = '';
            state.pillRefs.clear();
            return;
        }

        const symbol = appState.currentSymbol || 'BTC-USD';
        const containerH = appState.mainContainer ? appState.mainContainer.clientHeight : 400;
        const rightPx = getPillRightOffsetPx(engine);
        const desired = [];

        const alerts = state.alertsBySymbol[symbol] || [];
        for (let i = 0; i < alerts.length; i++) {
            const al = alerts[i];
            desired.push({
                key: `al_${al.id}`,
                kind: 'alert',
                id: al.id,
                price: al.price,
                cls: 'chart-pro-pill pill-alert',
                text: `🔔 ${formatProPrice(al.price)}`,
                closable: true,
                title: 'Arrastra verticalmente para mover la alerta'
            });
        }

        const pos = state.positionsBySymbol[symbol];
        if (pos) {
            const curPrice = getCurrentPrice(appState);
            const metrics = computePositionMetrics(pos, curPrice);
            const pnlSign = metrics.pnlUsd >= 0 ? '+' : '';
            desired.push({
                key: 'pos_tp',
                kind: 'tp',
                id: pos.id,
                price: pos.tpPrice,
                cls: 'chart-pro-pill pill-tp',
                text: `TP ${formatProPrice(pos.tpPrice)} · R:R 1:${metrics.rrRatio.toFixed(1)}`,
                closable: false,
                title: 'Arrastra para ajustar Take Profit'
            });
            desired.push({
                key: 'pos_entry',
                kind: 'entry',
                id: pos.id,
                price: pos.entryPrice,
                cls: 'chart-pro-pill pill-entry',
                text: `${pos.side} ${pos.qty} · ${pnlSign}$${metrics.pnlUsd.toFixed(2)} (${pnlSign}${metrics.pnlPct.toFixed(2)}%)`,
                closable: true,
                title: 'Posición rápida activa'
            });
            desired.push({
                key: 'pos_sl',
                kind: 'sl',
                id: pos.id,
                price: pos.slPrice,
                cls: 'chart-pro-pill pill-sl',
                text: `SL ${formatProPrice(pos.slPrice)}`,
                closable: false,
                title: 'Arrastra para ajustar Stop Loss'
            });
        }

        const keepKeys = new Set();
        for (let i = 0; i < desired.length; i++) {
            const d = desired[i];
            const y = series.priceToCoordinate(d.price);
            if (y === null || !Number.isFinite(y) || y < 8 || y > containerH - 8) continue;

            keepKeys.add(d.key);
            let pill = state.pillRefs.get(d.key);
            if (!pill || !pill.parentNode) {
                pill = document.createElement('div');
                const span = document.createElement('span');
                span.className = 'pill-label';
                pill.appendChild(span);
                if (d.closable) {
                    const btnClose = document.createElement('button');
                    btnClose.type = 'button';
                    btnClose.className = 'pill-close-btn';
                    btnClose.textContent = '✕';
                    btnClose.title = 'Eliminar / Cerrar';
                    pill.appendChild(btnClose);
                }
                container.appendChild(pill);
                state.pillRefs.set(d.key, pill);
            }

            pill.className = d.cls;
            pill.style.top = `${Math.round(y)}px`;
            pill.style.right = `${rightPx}px`;
            pill.dataset.dragKind = d.kind;
            pill.dataset.dragId = d.id;
            pill.title = d.title;
            const lbl = pill.querySelector('.pill-label');
            if (lbl) lbl.textContent = d.text;
        }

        for (const [k, el] of state.pillRefs.entries()) {
            if (!keepKeys.has(k)) {
                if (el && el.parentNode) el.parentNode.removeChild(el);
                state.pillRefs.delete(k);
            }
        }
    }

    /**
     * Exporta una captura PNG limpia combinando gráfico principal, dibujos y oscilador inferior.
     */
    function exportCleanChartPng() {
        if (typeof document === 'undefined') return null;
        const appState = getAppState();
        if (!appState.chart || typeof appState.chart.takeScreenshot !== 'function') {
            showToast('Gráfico aún no inicializado para exportar PNG.', '#f23645');
            return null;
        }

        try {
            const mainShot = appState.chart.takeScreenshot();
            if (!mainShot) return null;

            let oscShot = null;
            if (appState.oscillatorChart
                && appState.oscContainer
                && appState.oscContainer.style.display !== 'none'
                && appState.oscContainer.clientHeight > 10
                && typeof appState.oscillatorChart.takeScreenshot === 'function') {
                oscShot = appState.oscillatorChart.takeScreenshot();
            }

            const width = mainShot.width;
            const footerH = 34;
            const oscH = oscShot ? oscShot.height : 0;
            const totalH = mainShot.height + oscH + footerH;

            const outCanvas = document.createElement('canvas');
            outCanvas.width = width;
            outCanvas.height = totalH;
            const ctx = outCanvas.getContext('2d');

            ctx.fillStyle = '#131722';
            ctx.fillRect(0, 0, width, totalH);
            ctx.drawImage(mainShot, 0, 0);

            if (appState.drawingEngine && appState.drawingEngine.canvas) {
                const dCanvas = appState.drawingEngine.canvas;
                if (dCanvas.width > 0 && dCanvas.height > 0) {
                    ctx.drawImage(dCanvas, 0, 0, dCanvas.width, dCanvas.height);
                }
            }

            if (oscShot) {
                ctx.fillStyle = '#2a2e39';
                ctx.fillRect(0, mainShot.height, width, 1);
                ctx.drawImage(oscShot, 0, mainShot.height);
            }

            ctx.fillStyle = '#0f131d';
            ctx.fillRect(0, mainShot.height + oscH, width, footerH);
            ctx.strokeStyle = '#2a2e39';
            ctx.beginPath();
            ctx.moveTo(0, mainShot.height + oscH + 0.5);
            ctx.lineTo(width, mainShot.height + oscH + 0.5);
            ctx.stroke();

            const sym = appState.currentSymbol || 'BTC-USD';
            const tf = (appState.currentInterval || '1h').toUpperCase();
            const utcStr = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
            ctx.fillStyle = '#9598a1';
            ctx.font = 'bold 12px Consolas, Monaco, monospace';
            ctx.fillText(`QUANTVISOR · ${sym} · ${tf} · ${utcStr}`, 14, mainShot.height + oscH + 21);

            const filename = `QuantVisor_${sym}_${tf}.png`;
            const dataUrl = outCanvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast(`📸 Captura exportada: ${filename}`, '#089981');
            return filename;
        } catch (err) {
            console.warn('Error exportando PNG limpio:', err);
            showToast('No se pudo exportar la captura PNG.', '#f23645');
            return null;
        }
    }

    function buildCommandItems(query) {
        const q = String(query || '').trim().toLowerCase();
        const items = [];
        const appState = getAppState();
        const activeIndTypes = new Set((appState.indicators || []).map(i => i.type));

        TIMEFRAMES_CATALOG.forEach(tfItem => {
            items.push({
                cat: 'Temporalidad',
                title: `Cambiar a ${tfItem.tf} (${tfItem.label})`,
                keywords: `tf temporalidad timeframe ${tfItem.tf} ${tfItem.label}`,
                kbd: tfItem.kbd,
                run: () => root.QuantVisorAPI && root.QuantVisorAPI.setSymbolAndInterval(null, tfItem.tf)
            });
        });

        const symbols = Array.isArray(root.CATALOGO_ACTIVOS_DISPONIBLES) ? root.CATALOGO_ACTIVOS_DISPONIBLES : [];
        symbols.forEach(symItem => {
            items.push({
                cat: symItem.category || 'Símbolo',
                title: `${symItem.symbol} · ${symItem.name}`,
                keywords: `simbolo activo ${symItem.symbol} ${symItem.name} ${symItem.category}`,
                kbd: 'Símbolo',
                run: () => root.QuantVisorAPI && root.QuantVisorAPI.setSymbolAndInterval(symItem.symbol, null)
            });
        });

        const indicators = Array.isArray(root.CATALOGO_INDICADORES) ? root.CATALOGO_INDICADORES : [];
        indicators.forEach(ind => {
            const isOn = activeIndTypes.has(ind.type);
            items.push({
                cat: isOn ? 'Indicador ON' : 'Indicador',
                title: `${isOn ? 'Quitar' : 'Añadir'} ${ind.name}`,
                keywords: `indicador ${ind.type} ${ind.name} ${ind.category}`,
                kbd: ind.type,
                run: () => root.QuantVisorAPI && root.QuantVisorAPI.toggleIndicator(ind.type)
            });
        });

        items.push(
            {
                cat: 'Capa',
                title: `Sesiones de Mercado ASIA/LONDRES/NY (${state.layers.sessions ? 'ON' : 'OFF'})`,
                keywords: 'capa sesiones asia londres ny market sessions',
                kbd: 'Layer',
                run: () => toggleSessionsLayer()
            },
            {
                cat: 'Capa',
                title: `Niveles PDH / PDL Día Anterior (${state.layers.pdhPdl ? 'ON' : 'OFF'})`,
                keywords: 'capa pdh pdl high low anterior dia',
                kbd: 'Layer',
                run: () => togglePdhPdlLayer()
            },
            {
                cat: 'Acción',
                title: 'Crear Alerta de Precio en Cursor',
                keywords: 'alerta precio alert campana notificacion',
                kbd: 'Alt+A',
                run: () => addAlertAtCursor()
            },
            {
                cat: 'Acción',
                title: 'Añadir Línea Horizontal en Cursor',
                keywords: 'linea horizontal horzline soporte resistencia',
                kbd: 'Alt+H',
                run: () => addHorizontalLineAtCursor()
            },
            {
                cat: 'Acción',
                title: 'Exportar Captura PNG Limpia',
                keywords: 'exportar png captura screenshot imagen foto',
                kbd: 'PNG',
                run: () => exportCleanChartPng()
            },
            {
                cat: 'Herramienta',
                title: 'Alternar Modo Imán OHLC (Magnet)',
                keywords: 'iman magnet snap ohlc',
                kbd: 'M',
                run: () => {
                    const engine = getAppState().drawingEngine;
                    if (engine && typeof engine.toggleMagnet === 'function') {
                        const enabled = engine.toggleMagnet();
                        showToast(`🧲 Modo Imán ${enabled ? 'activado' : 'desactivado'}`, '#2962ff');
                    }
                }
            },
            {
                cat: 'Herramienta',
                title: 'Activar Regla de Medición (Ruler)',
                keywords: 'regla medir ruler distancia porcentaje',
                kbd: 'R',
                run: () => {
                    const engine = getAppState().drawingEngine;
                    if (engine && typeof engine.setTool === 'function') {
                        engine.setTool('ruler');
                        showToast('📏 Regla activa: haz clic en 2 puntos del gráfico', '#2962ff');
                    }
                }
            },
            {
                cat: 'Trading',
                title: 'Mostrar / Ocultar Botones Comprar / Vender',
                keywords: 'comprar vender orden rapida overlay buy sell',
                kbd: 'Trade',
                run: () => root.QuantVisorAPI && root.QuantVisorAPI.toggleOrderOverlay()
            },
            {
                cat: 'Trading',
                title: 'Abrir Posición Rápida LONG (TP/SL interactivo)',
                keywords: 'long comprar posicion rapida tp sl',
                kbd: 'LONG',
                run: () => openQuickPosition('LONG')
            },
            {
                cat: 'Trading',
                title: 'Abrir Posición Rápida SHORT (TP/SL interactivo)',
                keywords: 'short vender posicion rapida tp sl',
                kbd: 'SHORT',
                run: () => openQuickPosition('SHORT')
            },
            {
                cat: 'Vista',
                title: 'Centrar Vista al Precio Actual',
                keywords: 'centrar vista reset scroll precio',
                kbd: 'Alt+C',
                run: () => root.QuantVisorAPI && root.QuantVisorAPI.centerView()
            },
            {
                cat: 'Vista',
                title: 'Alternar Modo Zen (Pantalla Limpia)',
                keywords: 'zen fullscreen pantalla limpia ocultar barras',
                kbd: 'Zen',
                run: () => typeof root.toggleZenMode === 'function' && root.toggleZenMode()
            },
            {
                cat: 'Vista',
                title: 'Mostrar / Ocultar Lista de Seguimiento',
                keywords: 'watchlist seguimiento lista lateral',
                kbd: 'Sidebar',
                run: () => typeof root.toggleWatchlistSidebar === 'function' && root.toggleWatchlistSidebar()
            },
            {
                cat: 'Módulo',
                title: 'Activar Bar Replay (Repetición de Velas)',
                keywords: 'replay simulador repeticion velas',
                kbd: 'Replay',
                run: () => typeof root.activarModoSeleccionReplay === 'function' && root.activarModoSeleccionReplay()
            }
        );

        const filtered = q
            ? items.filter(it => (it.title + ' ' + it.keywords).toLowerCase().includes(q))
            : items.slice(0, 18);

        return filtered.slice(0, 24);
    }

    function renderCommandPaletteList() {
        if (typeof document === 'undefined') return;
        const input = document.getElementById('command-palette-input');
        const listEl = document.getElementById('command-palette-list');
        if (!listEl) return;

        state.paletteItems = buildCommandItems(input ? input.value : '');
        if (state.paletteActiveIdx >= state.paletteItems.length) {
            state.paletteActiveIdx = Math.max(0, state.paletteItems.length - 1);
        }

        if (state.paletteItems.length === 0) {
            listEl.innerHTML = '<div style="padding:18px; text-align:center; color:#787b86; font-size:12px;">Sin coincidencias. Prueba con BTC, 4h, RSI, Sesiones, PDH o PNG.</div>';
            return;
        }

        listEl.innerHTML = '';
        for (let i = 0; i < state.paletteItems.length; i++) {
            const item = state.paletteItems[i];
            const row = document.createElement('div');
            row.className = `cmd-pal-item${i === state.paletteActiveIdx ? ' active' : ''}`;
            row.innerHTML = `
                <div class="cmd-pal-item-left">
                    <span class="cmd-pal-item-cat">${item.cat}</span>
                    <span>${item.title}</span>
                </div>
                <span class="cmd-pal-kbd">${item.kbd}</span>
            `;
            row.addEventListener('mouseenter', () => {
                state.paletteActiveIdx = i;
                updatePaletteSelectionClass(listEl);
            });
            row.addEventListener('click', () => executePaletteItem(i));
            listEl.appendChild(row);
        }
    }

    function updatePaletteSelectionClass(listEl) {
        const rows = listEl.querySelectorAll('.cmd-pal-item');
        rows.forEach((r, idx) => r.classList.toggle('active', idx === state.paletteActiveIdx));
    }

    function executePaletteItem(idx) {
        const item = state.paletteItems[idx];
        closeCommandPalette();
        if (item && typeof item.run === 'function') {
            item.run();
        }
    }

    function openCommandPalette() {
        if (typeof document === 'undefined') return;
        const modal = document.getElementById('command-palette-modal');
        const input = document.getElementById('command-palette-input');
        if (!modal) return;
        state.paletteOpen = true;
        state.paletteActiveIdx = 0;
        modal.style.display = 'flex';
        if (input) {
            input.value = '';
            input.focus();
        }
        renderCommandPaletteList();
    }

    function closeCommandPalette() {
        if (typeof document === 'undefined') return;
        const modal = document.getElementById('command-palette-modal');
        state.paletteOpen = false;
        if (modal) modal.style.display = 'none';
    }

    function toggleCommandPalette() {
        if (state.paletteOpen) closeCommandPalette();
        else openCommandPalette();
    }

    function handleTickAlertsAndPosition(latest) {
        const appState = getAppState();
        const symbol = appState.currentSymbol || 'BTC-USD';
        const price = Number(latest && latest.close);
        if (!Number.isFinite(price)) return;

        const prevPrice = state.lastPriceBySymbol[symbol];
        state.lastPriceBySymbol[symbol] = price;

        const currentAlerts = state.alertsBySymbol[symbol] || [];
        if (currentAlerts.length > 0 && Number.isFinite(prevPrice)) {
            const { triggeredAlerts, remainingAlerts } = checkAlertCrossings(currentAlerts, prevPrice, price, symbol);
            if (triggeredAlerts.length > 0) {
                state.alertsBySymbol[symbol] = remainingAlerts;
                writeStorageJson(STORAGE_ALERTS_KEY, state.alertsBySymbol);
                const first = triggeredAlerts[0];
                playAlertChime();
                showToast(`🔔 Alerta activada en ${symbol}: ${formatProPrice(first.price)}`, '#f0b90b');
            }
        }

        const pos = state.positionsBySymbol[symbol];
        if (pos) {
            const metrics = computePositionMetrics(pos, price);
            if (metrics.hitTarget) {
                closeQuickPosition(symbol, metrics.hitTarget);
            }
        }
    }

    function initDomBindings() {
        if (typeof document === 'undefined' || state.initialized) return;
        state.initialized = true;
        loadPersistedState();

        const btnOpenCmd = document.getElementById('btn-open-command-palette');
        if (btnOpenCmd) {
            btnOpenCmd.addEventListener('click', () => openCommandPalette());
        }

        const modal = document.getElementById('command-palette-modal');
        const input = document.getElementById('command-palette-input');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeCommandPalette();
            });
        }
        if (input) {
            input.addEventListener('input', () => {
                state.paletteActiveIdx = 0;
                renderCommandPaletteList();
            });
            input.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (state.paletteItems.length > 0) {
                        state.paletteActiveIdx = (state.paletteActiveIdx + 1) % state.paletteItems.length;
                        const listEl = document.getElementById('command-palette-list');
                        if (listEl) updatePaletteSelectionClass(listEl);
                    }
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (state.paletteItems.length > 0) {
                        state.paletteActiveIdx = (state.paletteActiveIdx - 1 + state.paletteItems.length) % state.paletteItems.length;
                        const listEl = document.getElementById('command-palette-list');
                        if (listEl) updatePaletteSelectionClass(listEl);
                    }
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    executePaletteItem(state.paletteActiveIdx);
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    closeCommandPalette();
                }
            });
        }

        const legendEl = document.getElementById('chart-legend');
        const tipEl = document.getElementById('chart-telemetry-tooltip');
        if (legendEl && tipEl) {
            legendEl.addEventListener('mouseenter', () => {
                renderTelemetryTooltip();
                if (tipEl.innerHTML) tipEl.style.display = 'block';
            });
            legendEl.addEventListener('mouseleave', () => {
                tipEl.style.display = 'none';
            });
        }

        const mainContainer = document.getElementById('main-chart-container');
        if (mainContainer) {
            mainContainer.addEventListener('mousemove', (e) => {
                const rect = mainContainer.getBoundingClientRect();
                state.lastCursorY = e.clientY - rect.top;
                const appState = getAppState();
                if (appState.activePriceSeries && typeof appState.activePriceSeries.coordinateToPrice === 'function') {
                    const p = appState.activePriceSeries.coordinateToPrice(state.lastCursorY);
                    if (p !== null && Number.isFinite(p)) state.lastCursorPrice = p;
                }
            });
        }

        const overlayContainer = document.getElementById('chart-pro-overlays');
        if (overlayContainer) {
            overlayContainer.addEventListener('mousedown', (e) => {
                const closeBtn = e.target.closest('.pill-close-btn');
                const pill = e.target.closest('.chart-pro-pill');
                if (!pill) return;

                const kind = pill.dataset.dragKind;
                const id = pill.dataset.dragId;

                if (closeBtn) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (kind === 'alert') removeAlert(id);
                    else if (kind === 'entry') closeQuickPosition();
                    return;
                }

                if (kind === 'alert' || kind === 'tp' || kind === 'sl') {
                    e.preventDefault();
                    e.stopPropagation();
                    state.dragging = { kind, id, symbol: getAppState().currentSymbol || 'BTC-USD' };
                    document.body.style.cursor = 'ns-resize';
                }
            });
        }

        root.addEventListener('mousemove', (e) => {
            if (!state.dragging) return;
            const appState = getAppState();
            const container = appState.mainContainer;
            if (!container || !appState.activePriceSeries) return;
            const rect = container.getBoundingClientRect();
            const relY = Math.max(4, Math.min(rect.height - 4, e.clientY - rect.top));
            const newPrice = appState.activePriceSeries.coordinateToPrice(relY);
            if (newPrice === null || !Number.isFinite(newPrice) || newPrice <= 0) return;

            const sym = state.dragging.symbol;
            if (state.dragging.kind === 'alert') {
                const list = state.alertsBySymbol[sym] || [];
                const found = list.find(a => a.id === state.dragging.id);
                if (found) found.price = newPrice;
            } else {
                const pos = state.positionsBySymbol[sym];
                if (pos) {
                    const minStep = Math.max(0.00001, pos.entryPrice * 0.0002);
                    if (state.dragging.kind === 'tp') {
                        pos.tpPrice = pos.side === 'LONG'
                            ? Math.max(pos.entryPrice + minStep, newPrice)
                            : Math.max(0.00001, Math.min(pos.entryPrice - minStep, newPrice));
                    } else if (state.dragging.kind === 'sl') {
                        pos.slPrice = pos.side === 'LONG'
                            ? Math.max(0.00001, Math.min(pos.entryPrice - minStep, newPrice))
                            : Math.max(pos.entryPrice + minStep, newPrice);
                    }
                }
            }
            requestDrawingRedraw();
        });

        root.addEventListener('mouseup', () => {
            if (!state.dragging) return;
            if (state.dragging.kind === 'alert') {
                writeStorageJson(STORAGE_ALERTS_KEY, state.alertsBySymbol);
            } else {
                writeStorageJson(STORAGE_POSITIONS_KEY, state.positionsBySymbol);
            }
            state.dragging = null;
            document.body.style.cursor = '';
        });

        root.addEventListener('keydown', (e) => {
            const keyLower = (e.key || '').toLowerCase();
            if ((e.ctrlKey || e.metaKey) && keyLower === 'k') {
                e.preventDefault();
                toggleCommandPalette();
                return;
            }
            if (state.paletteOpen) {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    closeCommandPalette();
                }
                return;
            }

            const activeEl = document.activeElement;
            const tag = activeEl ? activeEl.tagName : '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (activeEl && activeEl.isContentEditable)) {
                return;
            }

            if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey) {
                e.preventDefault();
                openCommandPalette();
                return;
            }
            if (!e.ctrlKey && !e.altKey && !e.metaKey && TF_SHORTCUT_MAP[e.key]) {
                e.preventDefault();
                const tf = TF_SHORTCUT_MAP[e.key];
                if (root.QuantVisorAPI) root.QuantVisorAPI.setSymbolAndInterval(null, tf);
                return;
            }
            if (!e.ctrlKey && !e.altKey && !e.metaKey && keyLower === 'm') {
                e.preventDefault();
                const engine = getAppState().drawingEngine;
                if (engine && typeof engine.toggleMagnet === 'function') {
                    const on = engine.toggleMagnet();
                    showToast(`🧲 Modo Imán ${on ? 'activado' : 'desactivado'}`, '#2962ff');
                }
                return;
            }
            if (!e.ctrlKey && !e.altKey && !e.metaKey && keyLower === 'r') {
                e.preventDefault();
                const engine = getAppState().drawingEngine;
                if (engine && typeof engine.setTool === 'function') {
                    engine.setTool('ruler');
                    showToast('📏 Regla activa: haz clic en 2 puntos del gráfico', '#2962ff');
                }
                return;
            }
            if (e.altKey && keyLower === 'h') {
                e.preventDefault();
                addHorizontalLineAtCursor();
                return;
            }
            if (e.altKey && keyLower === 'a') {
                e.preventDefault();
                addAlertAtCursor();
            }
        });

        if (state.countdownTimerId) clearInterval(state.countdownTimerId);
        state.countdownTimerId = setInterval(updateCountdownUI, 1000);
        updateCountdownUI();
    }

    const ChartProFeatures = {
        init: initDomBindings,
        openCommandPalette,
        closeCommandPalette,
        toggleCommandPalette,
        addAlert,
        removeAlert,
        addAlertAtPixel,
        addAlertAtCursor,
        getAlerts: (sym) => (state.alertsBySymbol[sym || getAppState().currentSymbol || 'BTC-USD'] || []).slice(),
        addHorizontalLineAtPixel,
        addHorizontalLineAtCursor,
        toggleSessionsLayer,
        togglePdhPdlLayer,
        isSessionsEnabled: () => !!state.layers.sessions,
        isPdhPdlEnabled: () => !!state.layers.pdhPdl,
        exportCleanChartPng,
        openQuickPosition,
        closeQuickPosition,
        getActivePosition,
        renderBackgroundLayers,
        renderForegroundLayers,
        onLiveSourceChange: (src) => {
            state.liveSource = src || 'YAHOO';
            const tip = typeof document !== 'undefined' ? document.getElementById('chart-telemetry-tooltip') : null;
            if (tip && tip.style.display === 'block') renderTelemetryTooltip();
        },
        onCandlesLoaded: () => {
            const appState = getAppState();
            const price = getCurrentPrice(appState);
            if (Number.isFinite(price)) {
                state.lastPriceBySymbol[appState.currentSymbol || 'BTC-USD'] = price;
            }
            updateCountdownUI();
            requestDrawingRedraw();
        },
        onLiveTick: (latest) => {
            handleTickAlertsAndPosition(latest);
            updateCountdownUI();
            syncOverlayPills();
        },
        onLegendRendered: () => {
            updateCountdownUI();
            const tip = typeof document !== 'undefined' ? document.getElementById('chart-telemetry-tooltip') : null;
            if (tip && tip.style.display === 'block') renderTelemetryTooltip();
        },
        // Helpers puros exportados para tests unitarios y trazabilidad
        intervalToSeconds,
        formatCountdown,
        computePreviousDayHighLow,
        computeSessionSegments,
        computeTelemetryStats,
        checkAlertCrossings,
        computePositionMetrics
    };

    if (typeof root !== 'undefined') {
        root.ChartProFeatures = ChartProFeatures;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = ChartProFeatures;
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initDomBindings);
        } else {
            initDomBindings();
        }
    }
})(typeof window !== 'undefined' ? window : globalThis);
