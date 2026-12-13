/**
 * QuantVisor - Quantitative Lab Module (Propuesta C)
 * Implementa Optimizador Bidimensional (Grid Search + Mapa de Calor),
 * Walk-Forward Analysis (WFA), Comparador A/B de Corridas y Promoción a MT5 Runner.
 */
(function initBacktestQuantLab(root) {
    'use strict';

    const RUST_PARAM_MAP = {
        fastPeriod: 'ema_fast',
        slowPeriod: 'ema_slow',
        filterEma: 'ema_trend',
        emaPeriod: 'ema_trend',
        donchianPeriod: 'donchian_period',
        entryPeriod: 'donchian_period',
        bbPeriod: 'bb_period',
        bbLength: 'bb_period',
        bbMult: 'bb_mult',
        bbwThreshold: 'bbw_threshold',
        squeezeRatioMax: 'vcp_threshold',
        stopLossPct: 'sl_pct',
        takeProfitPct: 'tp_pct',
        stopLossAtr: 'sl_atr_mult',
        atrStopMult: 'sl_atr_mult',
        takeProfitAtr: 'tp_atr_mult',
        trailingPct: 'trailing_pct',
        timeExitBars: 'max_bars_hold'
    };

    const INTEGER_PARAMS = new Set([
        'fastPeriod', 'slowPeriod', 'filterEma', 'emaPeriod', 'period',
        'donchianPeriod', 'entryPeriod', 'exitPeriod', 'bbPeriod', 'bbLength',
        'kcLength', 'atrPeriod', 'fastP', 'slowP', 'sigP', 'gannPeriod',
        'orderExpiryBars', 'timeExitBars', 'oversold', 'overbought'
    ]);

    /**
     * Genera un arreglo espaciado de valores para optimizar dentro de [minVal, maxVal].
     */
    function generateParamRange(minVal, maxVal, steps, isInteger) {
        const sCount = Math.max(2, Math.min(10, parseInt(steps, 10) || 5));
        let lo = Number(minVal);
        let hi = Number(maxVal);
        if (!Number.isFinite(lo)) lo = 1;
        if (!Number.isFinite(hi)) hi = lo + sCount;
        if (hi < lo) {
            const tmp = lo;
            lo = hi;
            hi = tmp;
        }
        const out = [];
        const seen = new Set();
        for (let i = 0; i < sCount; i++) {
            const raw = sCount === 1 ? lo : lo + ((hi - lo) * i) / (sCount - 1);
            const val = isInteger ? Math.round(raw) : Number(raw.toFixed(4));
            if (!seen.has(val)) {
                seen.add(val);
                out.push(val);
            }
        }
        return out;
    }

    /**
     * Mapea una clave de parámetro de estrategia JS a su equivalente en Rust (o null).
     */
    function mapJsParamToRustName(jsKey) {
        return RUST_PARAM_MAP[jsKey] || null;
    }

    /**
     * Devuelve metadatos de los parámetros numéricos optimizables de una estrategia.
     */
    function getOptimizableParams(strat) {
        const params = (strat && strat.params) ? strat.params : {};
        const list = [];
        Object.entries(params).forEach(([key, val]) => {
            if (typeof val !== 'number' || !Number.isFinite(val)) return;
            const isInt = INTEGER_PARAMS.has(key) || (Number.isInteger(val) && Math.abs(val) >= 3);
            let min = isInt ? Math.max(2, Math.round(val * 0.5)) : Number((val * 0.5).toFixed(2));
            let max = isInt ? Math.max(min + 2, Math.round(val * 1.8)) : Number((val * 1.8).toFixed(2));
            if (min === max) max = isInt ? min + 4 : Number((min + 1).toFixed(2));
            list.push({
                key,
                value: val,
                isInteger: isInt,
                defaultMin: min,
                defaultMax: max,
                defaultSteps: 5
            });
        });
        return list;
    }

    /**
     * Calcula un puntaje numérico comparable para ranking de celdas de optimización.
     */
    function scoreMetrics(metrics, metricKey) {
        const m = metrics || {};
        if ((m.totalTrades || 0) === 0) return 0;
        const key = String(metricKey || 'sharpe').toLowerCase();
        if (key === 'profit_factor') return Number.isFinite(m.profitFactor) ? m.profitFactor : 0;
        if (key === 'return_pct') return Number.isFinite(m.returnPct) ? m.returnPct : 0;
        if (key === 'calmar') {
            const ret = Number(m.returnPct) || 0;
            const dd = Number(m.maxDrawdownPct) || 0;
            if (dd > 0.01) return ret / dd;
            return ret > 0 ? 99.99 : 0;
        }
        if (key === 'sqn') {
            const n = m.totalTrades || 0;
            const avg = Number(m.avgTrade) || 0;
            const loss = Math.max(1, Number(m.avgLoss) || 1);
            return n > 1 ? Math.sqrt(Math.min(100, n)) * (avg / loss) : 0;
        }
        return Number.isFinite(m.sharpe) ? m.sharpe : 0;
    }

    function isInvalidParamCombo(testParams) {
        if (!testParams) return false;
        if (Number.isFinite(testParams.fastPeriod) && Number.isFinite(testParams.slowPeriod)) {
            if (testParams.fastPeriod >= testParams.slowPeriod) return true;
        }
        if (Number.isFinite(testParams.fastP) && Number.isFinite(testParams.slowP)) {
            if (testParams.fastP >= testParams.slowP) return true;
        }
        if (Number.isFinite(testParams.exitPeriod) && Number.isFinite(testParams.entryPeriod)) {
            if (testParams.exitPeriod >= testParams.entryPeriod) return true;
        }
        return false;
    }

    /**
     * Ejecuta optimización Grid Search 2D en JavaScript usando la misma estructura que Rust.
     */
    function runGridSearchJS(candles, strat, evaluateFn, opts) {
        const cfg = opts || {};
        const paramXName = cfg.paramXName;
        const paramYName = cfg.paramYName;
        const xValues = Array.isArray(cfg.xValues) ? cfg.xValues : [];
        const yValues = Array.isArray(cfg.yValues) ? cfg.yValues : [];
        const metricKey = String(cfg.metric || 'sharpe').toLowerCase();

        if (!paramXName || !paramYName || xValues.length === 0 || yValues.length === 0) {
            return { param_x_name: paramXName || '', param_y_name: paramYName || '', metric: metricKey, x_values: xValues, y_values: yValues, cells: [], best: null };
        }
        if (xValues.length * yValues.length > 225) {
            throw new Error('Máximo permitido por optimización: 225 combinaciones (15x15).');
        }

        const cells = [];
        let bestGe2 = null;
        let bestAny = null;

        for (let yi = 0; yi < yValues.length; yi++) {
            for (let xi = 0; xi < xValues.length; xi++) {
                const xVal = xValues[xi];
                const yVal = yValues[yi];
                const clonedStrat = Object.assign({}, strat, {
                    params: Object.assign({}, (strat && strat.params) || {})
                });
                clonedStrat.params[paramXName] = xVal;
                clonedStrat.params[paramYName] = yVal;

                let cell;
                if (isInvalidParamCombo(clonedStrat.params)) {
                    cell = {
                        x_val: xVal,
                        y_val: yVal,
                        score: 0,
                        return_pct: 0,
                        profit_factor: 0,
                        sharpe_ratio: 0,
                        max_drawdown_pct: 0,
                        total_trades: 0
                    };
                } else {
                    const m = evaluateFn(candles, clonedStrat) || {};
                    const score = scoreMetrics(m, metricKey);
                    cell = {
                        x_val: xVal,
                        y_val: yVal,
                        score: Number.isFinite(score) ? score : 0,
                        return_pct: Number(m.returnPct) || 0,
                        profit_factor: Number(m.profitFactor) || 0,
                        sharpe_ratio: Number(m.sharpe) || 0,
                        max_drawdown_pct: Number(m.maxDrawdownPct) || 0,
                        total_trades: Number(m.totalTrades) || 0
                    };
                }

                if (cell.total_trades >= 2 && (!bestGe2 || cell.score > bestGe2.score)) {
                    bestGe2 = cell;
                }
                if (cell.total_trades >= 1 && (!bestAny || cell.score > bestAny.score)) {
                    bestAny = cell;
                }
                cells.push(cell);
            }
        }

        return {
            param_x_name: paramXName,
            param_y_name: paramYName,
            metric: metricKey,
            x_values: xValues,
            y_values: yValues,
            cells,
            best: bestGe2 || bestAny || (cells.length > 0 ? cells[0] : null)
        };
    }

    /**
     * Ejecuta Walk-Forward Analysis (Train -> Test) con ventanas deslizantes sin solapamiento en OOS.
     */
    function runWalkForwardAnalysis(candles, strat, evaluateFn, opts) {
        const list = Array.isArray(candles) ? candles : [];
        const cfg = opts || {};
        const requestedFolds = Math.max(2, Math.min(6, parseInt(cfg.folds, 10) || 4));
        const trainPct = Math.max(55, Math.min(85, Number(cfg.trainPct) || 70));

        if (list.length < 60) {
            return {
                folds: [],
                avgIsReturnPct: 0,
                avgOosReturnPct: 0,
                totalOosTrades: 0,
                efficiencyRatio: 0,
                verdict: 'INSUFICIENTE',
                verdictLabel: 'Se requieren al menos 60 velas para Walk-Forward'
            };
        }

        const minIsLen = Math.max(30, Math.floor(list.length * (trainPct / 100)));
        const availOos = list.length - minIsLen;
        const effectiveFolds = availOos >= requestedFolds * 10
            ? requestedFolds
            : Math.max(2, Math.floor(availOos / 10));
        const oosLen = Math.max(10, Math.floor(availOos / effectiveFolds));
        const isLen = list.length - effectiveFolds * oosLen;

        if (isLen < 30 || oosLen < 10) {
            return {
                folds: [],
                avgIsReturnPct: 0,
                avgOosReturnPct: 0,
                totalOosTrades: 0,
                efficiencyRatio: 0,
                verdict: 'INSUFICIENTE',
                verdictLabel: 'Histórico insuficiente para dividir ventanas IS/OOS'
            };
        }

        const optParams = getOptimizableParams(strat);
        const pX = cfg.paramX || (optParams[0] ? optParams[0].key : null);
        const pY = cfg.paramY || (optParams[1] ? optParams[1].key : pX);
        const xVals = Array.isArray(cfg.xValues) && cfg.xValues.length > 0
            ? cfg.xValues
            : (optParams[0] ? generateParamRange(optParams[0].defaultMin, optParams[0].defaultMax, 4, optParams[0].isInteger) : [1]);
        const yVals = Array.isArray(cfg.yValues) && cfg.yValues.length > 0
            ? cfg.yValues
            : (optParams[1] ? generateParamRange(optParams[1].defaultMin, optParams[1].defaultMax, 4, optParams[1].isInteger) : [1]);

        const metricKey = String(cfg.metric || 'sharpe').toLowerCase();
        const foldResults = [];

        for (let k = 0; k < effectiveFolds; k++) {
            const isStart = k * oosLen;
            const isEnd = isStart + isLen;
            const oosEnd = Math.min(list.length, isEnd + oosLen);

            const isSlice = list.slice(isStart, isEnd);
            const oosSlice = list.slice(isEnd, oosEnd);

            let bestX = strat && strat.params && pX ? strat.params[pX] : xVals[0];
            let bestY = strat && strat.params && pY ? strat.params[pY] : yVals[0];
            let isReturnPct = 0;
            let isPF = 0;

            if (pX && pY && xVals.length > 0 && yVals.length > 0) {
                const grid = runGridSearchJS(isSlice, strat, evaluateFn, {
                    paramXName: pX,
                    paramYName: pY,
                    xValues: xVals,
                    yValues: yVals,
                    metric: metricKey
                });
                if (grid.best) {
                    bestX = grid.best.x_val;
                    bestY = grid.best.y_val;
                    isReturnPct = grid.best.return_pct;
                    isPF = grid.best.profit_factor;
                }
            } else {
                const mIs = evaluateFn(isSlice, strat) || {};
                isReturnPct = Number(mIs.returnPct) || 0;
                isPF = Number(mIs.profitFactor) || 0;
            }

            const oosStrat = Object.assign({}, strat, {
                params: Object.assign({}, (strat && strat.params) || {})
            });
            if (pX) oosStrat.params[pX] = bestX;
            if (pY) oosStrat.params[pY] = bestY;

            const mOos = evaluateFn(oosSlice, oosStrat) || {};
            foldResults.push({
                fold: k + 1,
                isBars: isSlice.length,
                oosBars: oosSlice.length,
                paramXName: pX,
                paramYName: pY,
                bestX,
                bestY,
                isReturnPct,
                isProfitFactor: isPF,
                oosReturnPct: Number(mOos.returnPct) || 0,
                oosProfitFactor: Number(mOos.profitFactor) || 0,
                oosTrades: Number(mOos.totalTrades) || 0,
                oosMaxDDPct: Number(mOos.maxDrawdownPct) || 0
            });
        }

        const avgIs = foldResults.reduce((s, f) => s + f.isReturnPct, 0) / foldResults.length;
        const avgOos = foldResults.reduce((s, f) => s + f.oosReturnPct, 0) / foldResults.length;
        const totalOosTrades = foldResults.reduce((s, f) => s + f.oosTrades, 0);
        const effRatio = avgIs > 0.01 ? (avgOos / avgIs) : (avgOos > 0 ? 1 : 0);

        let verdict = 'INSUFICIENTE';
        let verdictLabel = 'Pocos trades OOS para validación concluyente';
        if (totalOosTrades >= effectiveFolds) {
            if (avgOos > 0 && effRatio >= 0.5) {
                verdict = 'APROBADA';
                verdictLabel = 'Estrategia robusta y estable en ventanas fuera de muestra';
            } else if (avgOos >= 0) {
                verdict = 'MODERADA';
                verdictLabel = 'Positiva en OOS con degradación parcial frente a IS';
            } else {
                verdict = 'SOBREAJUSTADA';
                verdictLabel = 'Rendimiento OOS negativo: señales de sobreajuste';
            }
        }

        return {
            folds: foldResults,
            avgIsReturnPct: avgIs,
            avgOosReturnPct: avgOos,
            totalOosTrades,
            efficiencyRatio: effRatio,
            verdict,
            verdictLabel
        };
    }

    /**
     * Crea un snapshot inmutable para comparar múltiples corridas A/B.
     */
    function createSnapshot(label, backtestResult, executionProps) {
        const res = backtestResult || {};
        const props = executionProps || {};
        const m = res.metrics || {};
        const cap0 = (Number.isFinite(m.initialCapital) && m.initialCapital > 0)
            ? m.initialCapital
            : (Number.isFinite(props.initialCapital) && props.initialCapital > 0 ? props.initialCapital : 10000);

        const rawCurve = Array.isArray(res.rustEquityCurve) && res.rustEquityCurve.length > 0
            ? res.rustEquityCurve
            : (Array.isArray(res.equityCurve) && res.equityCurve.length > 0 ? res.equityCurve : null);

        let normalizedCurve = [{ x: 0, pct: 0 }];
        if (rawCurve && !res.isMultiAsset) {
            const step = Math.max(1, Math.floor(rawCurve.length / 80));
            normalizedCurve = [];
            for (let i = 0; i < rawCurve.length; i += step) {
                const eq = Number.isFinite(rawCurve[i].equity) ? rawCurve[i].equity : cap0;
                normalizedCurve.push({ x: i, pct: ((eq - cap0) / cap0) * 100 });
            }
            const lastPt = rawCurve[rawCurve.length - 1];
            const lastEq = Number.isFinite(lastPt.equity) ? lastPt.equity : cap0;
            normalizedCurve.push({ x: rawCurve.length - 1, pct: ((lastEq - cap0) / cap0) * 100 });
        } else if (Array.isArray(res.trades) && res.trades.length > 0) {
            normalizedCurve = [{ x: 0, pct: 0 }];
            let bal = cap0;
            res.trades.forEach((tr, idx) => {
                bal = Number.isFinite(tr.cumulativeBalance) ? tr.cumulativeBalance : (bal + (Number(tr.pnl) || 0));
                normalizedCurve.push({ x: idx + 1, pct: ((bal - cap0) / cap0) * 100 });
            });
        }

        const strat = res.strategy || {};
        return {
            id: `snap_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            label: String(label || strat.name || 'Corrida').slice(0, 48),
            createdAt: Date.now(),
            strategyId: strat.id || 'cruce_ema',
            strategyName: strat.name || 'Estrategia',
            symbol: res.symbol || (Array.isArray(res.symbols) ? res.symbols.join(', ') : 'BTC-USD'),
            params: JSON.parse(JSON.stringify(strat.params || {})),
            metrics: Object.assign({}, m),
            normalizedCurve
        };
    }

    /**
     * Renderiza la comparación visual normalizada (%) de hasta 4 snapshots sobre canvas HTML5.
     */
    function renderComparisonChart(canvas, snapshots) {
        if (!canvas || typeof canvas.getContext !== 'function') return;
        const list = Array.isArray(snapshots) ? snapshots : [];
        const parent = canvas.parentElement;
        const width = (parent && parent.clientWidth) ? parent.clientWidth : 640;
        const height = (parent && parent.clientHeight) ? parent.clientHeight : 180;
        const dpr = (typeof root.devicePixelRatio === 'number' && root.devicePixelRatio > 0) ? root.devicePixelRatio : 1;

        canvas.width = width * dpr;
        canvas.height = height * dpr;
        if (canvas.style) {
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
        }

        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#131722';
        ctx.fillRect(0, 0, width, height);

        if (list.length === 0) {
            ctx.fillStyle = '#787b86';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Guarda 1 a 4 snapshots para comparar sus curvas de retorno (%) aquí', width / 2, height / 2);
            ctx.restore();
            return;
        }

        const colors = ['#2962ff', '#089981', '#ffb74d', '#e91e63'];
        let minP = 0;
        let maxP = 0;
        list.forEach(s => {
            (s.normalizedCurve || []).forEach(pt => {
                if (pt.pct < minP) minP = pt.pct;
                if (pt.pct > maxP) maxP = pt.pct;
            });
        });
        if (maxP === minP) {
            maxP += 1;
            minP -= 1;
        }
        const padL = 52;
        const padR = 16;
        const padT = 18;
        const padB = 20;
        const plotW = Math.max(40, width - padL - padR);
        const plotH = Math.max(40, height - padT - padB);
        const mapY = (val) => padT + plotH - ((val - minP) / (maxP - minP)) * plotH;

        ctx.strokeStyle = '#2a2e39';
        ctx.lineWidth = 1;
        const y0 = mapY(0);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(padL, y0);
        ctx.lineTo(width - padR, y0);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#787b86';
        ctx.font = '10px monospace';
        ctx.textAlign = 'right';
        [minP, 0, maxP].forEach(v => {
            ctx.fillText(`${v >= 0 ? '+' : ''}${v.toFixed(1)}%`, padL - 6, mapY(v) + 3);
        });

        list.forEach((snap, sIdx) => {
            const curve = snap.normalizedCurve || [];
            if (curve.length === 0) return;
            const len = Math.max(1, curve.length - 1);
            ctx.strokeStyle = colors[sIdx % colors.length];
            ctx.lineWidth = 2;
            ctx.beginPath();
            curve.forEach((pt, idx) => {
                const px = padL + (idx / len) * plotW;
                const py = mapY(pt.pct);
                if (idx === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.stroke();
        });

        ctx.textAlign = 'left';
        let lx = padL + 8;
        list.forEach((snap, sIdx) => {
            ctx.fillStyle = colors[sIdx % colors.length];
            const txt = `● ${snap.label}`;
            ctx.fillText(txt, lx, 12);
            lx += Math.min(180, txt.length * 6.5 + 14);
        });
        ctx.restore();
    }

    /**
     * Construye el perfil de Bot compatible con MT5Emulator a partir de una estrategia validada.
     */
    function buildMt5BotPayload(strat, backtestResult, executionProps, symbol, timeframe) {
        const s = strat || {};
        const res = backtestResult || {};
        const props = executionProps || {};
        const m = res.metrics || {};

        const cleanName = String(s.name || s.id || 'Estrategia Quant').replace(/^[^\w\s([]+\s*/, '').trim();
        const isMulti = !!(res.isMultiAsset || s.multiAsset);
        const symbolsList = isMulti
            ? (Array.isArray(res.symbols) && res.symbols.length > 0 ? res.symbols : (s.symbols || ['BTC-USD', 'ETH-USD']))
            : [symbol || res.symbol || s.symbol || 'BTC-USD'];

        return {
            id: `bt_promo_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            name: `${cleanName} [BT]`,
            enabled: true,
            symbol: symbolsList[0],
            symbols: symbolsList,
            multiAsset: isMulti && symbolsList.length > 1,
            timeframe: timeframe || '1h',
            strategyType: s.strategyType || s.id || 'donchian_breakout',
            magic: s.magic || (8900 + Math.floor(Math.random() * 900)),
            riskMode: props.orderType === 'fixed' ? 'LOTS' : 'PCT',
            riskValue: props.orderType === 'fixed' ? 0.10 : (Math.min(5, Math.max(0.25, Number(props.orderValue) || 1))),
            allocatedCapital: Number(props.initialCapital) || 10000,
            description: `Promovido desde Backtesting (${timeframe || '1h'}) · PF ${(Number(m.profitFactor) || 0).toFixed(2)} · Ret ${(Number(m.returnPct) || 0).toFixed(2)}%`,
            params: JSON.parse(JSON.stringify(s.params || {}))
        };
    }

    const BacktestQuantLab = {
        generateParamRange,
        mapJsParamToRustName,
        getOptimizableParams,
        scoreMetrics,
        runGridSearchJS,
        runWalkForwardAnalysis,
        createSnapshot,
        renderComparisonChart,
        buildMt5BotPayload
    };

    if (typeof root !== 'undefined') {
        root.BacktestQuantLab = BacktestQuantLab;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = BacktestQuantLab;
    }
})(typeof window !== 'undefined' ? window : globalThis);
