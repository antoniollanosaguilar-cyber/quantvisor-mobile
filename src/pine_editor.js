/**
 * Editor de Código Pine Script v5 & Motor de Validación e Integración Visual
 */

window.PineEditor = class PineEditor {
    constructor() {
        this.initUI();
    }

    initUI() {
        const btnOpen = document.getElementById('btn-pine-modal-open');
        const modalPine = document.getElementById('pine-editor-modal');
        const btnClosePine = document.getElementById('modal-pine-close');
        const btnApplyPine = document.getElementById('btn-modal-apply-pine');
        const btnSavePine = document.getElementById('btn-modal-save-pine');
        const codeEditor = document.getElementById('pine-code-editor');
        const nameInput = document.getElementById('pine-indicator-name');

        const btnBacktestPine = document.getElementById('btn-modal-backtest');
        const modalBacktest = document.getElementById('backtest-modal');
        const btnCloseBacktest = document.getElementById('modal-backtest-close');

        if (btnOpen && modalPine) {
            btnOpen.onclick = () => { modalPine.style.display = 'flex'; };
        }
        if (btnClosePine && modalPine) {
            btnClosePine.onclick = () => { modalPine.style.display = 'none'; };
        }

        if (btnApplyPine) {
            btnApplyPine.onclick = () => this.aplicarScriptAlGrafico();
        }

        if (btnSavePine) {
            btnSavePine.onclick = () => this.guardarIndicadorEnLista();
        }

        if (btnBacktestPine) {
            btnBacktestPine.onclick = () => this.ejecutarBacktestPine();
        }

        if (btnCloseBacktest && modalBacktest) {
            btnCloseBacktest.onclick = () => { modalBacktest.style.display = 'none'; };
        }

        if (codeEditor && nameInput) {
            try {
                const draft = localStorage.getItem('quantvisor_pine_draft_code');
                if (draft) codeEditor.value = draft;
            } catch (e) {}

            codeEditor.addEventListener('input', () => {
                try {
                    localStorage.setItem('quantvisor_pine_draft_code', codeEditor.value);
                } catch (e) {}

                if (!nameInput.dataset.userEdited) {
                    const code = codeEditor.value;
                    const match = code.match(/indicator\s*\(\s*["']([^"']+)["']/i) || 
                                  code.match(/strategy\s*\(\s*["']([^"']+)["']/i);
                    if (match && match[1]) {
                        nameInput.value = match[1].trim();
                    }
                }
            });

            nameInput.addEventListener('input', () => {
                nameInput.dataset.userEdited = 'true';
            });
        }
    }

    guardarIndicadorEnLista() {
        const nameInput = document.getElementById('pine-indicator-name');
        const codeEditor = document.getElementById('pine-code-editor');
        if (!codeEditor) return;

        let name = (nameInput ? nameInput.value : '').trim();
        const code = codeEditor.value.trim();

        if (!code) {
            alert("⚠️ El código Pine Script no puede estar vacío.");
            return;
        }

        if (!name) {
            const match = code.match(/indicator\s*\(\s*["']([^"']+)["']/i) || 
                          code.match(/strategy\s*\(\s*["']([^"']+)["']/i);
            name = match ? match[1].trim() : 'Mi Indicador Pine';
            if (nameInput) nameInput.value = name;
        }

        const nuevoIndicador = {
            id: 'pine_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
            name: name,
            category: 'Pine Script (Personalizado)',
            type: 'PINE',
            code: code,
            createdAt: new Date().toISOString()
        };

        let customs = [];
        try {
            const raw = localStorage.getItem('quantvisor_custom_pine_indicators');
            if (raw) customs = JSON.parse(raw);
        } catch (e) {}

        const existIdx = customs.findIndex(c => c.name.toLowerCase() === name.toLowerCase());
        if (existIdx >= 0) {
            customs[existIdx].code = code;
            customs[existIdx].updatedAt = new Date().toISOString();
        } else {
            customs.push(nuevoIndicador);
        }

        try {
            localStorage.setItem('quantvisor_custom_pine_indicators', JSON.stringify(customs));
        } catch (e) {
            console.warn("Error al guardar indicador en localStorage:", e);
        }

        const btnSave = document.getElementById('btn-modal-save-pine');
        if (btnSave && !btnSave.dataset.busy) {
            btnSave.dataset.busy = 'true';
            const originalHTML = btnSave.innerHTML;
            btnSave.innerHTML = '¡Guardado en Lista!';
            btnSave.style.backgroundColor = '#2962ff';
            setTimeout(() => {
                btnSave.innerHTML = originalHTML;
                btnSave.style.backgroundColor = '#089981';
                delete btnSave.dataset.busy;
            }, 2000);
        }

        if (typeof window.actualizarCatalogoIndicadores === 'function') {
            window.actualizarCatalogoIndicadores();
        }
        if (window.StrategyTester && typeof window.StrategyTester.poblarSelectoresEstrategia === 'function') {
            window.StrategyTester.poblarSelectoresEstrategia();
        }
    }

    async ejecutarBacktestPine() {
        const invoke = (window.__TAURI__ && window.__TAURI__.core) 
            ? window.__TAURI__.core.invoke 
            : (window.__TAURI__ ? window.__TAURI__.invoke : null);
        const historialVelas = window.historialVelas || [];
        
        if (!historialVelas.length) {
            alert("⚠️ Primero debe cargar datos de velas para ejecutar el backtest de Pine Script.");
            return;
        }

        const codeEditor = document.getElementById('pine-code-editor');
        if (!codeEditor) return;
        const code = codeEditor.value.trim();

        if (!code) {
            alert("⚠️ El código Pine Script no puede estar vacío.");
            return;
        }

        if (!invoke) {
            alert("⚠️ El backtest de Pine Script requiere el backend de Rust en ejecución.");
            return;
        }

        try {
            const account = await invoke('ejecutar_backtest', {
                code: code,
                candles: historialVelas,
                initialBalance: 10000.0,
                initial_balance: 10000.0
            });

            if (!account) {
                alert("⚠️ No se recibió respuesta del evaluador de backtest.");
                return;
            }

            const trades = account.trade_history || [];
            const targetSeries = window.activePriceSeries || window.candleSeries;
            if (targetSeries && typeof targetSeries.setMarkers === 'function' && trades.length > 0) {
                const markers = trades
                    .filter(t => Number.isFinite(t.time) && Number.isFinite(t.price))
                    .map(t => ({
                        time: t.time,
                        position: t.action === 'BUY' ? 'belowBar' : 'aboveBar',
                        color: t.action === 'BUY' ? '#089981' : (t.action === 'SELL' ? '#f23645' : '#ff9800'),
                        shape: t.action === 'BUY' ? 'arrowUp' : (t.action === 'SELL' ? 'arrowDown' : 'circle'),
                        text: `${t.action} @ ${t.price.toFixed(2)}`
                    }))
                    .sort((a, b) => a.time - b.time);
                targetSeries.setMarkers(markers);
            }

            const closedTrades = trades.filter(t => t.action === 'CLOSE');
            const totalTrades = closedTrades.length;
            const winTrades = closedTrades.filter(t => (t.pnl || 0) > 0);
            const winRate = totalTrades > 0 ? ((winTrades.length / totalTrades) * 100).toFixed(1) : '0.0';
            const grossProfit = closedTrades.filter(t => (t.pnl || 0) > 0).reduce((sum, t) => sum + (t.pnl || 0), 0);
            const grossLoss = Math.abs(closedTrades.filter(t => (t.pnl || 0) < 0).reduce((sum, t) => sum + (t.pnl || 0), 0));
            const profitFactor = grossLoss === 0 ? (grossProfit > 0 ? 'Inf' : '0.00') : (grossProfit / grossLoss).toFixed(2);
            const initialBal = Number(account.initial_balance !== undefined ? account.initial_balance : 10000);
            const currentBal = Number(account.balance !== undefined ? account.balance : initialBal);
            const netProfit = currentBal - initialBal;

            // Actualizar KPIs en el modal #backtest-modal
            const kpiNetProfit = document.getElementById('kpi-net-profit');
            const kpiWinRate = document.getElementById('kpi-win-rate');
            const kpiProfitFactor = document.getElementById('kpi-profit-factor');
            const kpiTotalTrades = document.getElementById('kpi-total-trades');
            const tableBody = document.getElementById('trade-table-body');
            const modalBacktest = document.getElementById('backtest-modal');

            if (kpiNetProfit) {
                kpiNetProfit.innerText = `${netProfit >= 0 ? '+' : ''}$${netProfit.toFixed(2)}`;
                kpiNetProfit.className = `kpi-val ${netProfit >= 0 ? 'pos' : 'neg'}`;
            }
            if (kpiWinRate) {
                kpiWinRate.innerText = `${winRate}%`;
            }
            if (kpiProfitFactor) {
                kpiProfitFactor.innerText = profitFactor;
            }
            if (kpiTotalTrades) {
                kpiTotalTrades.innerText = totalTrades.toString();
            }

            if (tableBody) {
                if (trades.length === 0) {
                    tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--text-muted);">Sin operaciones ejecutadas.</td></tr>';
                } else {
                    tableBody.innerHTML = trades.map((t, idx) => {
                        const isClose = t.action === 'CLOSE';
                        const pnlVal = Number(t.pnl || 0);
                        const pnlStr = isClose ? `${pnlVal >= 0 ? '+' : ''}$${pnlVal.toFixed(2)}` : '-';
                        const pnlColor = isClose ? (pnlVal > 0 ? '#089981' : (pnlVal < 0 ? '#f23645' : '#787b86')) : '#787b86';
                        const dateStr = t.time ? new Date(t.time * 1000).toLocaleString() : '-';
                        const actionColor = t.action === 'BUY' ? '#089981' : (t.action === 'SELL' ? '#f23645' : '#ff9800');
                        return `<tr>
                            <td>${idx + 1}</td>
                            <td style="color:${actionColor}; font-weight:bold;">${t.action}</td>
                            <td>${Number.isFinite(t.price) ? t.price.toFixed(2) : '-'}</td>
                            <td>${dateStr}</td>
                            <td style="color:${pnlColor}; font-weight:bold;">${pnlStr}</td>
                        </tr>`;
                    }).join('');
                }
            }

            if (modalBacktest) {
                modalBacktest.style.display = 'flex';
            }

        } catch (err) {
            alert(`⚠️ Error al ejecutar backtest de Pine Script: ${err}`);
        }
    }

    async aplicarScriptAlGrafico() {
        const invoke = (window.__TAURI__ && window.__TAURI__.core) 
            ? window.__TAURI__.core.invoke 
            : (window.__TAURI__ ? window.__TAURI__.invoke : null);
        const historialVelas = window.historialVelas || [];
        
        if (!historialVelas.length) {
            alert("⚠️ Primero debe cargar datos de velas para ejecutar o aplicar el script Pine.");
            return;
        }

        const codeEditor = document.getElementById('pine-code-editor');
        if (!codeEditor) return;
        const code = codeEditor.value;

        if (!invoke) {
            alert("⚠️ La evaluación de Pine Script requiere el backend de Rust en ejecución.");
            return;
        }

        try {
            const evalOutput = await invoke('evaluar_pine_script', {
                code: code,
                candles: historialVelas
            });

            if (evalOutput && evalOutput.trades && evalOutput.trades.length > 0) {
                const targetSeries = window.activePriceSeries || window.candleSeries;
                if (targetSeries && typeof targetSeries.setMarkers === 'function') {
                    const markers = evalOutput.trades
                        .filter(t => Number.isFinite(t.time) && Number.isFinite(t.price))
                        .map(t => ({
                            time: t.time,
                            position: t.action === 'BUY' ? 'belowBar' : 'aboveBar',
                            color: t.action === 'BUY' ? '#089981' : (t.action === 'SELL' ? '#f23645' : '#ff9800'),
                            shape: t.action === 'BUY' ? 'arrowUp' : (t.action === 'SELL' ? 'arrowDown' : 'circle'),
                            text: `${t.action} @ ${t.price.toFixed(2)}`
                        }))
                        .sort((a, b) => a.time - b.time);
                    targetSeries.setMarkers(markers);
                }
            }

            if (!evalOutput || !evalOutput.plots || evalOutput.plots.length === 0) {
                if (evalOutput && evalOutput.trades && evalOutput.trades.length > 0) {
                    await this.ejecutarBacktestPine();
                    document.getElementById('pine-editor-modal').style.display = 'none';
                    return;
                }
                alert("ℹ️ El script Pine se compiló correctamente pero no generó gráficos 'plot()'.");
                return;
            }

            const chart = window.chart;
            let oscillatorChart = window.oscillatorChart;

            evalOutput.plots.forEach(plot => {
                let targetChart = chart;
                if (plot.is_oscillator) {
                    if (typeof window.garantizarOscilador === 'function') {
                        window.garantizarOscilador();
                        oscillatorChart = window.oscillatorChart;
                    }
                    targetChart = oscillatorChart || chart;
                }

                if (!targetChart) return;

                // 1. Evitar duplicación de series PINE
                if (window.indicadoresActivos) {
                    const prevIdx = window.indicadoresActivos.findIndex(ind => ind.type === 'PINE' && ind.name === plot.name);
                    if (prevIdx !== -1) {
                        const prevInd = window.indicadoresActivos[prevIdx];
                        if (prevInd.seriesList && Array.isArray(prevInd.seriesList)) {
                            prevInd.seriesList.forEach(s => {
                                try {
                                    if (targetChart && typeof targetChart.removeSeries === 'function') targetChart.removeSeries(s);
                                    else if (chart && typeof chart.removeSeries === 'function') chart.removeSeries(s);
                                } catch (e) {}
                            });
                        }
                        window.indicadoresActivos.splice(prevIdx, 1);
                    }
                }

                let series;
                if (plot.plot_style === 'Histogram') {
                    series = targetChart.addHistogramSeries({
                        title: plot.name,
                        color: plot.color || '#2962ff',
                        priceScaleId: plot.is_oscillator ? 'right' : undefined
                    });
                } else {
                    series = targetChart.addLineSeries({
                        title: plot.name,
                        color: plot.color || '#2962ff',
                        lineWidth: 2,
                        priceScaleId: plot.is_oscillator ? 'right' : undefined
                    });
                }

                // 2. Sanitizar dataPoints para Lightweight Charts v4
                const validPoints = (plot.points || [])
                    .filter(pt => Number.isFinite(pt.time) && Number.isFinite(pt.value))
                    .map(pt => ({
                        time: pt.time,
                        value: pt.value,
                        color: pt.color || undefined
                    }))
                    .sort((a, b) => a.time - b.time);

                const dataPoints = [];
                const seenTimes = new Set();
                for (const p of validPoints) {
                    if (!seenTimes.has(p.time)) {
                        seenTimes.add(p.time);
                        dataPoints.push(p);
                    }
                }

                series.setData(dataPoints);

                if (plot.is_oscillator && typeof window.sincronizarAnchosEscalas === 'function') {
                    try { window.sincronizarAnchosEscalas(); } catch (e) {}
                }

                if (window.indicadoresActivos) {
                    window.indicadoresActivos.push({
                        type: 'PINE',
                        name: plot.name,
                        code: code,
                        params: {},
                        styleParams: {},
                        seriesList: [series],
                        isOscillator: plot.is_oscillator,
                        visible: true
                    });
                }
            });

            if (typeof window.actualizarLeyendaIndicadoresUI === 'function') {
                window.actualizarLeyendaIndicadoresUI();
            }

            document.getElementById('pine-editor-modal').style.display = 'none';

        } catch (err) {
            alert(`⚠️ Error en sintaxis o ejecución de Pine Script: ${err}`);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.pineEditorInstance = new window.PineEditor();
});
