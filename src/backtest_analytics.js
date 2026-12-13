/**
 * QuantVisor - Backtest Analytics, Metrics Normalization & Institutional Reports
 * Módulo desacoplado de utilidades puras para normalización de métricas (Rust/JS),
 * simulación Monte Carlo realista (Compuesto % o Fijo $) y exportación Tear Sheet HTML.
 */
(function initBacktestAnalytics(root) {
    'use strict';

    /**
     * Escapa caracteres HTML peligrosos para evitar roturas de markup o inyecciones XSS.
     */
    function escapeHtml(val) {
        return String(val === undefined || val === null ? '' : val)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * Formatea precios adaptando la precisión según la escala del instrumento (Cripto, Forex, Metales).
     */
    function formatPrecio(price) {
        if (price === undefined || price === null || Number.isNaN(Number(price))) return '0.00';
        const num = Number(price);
        const absP = Math.abs(num);
        if (absP === 0) return '0.00';
        if (absP < 0.0001) return num.toFixed(8);
        if (absP < 0.01) return num.toFixed(6);
        if (absP < 20) return num.toFixed(4);
        return num.toFixed(2);
    }

    function readTradePnL(t) {
        if (!t) return 0;
        if (Number.isFinite(t.pnl)) return t.pnl;
        if (Number.isFinite(t.net_pnl)) return t.net_pnl;
        if (Number.isFinite(t.netPnL)) return t.netPnL;
        if (Number.isFinite(t.profit)) return t.profit;
        return 0;
    }

    function readTradeType(t) {
        const raw = String((t && (t.type || t.direction)) || 'LONG').toUpperCase();
        return raw === 'SHORT' ? 'SHORT' : 'LONG';
    }

    /**
     * Unifica el contrato de métricas entre el motor Rust, el simulador JS, KPIs, Blotter y Tear Sheet.
     */
    function normalizeMetrics(rawMetrics, tradesInput, initialCapitalInput, equityCurveInput) {
        const m = (rawMetrics && typeof rawMetrics === 'object') ? rawMetrics : {};
        const trades = Array.isArray(tradesInput) ? tradesInput : [];
        const initialCapital = (Number.isFinite(m.initialCapital) && m.initialCapital > 0)
            ? m.initialCapital
            : ((Number.isFinite(initialCapitalInput) && initialCapitalInput > 0) ? initialCapitalInput : 10000);

        const totalTrades = trades.length;
        let grossProfit = 0;
        let grossLoss = 0;
        let winningTrades = 0;
        let losingTrades = 0;
        let totalCommission = 0;

        let longTrades = 0;
        let longWins = 0;
        let longPnL = 0;
        let shortTrades = 0;
        let shortWins = 0;
        let shortPnL = 0;

        let curWinStreak = 0;
        let maxWinStreak = 0;
        let curLossStreak = 0;
        let maxLossStreak = 0;

        const returnsArray = [];
        let runningBalance = initialCapital;
        let peakBalance = initialCapital;
        let fallbackMaxDDUSD = 0;
        let fallbackMaxDDPct = 0;

        for (let i = 0; i < trades.length; i++) {
            const t = trades[i];
            const pnl = readTradePnL(t);
            const comm = Number.isFinite(t && t.commission) ? t.commission : 0;
            const sizeUSD = (t && Number.isFinite(t.sizeUSD) && t.sizeUSD > 0)
                ? t.sizeUSD
                : ((t && Number.isFinite(t.qty || t.contracts) && Number.isFinite(t.entry_price || t.entryPrice))
                    ? Math.abs((t.qty || t.contracts) * (t.entry_price || t.entryPrice))
                    : 0);
            const retPct = (t && Number.isFinite(t.returnPct))
                ? t.returnPct
                : ((t && Number.isFinite(t.pnl_pct))
                    ? t.pnl_pct
                    : (sizeUSD > 0 ? (pnl / sizeUSD) * 100 : 0));

            totalCommission += comm;
            returnsArray.push(Number.isFinite(retPct) ? retPct : 0);

            if (readTradeType(t) === 'LONG') {
                longTrades++;
                longPnL += pnl;
                if (pnl > 0) longWins++;
            } else {
                shortTrades++;
                shortPnL += pnl;
                if (pnl > 0) shortWins++;
            }

            if (pnl > 0) {
                grossProfit += pnl;
                winningTrades++;
                curWinStreak++;
                curLossStreak = 0;
                if (curWinStreak > maxWinStreak) maxWinStreak = curWinStreak;
            } else if (pnl < 0) {
                grossLoss += Math.abs(pnl);
                losingTrades++;
                curLossStreak++;
                curWinStreak = 0;
                if (curLossStreak > maxLossStreak) maxLossStreak = curLossStreak;
            }

            runningBalance = (t && Number.isFinite(t.cumulativeBalance))
                ? t.cumulativeBalance
                : ((t && Number.isFinite(t.balance_after)) ? t.balance_after : (runningBalance + pnl));
            if (runningBalance > peakBalance) peakBalance = runningBalance;
            const dd = Math.max(0, peakBalance - runningBalance);
            const ddPct = peakBalance > 0 ? (dd / peakBalance) * 100 : 0;
            if (dd > fallbackMaxDDUSD) fallbackMaxDDUSD = dd;
            if (ddPct > fallbackMaxDDPct) fallbackMaxDDPct = ddPct;
        }

        if (Array.isArray(equityCurveInput) && equityCurveInput.length > 0) {
            let eqPeak = initialCapital;
            let eqDDUSD = 0;
            let eqDDPct = 0;
            for (let i = 0; i < equityCurveInput.length; i++) {
                const pt = equityCurveInput[i];
                const eq = Number.isFinite(pt && pt.equity) ? pt.equity : initialCapital;
                if (eq > eqPeak) eqPeak = eq;
                const d = Math.max(0, eqPeak - eq);
                const dp = Number.isFinite(pt && pt.drawdown_pct)
                    ? Math.max(0, pt.drawdown_pct)
                    : (eqPeak > 0 ? (d / eqPeak) * 100 : 0);
                if (d > eqDDUSD) eqDDUSD = d;
                if (dp > eqDDPct) eqDDPct = dp;
            }
            if (eqDDUSD > fallbackMaxDDUSD) fallbackMaxDDUSD = eqDDUSD;
            if (eqDDPct > fallbackMaxDDPct) fallbackMaxDDPct = eqDDPct;
        }

        const rawNet = Number.isFinite(m.netProfit) ? m.netProfit : (Number.isFinite(m.net_profit) ? m.net_profit : null);
        const netProfit = rawNet !== null ? rawNet : (totalTrades > 0 ? (runningBalance - initialCapital) : 0);
        const finalCapital = Number.isFinite(m.finalCapital) ? m.finalCapital : (initialCapital + netProfit);
        const returnPct = Number.isFinite(m.returnPct)
            ? m.returnPct
            : (Number.isFinite(m.return_pct) ? m.return_pct : (initialCapital > 0 ? (netProfit / initialCapital) * 100 : 0));

        const finalTotalTrades = Number.isFinite(m.totalTrades)
            ? m.totalTrades
            : (Number.isFinite(m.total_trades) ? m.total_trades : totalTrades);
        const finalWinTrades = Number.isFinite(m.winningTrades)
            ? m.winningTrades
            : (Number.isFinite(m.win_trades) ? m.win_trades : winningTrades);
        const finalLossTrades = Number.isFinite(m.losingTrades)
            ? m.losingTrades
            : (Number.isFinite(m.loss_trades) ? m.loss_trades : losingTrades);

        const winRate = Number.isFinite(m.winRate)
            ? m.winRate
            : (Number.isFinite(m.win_rate) ? m.win_rate : (finalTotalTrades > 0 ? (finalWinTrades / finalTotalTrades) * 100 : 0));

        const rawPF = Number.isFinite(m.profitFactor) ? m.profitFactor : (Number.isFinite(m.profit_factor) ? m.profit_factor : null);
        const profitFactor = rawPF !== null
            ? rawPF
            : (grossLoss > 0 ? (grossProfit / grossLoss) : (grossProfit > 0 ? 99.99 : 0));

        const maxDrawdownUSD = Number.isFinite(m.maxDrawdownUSD)
            ? m.maxDrawdownUSD
            : (Number.isFinite(m.max_drawdown) ? m.max_drawdown : (Number.isFinite(m.maxDrawdown) ? m.maxDrawdown : fallbackMaxDDUSD));
        const maxDrawdownPct = Number.isFinite(m.maxDrawdownPct)
            ? m.maxDrawdownPct
            : (Number.isFinite(m.max_drawdown_pct) ? m.max_drawdown_pct : fallbackMaxDDPct);

        const avgTrade = Number.isFinite(m.avgTrade)
            ? m.avgTrade
            : (Number.isFinite(m.avg_trade) ? m.avg_trade : (finalTotalTrades > 0 ? netProfit / finalTotalTrades : 0));
        const rawAvgWin = Number.isFinite(m.avgWin) ? m.avgWin : (Number.isFinite(m.avg_win) ? m.avg_win : null);
        const avgWin = rawAvgWin !== null ? Math.abs(rawAvgWin) : (finalWinTrades > 0 ? grossProfit / finalWinTrades : 0);

        const rawAvgLoss = Number.isFinite(m.avgLoss) ? m.avgLoss : (Number.isFinite(m.avg_loss) ? m.avg_loss : null);
        const avgLoss = rawAvgLoss !== null ? Math.abs(rawAvgLoss) : (finalLossTrades > 0 ? grossLoss / finalLossTrades : 0);

        const riskReward = avgLoss > 0 ? (avgWin / avgLoss) : (Number.isFinite(m.riskReward) ? m.riskReward : 0);
        const recoveryFactor = Number.isFinite(m.recoveryFactor)
            ? m.recoveryFactor
            : (maxDrawdownUSD > 0 ? (netProfit / maxDrawdownUSD) : (netProfit > 0 ? 99.99 : 0));

        let computedSharpe = 0;
        let computedSortino = 0;
        if (returnsArray.length > 1) {
            const n = returnsArray.length;
            const meanReturn = returnsArray.reduce((a, b) => a + b, 0) / n;
            const variance = returnsArray.reduce((a, b) => a + Math.pow(b - meanReturn, 2), 0) / (n - 1);
            const stdDev = Math.sqrt(variance);
            let annualFactor = Math.sqrt(252);
            const firstEntry = trades[0] && (trades[0].entryTime || trades[0].entry_time);
            const lastExit = trades[n - 1] && (trades[n - 1].exitTime || trades[n - 1].exit_time);
            if (firstEntry && lastExit) {
                const startT = typeof firstEntry === 'string' ? Date.parse(firstEntry) / 1000 : Number(firstEntry);
                const endT = typeof lastExit === 'string' ? Date.parse(lastExit) / 1000 : Number(lastExit);
                const diffDays = Math.abs(endT - startT) / 86400;
                if (diffDays > 0) {
                    const tpy = (n / diffDays) * 252;
                    if (tpy > 0) annualFactor = Math.sqrt(tpy);
                }
            }
            computedSharpe = (stdDev === 0 || !Number.isFinite(stdDev)) ? (meanReturn > 0 ? 9.99 : 0) : (meanReturn / stdDev) * annualFactor;
            const dVar = returnsArray.reduce((a, r) => a + Math.pow(Math.min(0, r), 2), 0) / (n - 1);
            const dStd = Math.sqrt(dVar);
            computedSortino = (dStd === 0 || !Number.isFinite(dStd)) ? (meanReturn > 0 ? 9.99 : 0) : (meanReturn / dStd) * annualFactor;
        }

        const sharpe = Number.isFinite(m.sharpe) ? m.sharpe : (Number.isFinite(m.sharpeRatio) ? m.sharpeRatio : (Number.isFinite(m.sharpe_ratio) ? m.sharpe_ratio : computedSharpe));
        const sortino = Number.isFinite(m.sortino) ? m.sortino : (Number.isFinite(m.sortinoRatio) ? m.sortinoRatio : (Number.isFinite(m.sortino_ratio) ? m.sortino_ratio : computedSortino));

        const finalMaxWinStreak = Number.isFinite(m.maxWinStreak) ? m.maxWinStreak : maxWinStreak;
        const finalMaxLossStreak = Number.isFinite(m.maxLossStreak) ? m.maxLossStreak : (Number.isFinite(m.max_consecutive_losses) ? m.max_consecutive_losses : maxLossStreak);

        return {
            initialCapital,
            finalCapital,
            netProfit,
            returnPct,
            profitFactor,
            winRate,
            totalTrades: finalTotalTrades,
            winningTrades: finalWinTrades,
            losingTrades: finalLossTrades,
            winTrades: finalWinTrades,
            lossTrades: finalLossTrades,
            grossProfit: Number.isFinite(m.grossProfit) ? m.grossProfit : grossProfit,
            grossLoss: Number.isFinite(m.grossLoss) ? Math.abs(m.grossLoss) : grossLoss,
            maxDrawdownUSD,
            maxDrawdownPct,
            maxDrawdown: maxDrawdownUSD,
            sharpe,
            sortino,
            sharpeRatio: sharpe,
            sortinoRatio: sortino,
            avgTrade,
            expectancy: Number.isFinite(m.expectancy) ? m.expectancy : avgTrade,
            avgWin,
            avgLoss,
            riskReward,
            riskRewardRatio: riskReward,
            recoveryFactor,
            maxWinStreak: finalMaxWinStreak,
            maxLossStreak: finalMaxLossStreak,
            longTrades: Number.isFinite(m.longTrades) ? m.longTrades : longTrades,
            longWins: Number.isFinite(m.longWins) ? m.longWins : longWins,
            longWinRate: Number.isFinite(m.longWinRate) ? m.longWinRate : (longTrades > 0 ? (longWins / longTrades) * 100 : 0),
            longPnL: Number.isFinite(m.longPnL) ? m.longPnL : longPnL,
            shortTrades: Number.isFinite(m.shortTrades) ? m.shortTrades : shortTrades,
            shortWins: Number.isFinite(m.shortWins) ? m.shortWins : shortWins,
            shortWinRate: Number.isFinite(m.shortWinRate) ? m.shortWinRate : (shortTrades > 0 ? (shortWins / shortTrades) * 100 : 0),
            shortPnL: Number.isFinite(m.shortPnL) ? m.shortPnL : shortPnL,
            totalCommission: Number.isFinite(m.totalCommission) ? m.totalCommission : totalCommission
        };
    }

    /**
     * Ejecuta simulación Monte Carlo bootstrap respetando stop-out en límite de ruina y retorno compuesto/fijo.
     */
    function runMonteCarloSimulation(trades, opts) {
        const list = Array.isArray(trades) ? trades : [];
        const cfg = (opts && typeof opts === 'object') ? opts : {};
        const numIterations = Math.max(10, Math.min(10000, parseInt(cfg.numIterations, 10) || 1000));
        const ruinLimitPct = Number.isFinite(cfg.ruinLimitPct) && cfg.ruinLimitPct > 0 ? cfg.ruinLimitPct : 10.0;
        const targetGoalPct = Number.isFinite(cfg.targetGoalPct) && cfg.targetGoalPct > 0 ? cfg.targetGoalPct : 10.0;
        const initialCapital = Number.isFinite(cfg.initialCapital) && cfg.initialCapital > 0 ? cfg.initialCapital : 10000;
        const mode = cfg.mode === 'fixed' ? 'fixed' : 'percent';

        const ruinCapitalThreshold = initialCapital * (1 - ruinLimitPct / 100);
        const targetCapitalThreshold = initialCapital * (1 + targetGoalPct / 100);
        const nSteps = list.length;

        const samples = [];
        let runningCap = initialCapital;
        for (let i = 0; i < nSteps; i++) {
            const t = list[i];
            const pnl = readTradePnL(t);
            if (mode === 'fixed') {
                samples.push(pnl);
            } else {
                const balBefore = (t && Number.isFinite(t.cumulativeBalance))
                    ? Math.max(1, t.cumulativeBalance - pnl)
                    : Math.max(1, runningCap);
                runningCap += pnl;
                const eqReturn = Math.max(-0.99, pnl / balBefore);
                samples.push(eqReturn);
            }
        }

        const allPaths = [];
        const finalEquities = [];
        const maxDrawdowns = [];
        const stepEquities = Array.from({ length: nSteps + 1 }, () => []);
        let hitRuinCount = 0;
        let hitTargetCount = 0;

        for (let iter = 0; iter < numIterations; iter++) {
            let currentEquity = initialCapital;
            let peakEquity = initialCapital;
            let maxDD = 0;
            let stoppedOut = false;
            let hitRuin = false;
            let hitTarget = false;

            const path = [currentEquity];
            stepEquities[0].push(currentEquity);

            for (let s = 0; s < nSteps; s++) {
                if (!stoppedOut) {
                    const randIdx = Math.floor(Math.random() * nSteps);
                    const sample = samples[randIdx];
                    if (mode === 'fixed') {
                        currentEquity = Math.max(0, currentEquity + sample);
                    } else {
                        currentEquity = Math.max(0, currentEquity * (1 + sample));
                    }

                    if (currentEquity > peakEquity) peakEquity = currentEquity;
                    const dd = peakEquity > 0 ? ((peakEquity - currentEquity) / peakEquity) * 100 : 0;
                    if (dd > maxDD) maxDD = dd;

                    if (currentEquity <= ruinCapitalThreshold) {
                        hitRuin = true;
                        stoppedOut = true;
                    } else if (!hitRuin && currentEquity >= targetCapitalThreshold) {
                        hitTarget = true;
                    }
                }

                path.push(currentEquity);
                stepEquities[s + 1].push(currentEquity);
            }

            if (hitRuin) {
                hitTarget = false;
                hitRuinCount++;
            } else if (hitTarget) {
                hitTargetCount++;
            }

            finalEquities.push(currentEquity);
            maxDrawdowns.push(maxDD);
            if (iter < 80) allPaths.push(path);
        }

        finalEquities.sort((a, b) => a - b);
        maxDrawdowns.sort((a, b) => a - b);

        const getPercentile = (arr, p) => {
            if (!arr.length) return initialCapital;
            const idx = Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * (p / 100))));
            return arr[idx];
        };

        const p5Curve = [];
        const p25Curve = [];
        const p50Curve = [];
        const p75Curve = [];
        const p95Curve = [];

        for (let s = 0; s <= nSteps; s++) {
            const col = stepEquities[s].sort((a, b) => a - b);
            p5Curve.push(getPercentile(col, 5));
            p25Curve.push(getPercentile(col, 25));
            p50Curve.push(getPercentile(col, 50));
            p75Curve.push(getPercentile(col, 75));
            p95Curve.push(getPercentile(col, 95));
        }

        return {
            mode,
            numIterations,
            initialCapital,
            ruinCapitalThreshold,
            targetCapitalThreshold,
            nSteps,
            allPaths,
            p5Final: getPercentile(finalEquities, 5),
            p50Final: getPercentile(finalEquities, 50),
            p95Final: getPercentile(finalEquities, 95),
            maxDD95: getPercentile(maxDrawdowns, 95),
            riskOfRuinPct: (hitRuinCount / numIterations) * 100,
            passTargetPct: (hitTargetCount / numIterations) * 100,
            p5Curve,
            p25Curve,
            p50Curve,
            p75Curve,
            p95Curve
        };
    }

    /**
     * Construye el documento HTML autónomo (Tear Sheet) usando métricas normalizadas y escape XSS.
     */
    function buildTearSheetHTML(result, executionProps) {
        const stratName = escapeHtml((result && result.strategy && result.strategy.name) || 'Estrategia Cuantitativa');
        const symbol = escapeHtml((result && result.symbol) || (result && result.symbols ? result.symbols.join(', ') : 'MULTI'));
        const trades = (result && Array.isArray(result.trades)) ? result.trades : [];
        const initialCap = (executionProps && executionProps.initialCapital) || 10000;
        const m = normalizeMetrics(result ? result.metrics : null, trades, initialCap, result ? (result.rustEquityCurve || result.equityCurve) : null);

        let runningCap = m.initialCapital;
        const equityPoints = [{ x: 0, y: runningCap }];
        for (let i = 0; i < trades.length; i++) {
            const pnl = readTradePnL(trades[i]);
            runningCap = Number.isFinite(trades[i].cumulativeBalance) ? trades[i].cumulativeBalance : (runningCap + pnl);
            equityPoints.push({ x: i + 1, y: runningCap });
        }

        const svgWidth = 800;
        const svgHeight = 220;
        const minE = Math.min(...equityPoints.map(p => p.y));
        const maxE = Math.max(...equityPoints.map(p => p.y));
        const eRange = (maxE - minE) || 1;
        const ptsPolyline = equityPoints.map(p => {
            const x = 40 + (p.x / equityPoints.length) * (svgWidth - 60);
            const y = svgHeight - 20 - ((p.y - minE) / eRange) * (svgHeight - 40);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');

        const tradesRows = trades.slice(0, 200).map((t, idx) => {
            const pnlVal = readTradePnL(t);
            const isLong = readTradeType(t) === 'LONG';
            const symCell = escapeHtml((t && t.symbol) || symbol);
            const entryTimeVal = t && (t.entryTime || t.entry_time);
            const entryStr = entryTimeVal ? new Date(entryTimeVal * 1000).toISOString().replace('T', ' ').slice(0, 16) : '-';
            return `
            <tr>
                <td>${idx + 1}</td>
                <td><span class="badge ${isLong ? 'buy' : 'sell'}">${isLong ? 'LONG' : 'SHORT'}</span></td>
                <td>${symCell}</td>
                <td>${escapeHtml(entryStr)}</td>
                <td>${formatPrecio(t.entryPrice !== undefined ? t.entryPrice : t.entry_price)}</td>
                <td>${formatPrecio(t.exitPrice !== undefined ? t.exitPrice : t.exit_price)}</td>
                <td style="font-weight:bold; color:${pnlVal >= 0 ? '#089981' : '#f23645'};">
                    ${pnlVal >= 0 ? '+' : ''}$${pnlVal.toFixed(2)}
                </td>
            </tr>`;
        }).join('');

        return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>QuantVisor Tear Sheet - ${stratName}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace; background: #0e1117; color: #d1d4dc; margin: 0; padding: 24px; }
        .sheet-container { max-width: 1000px; margin: 0 auto; background: #131722; border: 1px solid #2a2e39; border-radius: 8px; padding: 28px; box-shadow: 0 12px 40px rgba(0,0,0,0.6); }
        .sheet-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2962ff; padding-bottom: 16px; margin-bottom: 20px; }
        .sheet-title h1 { margin: 0; font-size: 22px; color: #fff; }
        .sheet-title p { margin: 4px 0 0; font-size: 13px; color: #787b86; }
        .btn-print { background: #2962ff; color: #fff; border: none; padding: 8px 16px; border-radius: 4px; font-weight: bold; cursor: pointer; }
        .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 24px; }
        .kpi-card { background: #181c27; border: 1px solid #2a2e39; border-radius: 6px; padding: 12px 14px; }
        .kpi-title { font-size: 11px; text-transform: uppercase; color: #787b86; margin-bottom: 4px; }
        .kpi-val { font-size: 18px; font-weight: bold; font-family: monospace; color: #fff; }
        .chart-box { background: #181c27; border: 1px solid #2a2e39; border-radius: 6px; padding: 16px; margin-bottom: 24px; }
        .chart-title { font-size: 13px; font-weight: bold; color: #fff; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; font-family: monospace; }
        th, td { padding: 8px 10px; text-align: left; border-bottom: 1px solid #2a2e39; }
        th { background: #1c2130; color: #787b86; font-size: 10px; text-transform: uppercase; }
        .badge { padding: 2px 6px; border-radius: 3px; font-size: 9px; font-weight: bold; }
        .badge.buy { background: rgba(8,153,129,0.2); color: #089981; }
        .badge.sell { background: rgba(242,54,69,0.2); color: #f23645; }
        @media print {
            body { background: #fff; color: #000; padding: 0; }
            .sheet-container { border: none; box-shadow: none; padding: 0; }
            .btn-print { display: none; }
            .kpi-card, .chart-box { border: 1px solid #ccc; background: #fafafa; }
            .kpi-val, .sheet-title h1, .chart-title { color: #000; }
        }
    </style>
</head>
<body>
    <div class="sheet-container">
        <div class="sheet-header">
            <div class="sheet-title">
                <h1>QuantVisor Institutional Tear Sheet</h1>
                <p>Estrategia: <strong>${stratName}</strong> | Símbolo: <strong>${symbol}</strong> | Generado: ${escapeHtml(new Date().toISOString().replace('T', ' ').slice(0, 19))} UTC</p>
            </div>
            <button class="btn-print" onclick="window.print()">Imprimir / Guardar PDF</button>
        </div>
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-title">Ganancia Neta</div>
                <div class="kpi-val" style="color: ${m.netProfit >= 0 ? '#089981' : '#f23645'};">${m.netProfit >= 0 ? '+' : ''}$${m.netProfit.toFixed(2)} (${m.returnPct.toFixed(2)}%)</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-title">Profit Factor</div>
                <div class="kpi-val">${m.profitFactor.toFixed(2)}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-title">Sharpe Ratio</div>
                <div class="kpi-val">${m.sharpeRatio.toFixed(2)}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-title">Sortino Ratio</div>
                <div class="kpi-val">${m.sortinoRatio.toFixed(2)}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-title">Max Drawdown</div>
                <div class="kpi-val" style="color: #f23645;">-${m.maxDrawdownPct.toFixed(2)}% ($${m.maxDrawdownUSD.toFixed(2)})</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-title">Win Rate</div>
                <div class="kpi-val">${m.winRate.toFixed(1)}% (${m.winningTrades}/${m.totalTrades})</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-title">Expectancy</div>
                <div class="kpi-val">$${m.expectancy.toFixed(2)}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-title">Ratio R:R</div>
                <div class="kpi-val">1 : ${m.riskReward.toFixed(2)}</div>
            </div>
        </div>
        <div class="chart-box">
            <div class="chart-title">Curva de Capital (Cumulative Equity)</div>
            <svg viewBox="0 0 ${svgWidth} ${svgHeight}" style="width: 100%; height: auto; display: block;">
                <polyline fill="none" stroke="#2962ff" stroke-width="2.5" points="${ptsPolyline}" />
            </svg>
        </div>
        <div class="chart-box">
            <div class="chart-title">Trade Blotter (Primeras ${Math.min(200, trades.length)} Operaciones)</div>
            <table>
                <thead>
                    <tr><th>#</th><th>Tipo</th><th>Símbolo</th><th>Fecha Entrada</th><th>Precio Entrada</th><th>Precio Salida</th><th>PnL ($)</th></tr>
                </thead>
                <tbody>${tradesRows}</tbody>
            </table>
        </div>
    </div>
</body>
</html>`;
    }

    /**
     * Filtra velas por ventana relativa a la última vela disponible ('all', '1m', '3m', '6m', '1y').
     */
    function filterCandlesByRange(candles, rangePreset) {
        if (!Array.isArray(candles) || candles.length < 2) return candles || [];
        const daysMap = { '1m': 30, '3m': 90, '6m': 180, '1y': 365 };
        const days = daysMap[String(rangePreset || 'all').toLowerCase()];
        if (!days) return candles;

        const normSec = (t) => {
            const n = Number(t);
            if (!Number.isFinite(n)) return 0;
            return n > 10000000000 ? Math.floor(n / 1000) : n;
        };
        const lastSec = normSec(candles[candles.length - 1].time);
        const cutoffSec = lastSec - days * 86400;
        const filtered = candles.filter(c => normSec(c && c.time) >= cutoffSec);
        return filtered.length > 0 ? filtered : candles.slice();
    }

    /**
     * Calcula la curva Benchmark Buy & Hold normalizada al capital inicial.
     */
    function computeBuyAndHoldSeries(candles, initialCapital) {
        const cap0 = Number.isFinite(initialCapital) && initialCapital > 0 ? initialCapital : 10000;
        if (!Array.isArray(candles) || candles.length === 0) {
            return { points: [], finalEquity: cap0, returnPct: 0, maxDrawdownPct: 0 };
        }
        const firstClose = Number(candles[0].close);
        if (!Number.isFinite(firstClose) || firstClose <= 0) {
            return { points: [], finalEquity: cap0, returnPct: 0, maxDrawdownPct: 0 };
        }

        const points = [];
        let peak = cap0;
        let maxDDPct = 0;
        let lastT = -Infinity;
        let finalEq = cap0;

        for (let i = 0; i < candles.length; i++) {
            const c = candles[i];
            const close = Number(c && c.close);
            let t = Number(c && c.time);
            if (!Number.isFinite(close) || close <= 0) continue;
            if (!Number.isFinite(t)) t = lastT === -Infinity ? 0 : lastT + 1;
            if (t <= lastT) t = lastT + 1;
            lastT = t;

            const eq = (close / firstClose) * cap0;
            finalEq = eq;
            if (eq > peak) peak = eq;
            const ddPct = peak > 0 ? ((peak - eq) / peak) * 100 : 0;
            if (ddPct > maxDDPct) maxDDPct = ddPct;
            points.push({ time: t, value: eq });
        }

        const returnPct = cap0 > 0 ? ((finalEq - cap0) / cap0) * 100 : 0;
        return { points, finalEquity: finalEq, returnPct, maxDrawdownPct: maxDDPct };
    }

    /**
     * Evalúa consistencia dividendo en muestra In-Sample (IS) y Out-of-Sample (OOS).
     */
    function computeInSampleOutOfSampleSplit(trades, candles, initialCapital, splitPct) {
        const cap0 = Number.isFinite(initialCapital) && initialCapital > 0 ? initialCapital : 10000;
        const pct = Math.max(50, Math.min(90, Number(splitPct) || 70));
        const list = Array.isArray(trades) ? trades : [];
        const bars = Array.isArray(candles) ? candles : [];

        if (bars.length < 10) {
            return {
                splitPct: pct,
                splitTime: null,
                isCandlesCount: bars.length,
                oosCandlesCount: 0,
                isMetrics: normalizeMetrics(null, [], cap0, null),
                oosMetrics: normalizeMetrics(null, [], cap0, null),
                verdict: 'INSUFICIENTE',
                verdictLabel: 'Datos insuficientes para división IS/OOS'
            };
        }

        const splitIdx = Math.max(1, Math.min(bars.length - 1, Math.floor(bars.length * (pct / 100))));
        const splitTime = Number(bars[splitIdx].time);
        const isTrades = [];
        const oosTrades = [];

        for (let i = 0; i < list.length; i++) {
            const tr = list[i];
            const xt = Number((tr && (tr.exitTime !== undefined ? tr.exitTime : tr.exit_time)) || 0);
            if (xt <= splitTime) isTrades.push(tr);
            else oosTrades.push(tr);
        }

        const isMetrics = normalizeMetrics(null, isTrades, cap0, null);
        const oosMetrics = normalizeMetrics(null, oosTrades, cap0, null);

        let verdict = 'INSUFICIENTE';
        let verdictLabel = 'Muestra insuficiente (<2 trades por tramo)';
        if (isTrades.length >= 2 && oosTrades.length >= 2) {
            if (isMetrics.netProfit > 0 && oosMetrics.netProfit > 0 && oosMetrics.profitFactor >= Math.max(1.0, isMetrics.profitFactor * 0.65)) {
                verdict = 'ROBUSTA';
                verdictLabel = 'Consistencia sólida fuera de muestra';
            } else if (oosMetrics.netProfit > 0) {
                verdict = 'ESTABLE';
                verdictLabel = 'Rentable en OOS con degradación moderada';
            } else {
                verdict = 'SOBREAJUSTADA';
                verdictLabel = 'Degradación significativa en OOS (riesgo de overfitting)';
            }
        }

        return {
            splitPct: pct,
            splitTime,
            isCandlesCount: splitIdx,
            oosCandlesCount: bars.length - splitIdx,
            isMetrics,
            oosMetrics,
            verdict,
            verdictLabel
        };
    }

    function lowerBoundCandleIndex(candles, targetTime) {
        let lo = 0;
        let hi = candles.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (Number(candles[mid].time) < targetTime) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }

    /**
     * Calcula KPIs institucionales avanzados: Calmar, SQN, Expectancy R, Alpha y MAE/MFE promedio.
     */
    function computeAdvancedMetrics(trades, candles, baseMetrics, initialCapital, candlesBySymbol) {
        const list = Array.isArray(trades) ? trades : [];
        const bars = Array.isArray(candles) ? candles : [];
        const cap0 = Number.isFinite(initialCapital) && initialCapital > 0 ? initialCapital : 10000;
        const m = normalizeMetrics(baseMetrics, list, cap0, null);

        const bh = computeBuyAndHoldSeries(bars, cap0);
        const alphaPct = m.returnPct - bh.returnPct;

        let sqn = 0;
        if (list.length >= 2) {
            const pnls = list.map(readTradePnL);
            const n = pnls.length;
            const mean = pnls.reduce((a, b) => a + b, 0) / n;
            const variance = pnls.reduce((a, p) => a + Math.pow(p - mean, 2), 0) / (n - 1);
            const std = Math.sqrt(variance);
            if (std > 1e-9 && Number.isFinite(std)) {
                sqn = Math.sqrt(Math.min(100, n)) * (mean / std);
            }
        }

        let spanDays = 0;
        if (bars.length >= 2) {
            const t0 = Number(bars[0].time);
            const t1 = Number(bars[bars.length - 1].time);
            if (Number.isFinite(t0) && Number.isFinite(t1) && t1 > t0) {
                spanDays = (t1 - t0) / 86400;
            }
        }
        const annualRetPct = spanDays >= 30 ? (m.returnPct * (365 / spanDays)) : m.returnPct;
        const calmarRatio = m.maxDrawdownPct > 0.01
            ? (annualRetPct / m.maxDrawdownPct)
            : (annualRetPct > 0 ? 99.99 : 0);

        const expectancyR = m.avgLoss > 0 ? (m.avgTrade / m.avgLoss) : 0;

        let totalMaePct = 0;
        let totalMfePct = 0;
        let excursionCount = 0;
        let totalDurHrs = 0;
        let durCount = 0;

        for (let i = 0; i < list.length; i++) {
            const tr = list[i];
            const eTime = Number(tr && (tr.entryTime !== undefined ? tr.entryTime : tr.entry_time));
            const xTime = Number(tr && (tr.exitTime !== undefined ? tr.exitTime : tr.exit_time));
            const ePrice = Number(tr && (tr.entryPrice !== undefined ? tr.entryPrice : tr.entry_price));
            if (Number.isFinite(eTime) && Number.isFinite(xTime) && xTime >= eTime) {
                totalDurHrs += (xTime - eTime) / 3600;
                durCount++;
            }
            const targetBars = (candlesBySymbol && tr && tr.symbol && Array.isArray(candlesBySymbol[tr.symbol]))
                ? candlesBySymbol[tr.symbol]
                : ((!candlesBySymbol || !tr || !tr.symbol) ? bars : null);
            if (targetBars && targetBars.length > 0 && Number.isFinite(eTime) && Number.isFinite(xTime) && Number.isFinite(ePrice) && ePrice > 0) {
                let idx = lowerBoundCandleIndex(targetBars, eTime);
                let hiMax = -Infinity;
                let loMin = Infinity;
                while (idx < targetBars.length && Number(targetBars[idx].time) <= xTime) {
                    const bar = targetBars[idx];
                    if (Number.isFinite(bar.high) && bar.high > hiMax) hiMax = bar.high;
                    if (Number.isFinite(bar.low) && bar.low < loMin) loMin = bar.low;
                    idx++;
                }
                if (hiMax !== -Infinity && loMin !== Infinity) {
                    const isLong = readTradeType(tr) === 'LONG';
                    const mae = isLong ? ((ePrice - loMin) / ePrice) * 100 : ((hiMax - ePrice) / ePrice) * 100;
                    const mfe = isLong ? ((hiMax - ePrice) / ePrice) * 100 : ((ePrice - loMin) / ePrice) * 100;
                    totalMaePct += Math.max(0, mae);
                    totalMfePct += Math.max(0, mfe);
                    excursionCount++;
                }
            }
        }

        return {
            calmarRatio,
            sqn,
            expectancyR,
            buyAndHoldReturnPct: bh.returnPct,
            alphaPct,
            avgMaePct: excursionCount > 0 ? (totalMaePct / excursionCount) : 0,
            avgMfePct: excursionCount > 0 ? (totalMfePct / excursionCount) : 0,
            avgDurationHours: durCount > 0 ? (totalDurHrs / durCount) : 0
        };
    }

    /**
     * Agrupa operaciones cerradas en una matriz año x mes (Ene–Dic + YTD %) en UTC.
     */
    function computeMonthlyReturnsMatrix(trades, initialCapital) {
        const cap0 = Number.isFinite(initialCapital) && initialCapital > 0 ? initialCapital : 10000;
        const list = Array.isArray(trades)
            ? [...trades].sort((a, b) => Number(a.exitTime || a.exit_time || 0) - Number(b.exitTime || b.exit_time || 0))
            : [];

        const yearMap = new Map();
        let runningBalance = cap0;
        let monthCount = 0;

        for (let i = 0; i < list.length; i++) {
            const tr = list[i];
            const xtRaw = Number(tr && (tr.exitTime !== undefined ? tr.exitTime : tr.exit_time));
            if (!Number.isFinite(xtRaw) || xtRaw <= 0) continue;
            const xtSec = xtRaw > 10000000000 ? Math.floor(xtRaw / 1000) : xtRaw;
            const d = new Date(xtSec * 1000);
            const yr = d.getUTCFullYear();
            const mo = d.getUTCMonth();
            const pnl = readTradePnL(tr);

            if (!yearMap.has(yr)) {
                yearMap.set(yr, {
                    year: yr,
                    startBal: Math.max(1, runningBalance),
                    pnlSum: 0,
                    months: Array.from({ length: 12 }, () => null)
                });
            }
            const yEntry = yearMap.get(yr);
            if (!yEntry.months[mo]) {
                yEntry.months[mo] = { startBal: Math.max(1, runningBalance), pnlSum: 0, trades: 0 };
                monthCount++;
            }
            yEntry.months[mo].pnlSum += pnl;
            yEntry.months[mo].trades++;
            yEntry.pnlSum += pnl;

            runningBalance = Number.isFinite(tr.cumulativeBalance)
                ? tr.cumulativeBalance
                : (Number.isFinite(tr.balance_after) ? tr.balance_after : (runningBalance + pnl));
        }

        const years = Array.from(yearMap.values())
            .sort((a, b) => a.year - b.year)
            .map((y) => ({
                year: y.year,
                ytdPnL: y.pnlSum,
                ytdPct: y.startBal > 0 ? (y.pnlSum / y.startBal) * 100 : 0,
                months: y.months.map((m) => (m ? (m.startBal > 0 ? (m.pnlSum / m.startBal) * 100 : 0) : null))
            }));

        return { years, totalMonths: monthCount };
    }

    const BacktestAnalytics = {
        escapeHtml,
        formatPrecio,
        normalizeMetrics,
        runMonteCarloSimulation,
        buildTearSheetHTML,
        filterCandlesByRange,
        computeBuyAndHoldSeries,
        computeInSampleOutOfSampleSplit,
        computeAdvancedMetrics,
        computeMonthlyReturnsMatrix
    };

    if (typeof root !== 'undefined') {
        root.BacktestAnalytics = BacktestAnalytics;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = BacktestAnalytics;
    }
})(typeof window !== 'undefined' ? window : globalThis);
