/**
 * QuantFactory / QuantVisor - Strategy Tester & Quantitative Backtesting Engine
 * Grado Institucional estilo TradingView Desktop
 * Compatible con Lightweight Charts v4
 */

class StrategyTester {
    constructor() {
        this.activeStrategyId = 'cruce_ema';
        this.customStrategies = new Map();
        this.lastBacktestResult = null;
        this.markersVisible = true;
        this.activeTab = 'tab-resumen';
        
        // Paginación del Trade Blotter
        this.blotterCurrentPage = 1;
        this.blotterPageSize = 25;
        this.blotterFilter = 'all'; // 'all', 'long', 'short', 'win', 'loss'
        this.blotterSearchTerm = '';

        // Charts secundarios para Tab 2 (Curva de Capital)
        this.equityChart = null;
        this.equitySeries = null;
        this.drawdownChart = null;
        this.drawdownSeries = null;

        // Gráfico Nuevo Dedicado Exclusivo para Backtesting (Pestaña Separada)
        this.backtestChart = null;
        this.backtestCandleSeries = null;
        this.btIndicatorSeries = [];
        this.tradeHighlightSeries = null;
        this.tradePriceLines = [];
        this.bhSeries = null;
        this.multiAssetCandlesMap = {};
        this.pineStrategies = new Map();
        this.dateRangePreset = 'all';
        this.oosSplitPct = 0;
        this.comparisonSnapshots = [];
        this.lastGridResult = null;
        this.lastWfaResult = null;
        this.activeQuantLabView = 'qlab-view-grid';
        this.currentCandles = [];
        this.currentChartSymbol = null;
        this.backtestResizeObserver = null;
        this.needsRefresh = false;

        // Estado del panel inferior
        this.isMaximized = false;
        this.isCollapsed = false;
        this.panelHeight = 340;

        // Soporte Multi-Activo y Datasets de Velas CSV
        this.csvDatasets = {}; // { 'XAUUSD': [...candles], 'BTC-USD': [...candles] }
        this.isMultiAsset = false;
        this.multiAssetSymbols = ['BTC-USD', 'ETH-USD', 'XAUUSD'];
        this.currentImportBot = null;
        this._importJsonDirty = false;

        // Propiedades de Ejecución por Defecto
        this.executionProps = {
            initialCapital: 10000,
            orderType: 'percent', // 'percent' o 'fixed'
            orderValue: 10,       // 10% del capital o 1000 USD
            commissionPct: 0.06,  // 0.06% por trade (estándar Binance/Bybit)
            slippageTicks: 1,     // 1 tick de deslizamiento
            spread: 0,            // Spread fijo adicional
            direction: 'both',    // 'both', 'long', 'short'
            exitMode: 'intrabar'  // 'intrabar' (SL/TP exacto) o 'bar_close'
        };

        // Estrategias Precargadas con Parámetros por Defecto
        this.preloadedStrategies = {
            cruce_ema: {
                id: 'cruce_ema',
                name: 'Cruce de Medias EMA (20/50)',
                category: 'Tendencial',
                description: 'Estrategia clásica de seguimiento de tendencia con cruce de EMA rápida sobre lenta y gestión de riesgo.',
                params: {
                    fastPeriod: 20,
                    slowPeriod: 50,
                    stopLossPct: 2.0,
                    takeProfitPct: 4.0,
                    useTrailing: false,
                    trailingPct: 1.5
                }
            },
            squeeze_momentum: {
                id: 'squeeze_momentum',
                name: 'Squeeze Momentum Breakout (SQZMOM)',
                category: 'Volatilidad & Momentum',
                description: 'Detecta fases de compresión (Bollinger dentro de Keltner) y dispara en la liberación direccional del momentum.',
                params: {
                    bbLength: 20,
                    bbMult: 2.0,
                    kcLength: 20,
                    kcMult: 1.5,
                    stopLossPct: 2.5,
                    takeProfitPct: 5.0
                }
            },
            rsi_reversion: {
                id: 'rsi_reversion',
                name: 'RSI Mean Reversion (14) + Filtro EMA 200',
                category: 'Reversión a la Media',
                description: 'Compra en sobreventa (<30) a favor de la tendencia macro (EMA 200) y vende en sobrecompra (>70).',
                params: {
                    period: 14,
                    oversold: 30,
                    overbought: 70,
                    filterEma: 200,
                    stopLossPct: 2.0,
                    takeProfitPct: 3.5
                }
            },
            macd_trend: {
                id: 'macd_trend',
                name: 'MACD Divergence & Signal Cross',
                category: 'Tendencial',
                description: 'Cruces de línea MACD y Señal con filtro de línea cero para confirmar impulso tendencial.',
                params: {
                    fastP: 12,
                    slowP: 26,
                    sigP: 9,
                    stopLossPct: 2.0,
                    takeProfitPct: 4.5
                }
            },
            donchian_breakout: {
                id: 'donchian_breakout',
                name: 'Canales Donchian (Sistema Tortuga 20/10)',
                category: 'Ruptura (Breakout)',
                description: 'Compra rupturas de máximos de 20 barras y sale en rupturas de mínimos de 10 barras con stop de volatilidad.',
                params: {
                    entryPeriod: 20,
                    exitPeriod: 10,
                    atrPeriod: 14,
                    atrStopMult: 2.0
                }
            },
            bollinger_bounce: {
                id: 'bollinger_bounce',
                name: 'Reversión en Bandas de Bollinger',
                category: 'Reversión a la Media',
                description: 'Rebotes en bandas extremas de Bollinger hacia la media móvil central de 20 periodos.',
                params: {
                    period: 20,
                    mult: 2.0,
                    stopLossPct: 2.0,
                    takeProfitPct: 3.0
                }
            },
            btc_vcp: {
                id: 'btc_vcp',
                name: 'Bitcoin VCP Squeeze & Expansion (Long-Only)',
                category: 'Institucional Crypto',
                description: 'Compresión extrema de Bandas de Bollinger (BBW < 0.045), filtro tendencial EMA 200 y ruptura expansiva Donchian(24).',
                params: {
                    emaPeriod: 200,
                    bbPeriod: 20,
                    bbMult: 2.0,
                    donchianPeriod: 24,
                    atrPeriod: 14,
                    stopLossAtr: 1.25,
                    takeProfitAtr: 3.0
                }
            },
            gold_ao: {
                id: 'gold_ao',
                name: 'Oro AO 24h Breakout',
                category: 'Institucional Metales',
                description: 'Cruce de línea cero de Awesome Oscillator respaldado por ruptura de canal Donchian de 24 periodos.',
                params: {
                    donchianPeriod: 24,
                    atrPeriod: 14,
                    stopLossAtr: 1.5,
                    takeProfitAtr: 2.5
                }
            },
            eurusd_vcp: {
                id: 'eurusd_vcp',
                name: 'EURUSD VCP Contraction Breakout',
                category: 'Institucional Forex',
                description: 'Contracción Donchian(10)/ATR con posterior ruptura direccional asimétrica.',
                params: {
                    donchianPeriod: 10,
                    atrPeriod: 14,
                    stopLossAtr: 1.0,
                    takeProfitAtr: 3.0
                }
            },
            gold_rush: {
                id: 'gold_rush',
                name: 'Hobbiecode Gold Rush Breakout (XAUUSD H1)',
                category: 'Institucional Metales',
                description: 'Estrategia auditada de cuentas fondeadas ($48k+ en retiros). Rotura de Gann High-Low(5) y Donchian(51), orden Buy Stop de 10 barras y salida temporal en 5 velas.',
                params: {
                    gannPeriod: 5,
                    donchianPeriod: 51,
                    donchianThresholdPct: 0.5,
                    orderExpiryBars: 10,
                    timeExitBars: 5,
                    atrPeriod: 14,
                    atrStopMult: 1.5,
                    filterSession: true,
                    sessionStart: 6,
                    sessionEnd: 19
                }
            }
        };

        // Guardar copia inmutable de parámetros originales para reset
        this.defaultStrategyParams = JSON.parse(JSON.stringify(this.preloadedStrategies));

        this.init();
    }

    init() {
        this.cargarCustomStrategies();
        this.initDOM();
        this.initEventos();
        this.initResizer();
        this.poblarSelectoresEstrategia();
        this.renderizarFormularioPropiedades();
        console.log("⚡ Strategy Tester Inicializado con éxito.");
    }

    cargarCustomStrategies() {
        try {
            if (typeof localStorage !== 'undefined') {
                const raw = localStorage.getItem('quantvisor_custom_tester_bots');
                if (raw) {
                    const list = JSON.parse(raw);
                    if (Array.isArray(list)) {
                        let dirty = false;
                        list.forEach(([k, v]) => {
                            if (k && v) {
                                if ('mt5Native' in v || 'mt5ExpertPath' in v || 'mt5StageError' in v) {
                                    delete v.mt5Native;
                                    delete v.mt5ExpertPath;
                                    delete v.mt5StageError;
                                    dirty = true;
                                }
                                if (v.category && String(v.category).includes('MT5 Nativo')) {
                                    v.category = v.multiAsset ? 'Bot Multi-Activo' : 'Bot Personalizado';
                                    dirty = true;
                                }
                                this.customStrategies.set(k, v);
                            }
                        });
                        if (dirty) this.guardarCustomStrategies();
                    }
                }
            }
        } catch (e) {
            console.warn('Error cargando estrategias custom de localStorage:', e);
        }
    }

    guardarCustomStrategies() {
        try {
            if (typeof localStorage !== 'undefined') {
                const list = Array.from(this.customStrategies.entries());
                localStorage.setItem('quantvisor_custom_tester_bots', JSON.stringify(list));
            }
        } catch (e) {
            console.warn('Error guardando estrategias custom en localStorage:', e);
        }
    }

    initDOM() {
        // Enlazar elementos del DOM
        this.dom = {
            workspace: document.getElementById('backtest-workspace'),
            panel: document.getElementById('strategy-tester-panel'),
            splitter: document.getElementById('tester-splitter'),
            tabBtns: document.querySelectorAll('.tester-tab-btn'),
            tabContents: document.querySelectorAll('.tester-tab-content'),
            selectStrategyTester: document.getElementById('tester-strategy-select'),
            selectStrategyTop: document.getElementById('top-strategy-select'),
            selectSymbol: document.getElementById('bt-symbol-select'),
            selectTf: document.getElementById('bt-tf-select'),
            chartArea: document.getElementById('backtest-chart-area'),
            backtestChartContainer: document.getElementById('backtest-chart-container'),
            btnRunBacktest: document.getElementById('btn-run-backtest'),
            btnToggleMarkers: document.getElementById('btn-tester-markers-toggle'),
            btnMaximize: document.getElementById('btn-tester-maximize'),
            btnClose: document.getElementById('btn-tester-close'),
            btnBottomTester: document.getElementById('btn-bottom-tab-tester'),
            btnTopTester: document.getElementById('btn-toggle-tester'),
            btnCargarEstrategia: document.getElementById('btn-cargar-estrategia'),
            strategyFileInput: document.getElementById('strategy-file-input'),
            strategyImportModal: document.getElementById('strategy-import-modal'),
            tradesCountBadge: document.getElementById('trades-count-badge'),
            
            // Tab 1 (Resumen)
            summaryGrid: document.getElementById('summary-kpi-grid'),
            detailsGrid: document.getElementById('summary-details-container'),
            
            // Tab 2 (Curva)
            equityChartContainer: document.getElementById('equity-chart-canvas'),
            drawdownChartContainer: document.getElementById('drawdown-chart-canvas'),
            
            // Tab 3 (Blotter)
            blotterTableBody: document.getElementById('blotter-table-body'),
            blotterSearch: document.getElementById('blotter-search-input'),
            blotterFilterPills: document.querySelectorAll('.filter-pill'),
            blotterPaginationInfo: document.getElementById('blotter-pagination-info'),
            blotterPaginationControls: document.getElementById('blotter-pagination-controls'),
            btnExportCsv: document.getElementById('btn-export-csv'),
            btnExportTearSheet: document.getElementById('btn-export-tearsheet'),
            
            // Tab 4 (Propiedades)
            dynamicParamsContainer: document.getElementById('strategy-dynamic-params'),
            btnSaveProps: document.getElementById('btn-save-properties'),
            btnResetProps: document.getElementById('btn-reset-properties'),

            // Tab 5 (Monte Carlo)
            btnRunMonteCarlo: document.getElementById('btn-run-montecarlo'),
            mcInputIterations: document.getElementById('mc-input-iterations'),
            mcInputRuin: document.getElementById('mc-input-ruin'),
            mcInputTarget: document.getElementById('mc-input-target'),
            mcInputMode: document.getElementById('mc-input-mode'),
            mcKpiRuin: document.getElementById('mc-kpi-ruin'),
            mcKpiPass: document.getElementById('mc-kpi-pass'),
            mcKpiP5: document.getElementById('mc-kpi-p5'),
            mcKpiP50: document.getElementById('mc-kpi-p50'),
            mcKpiP95: document.getElementById('mc-kpi-p95'),
            mcKpiMaxDd: document.getElementById('mc-kpi-maxdd'),
            mcFanChartCanvas: document.getElementById('mc-fan-chart'),

            // Controles de Modo Mono / Multi-Activo
            btModeSelect: document.getElementById('bt-mode-select'),
            btRangeSelect: document.getElementById('bt-range-select'),
            btOosSelect: document.getElementById('bt-oos-select'),
            btMultiChartSwitcher: document.getElementById('bt-multi-chart-switcher'),
            btTradeFocusBanner: document.getElementById('bt-trade-focus-banner'),
            btTradeFocusText: document.getElementById('bt-trade-focus-text'),
            btnBtClearFocus: document.getElementById('btn-bt-clear-focus'),
            btnSaveSnapshot: document.getElementById('btn-save-snapshot'),
            qlabSnapCount: document.getElementById('qlab-snap-count'),
            btnSendToMt5: document.getElementById('btn-send-to-mt5'),
            qlabSubtabBtns: document.querySelectorAll('.qlab-subtab-btn'),
            qlabPanels: document.querySelectorAll('.qlab-panel'),
            qlabParamX: document.getElementById('qlab-param-x'),
            qlabXMin: document.getElementById('qlab-x-min'),
            qlabXMax: document.getElementById('qlab-x-max'),
            qlabXSteps: document.getElementById('qlab-x-steps'),
            qlabParamY: document.getElementById('qlab-param-y'),
            qlabYMin: document.getElementById('qlab-y-min'),
            qlabYMax: document.getElementById('qlab-y-max'),
            qlabYSteps: document.getElementById('qlab-y-steps'),
            qlabMetric: document.getElementById('qlab-metric'),
            btnRunGridOpt: document.getElementById('btn-run-grid-opt'),
            qlabGridBestBanner: document.getElementById('qlab-grid-best-banner'),
            qlabGridHeatmap: document.getElementById('qlab-grid-heatmap'),
            qlabWfaFolds: document.getElementById('qlab-wfa-folds'),
            qlabWfaTrainPct: document.getElementById('qlab-wfa-train-pct'),
            btnRunWfa: document.getElementById('btn-run-wfa'),
            qlabWfaSummary: document.getElementById('qlab-wfa-summary'),
            qlabWfaTableBody: document.getElementById('qlab-wfa-table-body'),
            btnQlabAddSnap: document.getElementById('btn-qlab-add-snap'),
            btnQlabClearSnaps: document.getElementById('btn-qlab-clear-snaps'),
            qlabCompareCanvas: document.getElementById('qlab-compare-canvas'),
            qlabCompareTableBody: document.getElementById('qlab-compare-table-body'),
            btSingleSymbolWrap: document.getElementById('bt-single-symbol-wrap'),
            btMultiSymbolWrap: document.getElementById('bt-multi-symbol-wrap'),
            btMultiSymbolsInput: document.getElementById('bt-multi-symbols-input'),
            btnBtCargarCsv: document.getElementById('btn-bt-cargar-csv'),
            btCsvBadge: document.getElementById('bt-csv-badge'),

            // Modal Carga Bot (.mq5 / .ex5 / .json)
            btDropzoneBot: document.getElementById('bt-dropzone-bot'),
            btImportStatus: document.getElementById('bt-import-status'),
            btnBtImportFromFleet: document.getElementById('btn-bt-import-from-fleet'),
            btImportName: document.getElementById('bt-import-name'),
            btImportMagic: document.getElementById('bt-import-magic'),
            btImportStrat: document.getElementById('bt-import-strat'),
            btImportSymbols: document.getElementById('bt-import-symbols'),
            btImportParamsGrid: document.getElementById('bt-import-params-grid'),
            strategyModalEditor: document.getElementById('strategy-modal-editor'),
            strategyModalFile: document.getElementById('strategy-modal-file'),
            btnStrategyImportApply: document.getElementById('btn-strategy-import-apply'),
            btnStrategyImportCancel: document.getElementById('btn-strategy-import-cancel'),

            // Modal Carga CSV / Carpeta
            btCsvModal: document.getElementById('bt-csv-modal'),
            modalCsvClose: document.getElementById('modal-csv-close'),
            btnCsvModalDone: document.getElementById('btn-csv-modal-done'),
            btCsvDropzone: document.getElementById('bt-csv-dropzone'),
            btCsvFileInput: document.getElementById('bt-csv-file-input'),
            btCsvFolderInput: document.getElementById('bt-csv-folder-input'),
            btnBtPickCsvFiles: document.getElementById('btn-bt-pick-csv-files'),
            btnBtPickCsvFolder: document.getElementById('btn-bt-pick-csv-folder'),
            btnBtAutoScanCsvs: document.getElementById('btn-bt-auto-scan-csvs'),
            btCsvStatus: document.getElementById('bt-csv-status'),
            btCsvTableBody: document.getElementById('bt-csv-table-body'),
            btnBtClearCsvs: document.getElementById('btn-bt-clear-csvs')
        };
    }

    initEventos() {
        // Pestañas
        if (this.dom.tabBtns) {
            this.dom.tabBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const targetTab = btn.getAttribute('data-tab');
                    this.cambiarPestaña(targetTab);
                });
            });
        }

        // Cambio de Estrategia
        const onStrategyChange = (e) => {
            this.seleccionarEstrategia(e.target.value);
        };

        if (this.dom.selectStrategyTester) this.dom.selectStrategyTester.addEventListener('change', onStrategyChange);
        if (this.dom.selectStrategyTop) this.dom.selectStrategyTop.addEventListener('change', onStrategyChange);

        // Botón Ejecutar Backtest
        if (this.dom.btnRunBacktest) {
            this.dom.btnRunBacktest.addEventListener('click', () => this.ejecutarBacktest());
        }

        // Botón Ejecutar Simulación Monte Carlo
        if (this.dom.btnRunMonteCarlo) {
            this.dom.btnRunMonteCarlo.addEventListener('click', () => this.ejecutarMonteCarlo());
        }

        // Botón Exportar Tear Sheet Autónomo
        if (this.dom.btnExportTearSheet) {
            this.dom.btnExportTearSheet.addEventListener('click', () => this.exportarTearSheetHTML());
        }

        // Cambio de Símbolo y Temporalidad en Backtester
        if (this.dom.selectSymbol) {
            this.dom.selectSymbol.addEventListener('change', () => {
                this.currentCandles = [];
                this.ejecutarBacktest();
            });
        }
        if (this.dom.selectTf) {
            this.dom.selectTf.addEventListener('change', () => {
                this.currentCandles = [];
                this.ejecutarBacktest();
            });
        }

        // Toggle Marcadores
        const toggleMarkersHandler = () => {
            this.markersVisible = !this.markersVisible;
            this.actualizarVisibilidadMarcadores();
        };
        if (this.dom.btnToggleMarkers) this.dom.btnToggleMarkers.addEventListener('click', toggleMarkersHandler);

        const btnBottomMarkers = document.getElementById('btn-bottom-toggle-markers');
        if (btnBottomMarkers) btnBottomMarkers.addEventListener('click', toggleMarkersHandler);
        
        const btnTopMarkers = document.getElementById('btn-toggle-markers-top');
        if (btnTopMarkers) btnTopMarkers.addEventListener('click', toggleMarkersHandler);

        // Control de Ventana / Acoplamiento del Panel
        if (this.dom.btnMaximize) {
            this.dom.btnMaximize.addEventListener('click', () => this.toggleMaximizar());
        }
        if (this.dom.btnClose) {
            this.dom.btnClose.addEventListener('click', () => this.toggleColapsar(true));
        }

        // Botones de Apertura / Toggle desde Barra Inferior y Superior
        const togglePanelHandler = () => {
            if (this.dom.panel.classList.contains('collapsed')) {
                this.toggleColapsar(false);
            } else {
                this.toggleColapsar(true);
            }
        };
        if (this.dom.btnBottomTester) this.dom.btnBottomTester.addEventListener('click', togglePanelHandler);
        if (this.dom.btnTopTester) this.dom.btnTopTester.addEventListener('click', togglePanelHandler);

        // Filtros y Búsqueda del Trade Blotter
        if (this.dom.blotterFilterPills) {
            this.dom.blotterFilterPills.forEach(pill => {
                pill.addEventListener('click', () => {
                    this.dom.blotterFilterPills.forEach(p => p.classList.remove('active'));
                    pill.classList.add('active');
                    this.blotterFilter = pill.getAttribute('data-filter');
                    this.blotterCurrentPage = 1;
                    this.renderizarTradeBlotter();
                });
            });
        }

        if (this.dom.blotterSearch) {
            this.dom.blotterSearch.addEventListener('input', (e) => {
                this.blotterSearchTerm = e.target.value.toLowerCase().trim();
                this.blotterCurrentPage = 1;
                this.renderizarTradeBlotter();
            });
        }

        if (this.dom.btnExportCsv) {
            this.dom.btnExportCsv.addEventListener('click', () => this.exportarBlotterCSV());
        }

        // Guardar Propiedades
        if (this.dom.btnSaveProps) {
            this.dom.btnSaveProps.addEventListener('click', () => {
                this.guardarFormularioPropiedades();
                this.ejecutarBacktest();
            });
        }

        if (this.dom.btnResetProps) {
            this.dom.btnResetProps.addEventListener('click', () => {
                this.resetearPropiedadesPorDefecto();
                this.ejecutarBacktest();
            });
        }

        // Selector de Modo Mono / Multi-Activo
        if (this.dom.btModeSelect) {
            this.dom.btModeSelect.addEventListener('change', (e) => {
                const isMulti = e.target.value === 'multi';
                this.isMultiAsset = isMulti;
                if (this.dom.btSingleSymbolWrap) this.dom.btSingleSymbolWrap.style.display = isMulti ? 'none' : 'flex';
                if (this.dom.btMultiSymbolWrap) this.dom.btMultiSymbolWrap.style.display = isMulti ? 'flex' : 'none';
                if (!isMulti) this.renderizarSwitcherMultiActivo([], {});
            });
        }

        if (this.dom.btRangeSelect) {
            this.dom.btRangeSelect.addEventListener('change', (e) => {
                this.dateRangePreset = e.target.value || 'all';
                this.ejecutarBacktest();
            });
        }

        if (this.dom.btOosSelect) {
            this.dom.btOosSelect.addEventListener('change', (e) => {
                this.oosSplitPct = parseInt(e.target.value, 10) || 0;
                if (this.lastBacktestResult) {
                    const candlesForOos = this.lastBacktestResult.candles || this.currentCandles || [];
                    if (this.oosSplitPct > 0 && typeof window !== 'undefined' && window.BacktestAnalytics) {
                        this.lastBacktestResult.oosReport = window.BacktestAnalytics.computeInSampleOutOfSampleSplit(
                            this.lastBacktestResult.trades || [],
                            candlesForOos,
                            this.executionProps.initialCapital || 10000,
                            this.oosSplitPct
                        );
                    } else {
                        this.lastBacktestResult.oosReport = null;
                    }
                    this.renderizarResumenKPIs();
                }
            });
        }

        if (this.dom.btnBtClearFocus) {
            this.dom.btnBtClearFocus.addEventListener('click', () => this.limpiarHighlightTrade());
        }

        if (this.dom.btnSaveSnapshot) {
            this.dom.btnSaveSnapshot.addEventListener('click', () => this.guardarSnapshotActual());
        }
        if (this.dom.btnQlabAddSnap) {
            this.dom.btnQlabAddSnap.addEventListener('click', () => this.guardarSnapshotActual());
        }
        if (this.dom.btnQlabClearSnaps) {
            this.dom.btnQlabClearSnaps.addEventListener('click', () => {
                this.comparisonSnapshots = [];
                if (this.dom.qlabSnapCount) this.dom.qlabSnapCount.textContent = '(0)';
                this.renderizarComparadorSnapshots();
            });
        }
        if (this.dom.btnSendToMt5) {
            this.dom.btnSendToMt5.addEventListener('click', () => this.enviarEstrategiaAMT5());
        }
        if (this.dom.qlabSubtabBtns) {
            this.dom.qlabSubtabBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const viewId = btn.getAttribute('data-qlab-view');
                    if (viewId) this.cambiarVistaQuantLab(viewId);
                });
            });
        }
        if (this.dom.qlabParamX) {
            this.dom.qlabParamX.addEventListener('change', () => this.sincronizarRangosParamQuantLab('x'));
        }
        if (this.dom.qlabParamY) {
            this.dom.qlabParamY.addEventListener('change', () => this.sincronizarRangosParamQuantLab('y'));
        }
        if (this.dom.btnRunGridOpt) {
            this.dom.btnRunGridOpt.addEventListener('click', () => this.ejecutarOptimizacionGrid());
        }
        if (this.dom.btnRunWfa) {
            this.dom.btnRunWfa.addEventListener('click', () => this.ejecutarWalkForward());
        }

        // Cargar Bot / Estrategia (.mq5 / .ex5 / .json)
        if (this.dom.btnCargarEstrategia) {
            this.dom.btnCargarEstrategia.addEventListener('click', () => {
                this.abrirModalImportacion();
            });
        }

        if (this.dom.strategyFileInput) {
            this.dom.strategyFileInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (file) this.procesarArchivoBot(file);
            });
        }

        // Modal de Importación de Bot (.mq5 / .ex5 / .json)
        this.initModalImportacion();

        // Modal de Carga de Datos Históricos CSV / Carpeta
        this.initModalCSV();
    }

    initResizer() {
        if (this._resizerInitialized) return;
        this._resizerInitialized = true;
        if (!this.dom.splitter || !this.dom.panel) return;
        let isDragging = false;
        let startY = 0;
        let startH = 340;

        this.dom.splitter.addEventListener('mousedown', (e) => {
            isDragging = true;
            startY = e.clientY;
            startH = this.dom.panel.clientHeight;
            this.dom.splitter.classList.add('dragging');
            this.dom.panel.classList.add('resizing');
            document.body.style.cursor = 'row-resize';
            document.body.style.userSelect = 'none';
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const delta = startY - e.clientY;
            let newH = startH + delta;
            const maxH = window.innerHeight * 0.85;
            if (newH < 160) newH = 160;
            if (newH > maxH) newH = maxH;
            
            this.panelHeight = newH;
            this.dom.panel.style.height = `${newH}px`;
            
            if (window.resizeGraficos) window.resizeGraficos();
            this.resizeCharts();
        });

        window.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                this.dom.splitter.classList.remove('dragging');
                this.dom.panel.classList.remove('resizing');
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
                if (window.resizeGraficos) window.resizeGraficos();
                this.resizeCharts();
            }
        });
    }

    toggleMaximizar() {
        this.isMaximized = !this.isMaximized;
        if (this.isMaximized) {
            this.dom.panel.classList.add('maximized');
            if (this.dom.btnMaximize) this.dom.btnMaximize.innerHTML = '🗗';
        } else {
            this.dom.panel.classList.remove('maximized');
            this.dom.panel.style.height = `${this.panelHeight}px`;
            if (this.dom.btnMaximize) this.dom.btnMaximize.innerHTML = '🗖';
        }
        if (window.resizeGraficos) window.resizeGraficos();
        this.resizeCharts();
    }

    toggleColapsar(forzarCerrar = false) {
        if (forzarCerrar || !this.dom.panel.classList.contains('collapsed')) {
            this.dom.panel.classList.add('collapsed');
            if (this.dom.splitter) this.dom.splitter.style.display = 'none';
            if (this.dom.btnBottomTester) this.dom.btnBottomTester.classList.remove('active-tab');
            if (this.dom.btnTopTester) this.dom.btnTopTester.classList.remove('active');
        } else {
            this.dom.panel.classList.remove('collapsed');
            if (this.dom.splitter) this.dom.splitter.style.display = 'block';
            if (this.dom.btnBottomTester) this.dom.btnBottomTester.classList.add('active-tab');
            if (this.dom.btnTopTester) this.dom.btnTopTester.classList.add('active');
        }
        if (window.resizeGraficos) window.resizeGraficos();
        this.resizeCharts();
    }

    cambiarPestaña(tabId) {
        this.activeTab = tabId;
        if (this.dom.tabBtns) {
            this.dom.tabBtns.forEach(btn => {
                if (btn.getAttribute('data-tab') === tabId) btn.classList.add('active');
                else btn.classList.remove('active');
            });
        }
        if (this.dom.tabContents) {
            this.dom.tabContents.forEach(pane => {
                if (pane.id === tabId) pane.classList.add('active');
                else pane.classList.remove('active');
            });
        }

        if (tabId === 'tab-curva') {
            // Renderizar / redimensionar gráficos de curva de capital y drawdown
            setTimeout(() => this.garantizarChartsCurvaCapital(), 50);
        } else if (tabId === 'tab-operaciones') {
            this.renderizarTradeBlotter();
        } else if (tabId === 'tab-montecarlo') {
            setTimeout(() => this.renderizarMonteCarlo(), 50);
        } else if (tabId === 'tab-quantlab') {
            this.poblarControlesQuantLab();
            if (this.activeQuantLabView === 'qlab-view-compare') {
                setTimeout(() => this.renderizarComparadorSnapshots(), 50);
            }
        }
    }

    seleccionarEstrategia(stratId) {
        if (!stratId) return;
        this.activeStrategyId = stratId;
        if (this.dom.selectStrategyTester) this.dom.selectStrategyTester.value = stratId;
        if (this.dom.selectStrategyTop) this.dom.selectStrategyTop.value = stratId;

        const strat = this.getEstrategiaActiva();
        if (strat) {
            if (this.dom.selectStrategyTester) {
                this.dom.selectStrategyTester.title = `${strat.name} [${strat.category || 'Custom'}]`;
            }
            if (strat.multiAsset) {
                this.isMultiAsset = true;
                const syms = (strat.symbols && strat.symbols.length > 0) ? strat.symbols : this.multiAssetSymbols;
                this.multiAssetSymbols = syms;
                if (this.dom.btModeSelect) this.dom.btModeSelect.value = 'multi';
                if (this.dom.btSingleSymbolWrap) this.dom.btSingleSymbolWrap.style.display = 'none';
                if (this.dom.btMultiSymbolWrap) this.dom.btMultiSymbolWrap.style.display = 'flex';
                if (this.dom.btMultiSymbolsInput) this.dom.btMultiSymbolsInput.value = syms.join(', ');
            } else {
                this.isMultiAsset = false;
                const sym = strat.symbol || (strat.symbols && strat.symbols[0]) || 'BTC-USD';
                if (this.dom.btModeSelect) this.dom.btModeSelect.value = 'single';
                if (this.dom.btSingleSymbolWrap) this.dom.btSingleSymbolWrap.style.display = 'flex';
                if (this.dom.btMultiSymbolWrap) this.dom.btMultiSymbolWrap.style.display = 'none';
                if (this.dom.selectSymbol) this.dom.selectSymbol.value = sym;
            }
        }

        this.monteCarloResult = null;
        this.blotterCurrentPage = 1;
        this.limpiarMarcadoresEnGrafico();
        this.renderizarFormularioPropiedades();
        this.poblarControlesQuantLab();
        this.ejecutarBacktest();
    }

    poblarSelectoresEstrategia() {
        const fleetBots = (window.MT5Emulator && window.MT5Emulator.botsCatalog) ? window.MT5Emulator.botsCatalog : {};
        const todas = { ...this.preloadedStrategies };

        // Incluir bots de la flota de MT5
        Object.values(fleetBots).forEach(b => {
            if (b && b.id) {
                todas[b.id] = {
                    id: b.id,
                    name: `🤖 [MT5] ${b.name}`,
                    category: b.multiAsset ? 'Multi-Activo 24/7' : 'Flota MT5',
                    description: b.description || `Bot MT5 (${b.strategyType})`,
                    strategyType: b.strategyType || 'donchian_breakout',
                    multiAsset: b.multiAsset,
                    symbols: b.symbols,
                    magic: b.magic,
                    params: b.params || {}
                };
            }
        });

        // Incluir bots cargados personalizados en backtest
        this.customStrategies.forEach((b, id) => {
            todas[id] = b;
        });

        // Incluir estrategias guardadas desde el Editor Pine Script
        this.pineStrategies = new Map();
        try {
            if (typeof localStorage !== 'undefined') {
                const rawPine = localStorage.getItem('quantvisor_custom_pine_indicators');
                if (rawPine) {
                    const parsedPine = JSON.parse(rawPine);
                    if (Array.isArray(parsedPine)) {
                        parsedPine.forEach((p, idx) => {
                            if (p && p.code) {
                                const pineId = `pine_bt_${p.id || idx}`;
                                const pineStrat = {
                                    id: pineId,
                                    name: `🌲 [Pine] ${p.name || 'Estrategia Pine'}`,
                                    category: 'Pine Script (Nativo)',
                                    description: `Script Pine Script (${p.name || pineId}) evaluado por el motor Rust.`,
                                    strategyType: 'pine_custom',
                                    isPine: true,
                                    pineCode: p.code,
                                    params: { stopLossAtr: 1.5, takeProfitAtr: 2.5 }
                                };
                                this.pineStrategies.set(pineId, pineStrat);
                                todas[pineId] = pineStrat;
                            }
                        });
                    }
                }
            }
        } catch (e) {}

        const opciones = Object.values(todas).map(strat => 
            `<option value="${strat.id}">${strat.name} [${strat.category}]</option>`
        ).join('');

        if (this.dom.selectStrategyTester) this.dom.selectStrategyTester.innerHTML = opciones;
        if (this.dom.selectStrategyTop) this.dom.selectStrategyTop.innerHTML = opciones;
        
        if (this.dom.selectStrategyTester && this.activeStrategyId) this.dom.selectStrategyTester.value = this.activeStrategyId;
        if (this.dom.selectStrategyTop && this.activeStrategyId) this.dom.selectStrategyTop.value = this.activeStrategyId;
        const activeStratForTip = this.getEstrategiaActiva();
        if (this.dom.selectStrategyTester && activeStratForTip) {
            this.dom.selectStrategyTester.title = `${activeStratForTip.name} [${activeStratForTip.category || 'Custom'}]`;
        }

        // Poblar selector de símbolos del backtester (combinando por defecto + datasets CSV cargados + símbolos de bots)
        if (this.dom.selectSymbol) {
            const currentVal = this.dom.selectSymbol.value;
            const baseSyms = [
                { s: 'BTC-USD', n: 'Bitcoin' },
                { s: 'ETH-USD', n: 'Ethereum' },
                { s: 'SOL-USD', n: 'Solana' },
                { s: 'XAUUSD', n: 'Oro Spot' },
                { s: 'NASDAQ', n: 'Nasdaq 100' },
                { s: 'SP500', n: 'S&P 500' },
                { s: 'EURUSD', n: 'Euro / Dólar' },
                { s: 'NVDA', n: 'NVIDIA' },
                { s: 'AAPL', n: 'Apple' },
                { s: 'TSLA', n: 'Tesla' }
            ];

            const csvSyms = Object.keys(this.csvDatasets).map(s => ({
                s: s,
                n: `CSV: ${this.csvDatasets[s].length} velas`,
                isCsv: true
            }));

            // Agregar cualquier símbolo extraído de los bots personalizados
            const botExtraSyms = [];
            this.customStrategies.forEach(b => {
                const syms = b.symbols || [b.symbol];
                syms.forEach(sym => {
                    if (sym && !baseSyms.some(x => x.s === sym) && !this.csvDatasets[sym] && !botExtraSyms.some(x => x.s === sym)) {
                        botExtraSyms.push({ s: sym, n: 'Activo de Bot', isBot: true });
                    }
                });
            });

            const combined = [...csvSyms, ...baseSyms.filter(b => !this.csvDatasets[b.s]), ...botExtraSyms];
            this.dom.selectSymbol.innerHTML = combined.map(x => 
                `<option value="${x.s}">${x.isCsv ? '📊 ' : ''}${x.s} (${x.n})</option>`
            ).join('');

            const activeBot = this.getEstrategiaActiva();
            const targetSym = (activeBot && activeBot.symbol) || currentVal || window.currentSymbol;
            if (targetSym && combined.some(x => x.s === targetSym)) {
                this.dom.selectSymbol.value = targetSym;
            } else if (currentVal && combined.some(x => x.s === currentVal)) {
                this.dom.selectSymbol.value = currentVal;
            } else if (window.currentSymbol && combined.some(x => x.s === window.currentSymbol)) {
                this.dom.selectSymbol.value = window.currentSymbol;
            }
        }
    }

    garantizarBacktestChart() {
        const container = document.getElementById('backtest-chart-container');
        if (!container || !window.LightweightCharts) return;

        if (!this.backtestChart) {
            const w = container.clientWidth > 0 ? container.clientWidth : 800;
            const h = container.clientHeight > 0 ? container.clientHeight : 350;

            this.backtestChart = LightweightCharts.createChart(container, {
                width: w,
                height: h,
                layout: {
                    background: { type: 'solid', color: '#131722' },
                    textColor: '#d1d4dc',
                    fontSize: 11,
                    fontFamily: '-apple-system, BlinkMacSystemFont, Trebuchet MS, Roboto, Ubuntu, sans-serif',
                },
                grid: {
                    vertLines: { color: '#1a1e29' },
                    horzLines: { color: '#1a1e29' }
                },
                crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
                rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.1, bottom: 0.2 } },
                timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, rightOffset: 15 }
            });

            this.backtestCandleSeries = this.backtestChart.addCandlestickSeries({
                upColor: '#089981',
                downColor: '#f23645',
                borderVisible: false,
                wickUpColor: '#089981',
                wickDownColor: '#f23645'
            });

            this.backtestChart.subscribeCrosshairMove(param => {
                const legEl = document.getElementById('backtest-chart-legend');
                if (!legEl) return;
                const strat = this.getEstrategiaActiva();
                const stratName = strat ? strat.name : 'Estrategia Cuantitativa';
                const curSym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || window.currentSymbol || 'BTC-USD';
                const isCsv = !!(this.resolverDatasetCSV(curSym));
                const badge = isCsv 
                    ? `<span style="background:rgba(8,153,129,0.25); color:#089981; border:1px solid rgba(8,153,129,0.4); padding:1px 5px; border-radius:3px; font-size:10px; font-weight:bold;">📊 CSV</span>`
                    : `<span style="background:rgba(41,98,255,0.2); color:#5b8cff; border:1px solid rgba(41,98,255,0.4); padding:1px 5px; border-radius:3px; font-size:10px;">🌐 LIVE</span>`;

                if (!param || !param.time || !param.seriesData) {
                    legEl.innerHTML = `<span style="font-weight: bold; color: #fff;">${curSym}</span> ${badge} <span style="color:#5b8cff;">[${stratName}]</span> <span style="color:#787b86;">Gráfico Cuantitativo Dedicado (Marcadores de Compra / Venta)</span>`;
                    return;
                }
                const d = param.seriesData.get(this.backtestCandleSeries);
                if (d) {
                    const diff = d.close - d.open;
                    const isUp = diff >= 0;
                    const color = isUp ? '#089981' : '#f23645';
                    legEl.innerHTML = `<span style="font-weight: bold; color: #fff;">${curSym}</span> ${badge} <span style="color:#5b8cff;">[${stratName}]</span> O:<span style="color:${color};">${this.formatPrecio(d.open)}</span> H:<span style="color:${color};">${this.formatPrecio(d.high)}</span> L:<span style="color:${color};">${this.formatPrecio(d.low)}</span> C:<span style="color:${color};">${this.formatPrecio(d.close)}</span>`;
                }
            });

            if (!this.backtestResizeObserver && typeof ResizeObserver !== 'undefined') {
                this.backtestResizeObserver = new ResizeObserver(() => this.resizeCharts());
                this.backtestResizeObserver.observe(container);
            }
        }
    }

    actualizarLeyendaBacktest(sym, stratName, isCsv, count) {
        const legEl = document.getElementById('backtest-chart-legend');
        if (!legEl) return;
        const badge = isCsv 
            ? `<span style="background:rgba(8,153,129,0.25); color:#089981; border:1px solid rgba(8,153,129,0.4); padding:2px 7px; border-radius:3px; font-size:11px; font-weight:bold;">📊 ARCHIVO HISTÓRICO CSV (${(count||0).toLocaleString()} velas)</span>` 
            : `<span style="background:rgba(41,98,255,0.2); color:#5b8cff; border:1px solid rgba(41,98,255,0.4); padding:2px 7px; border-radius:3px; font-size:11px;">🌐 MERCADO EN VIVO / API (${(count||0).toLocaleString()} velas)</span>`;
        legEl.innerHTML = `<span style="font-weight: bold; color: #fff;">${sym}</span> ${badge} <span style="color:#5b8cff;">[${stratName}]</span> <span style="color:#787b86;">Gráfico Cuantitativo Dedicado</span>`;
    }

    aplicarFiltroRangoCandles(rawCandles) {
        if (!Array.isArray(rawCandles) || rawCandles.length < 30) return rawCandles || [];
        if (!this.dateRangePreset || this.dateRangePreset === 'all') return rawCandles;
        if (typeof window !== 'undefined' && window.BacktestAnalytics && typeof window.BacktestAnalytics.filterCandlesByRange === 'function') {
            const filtered = window.BacktestAnalytics.filterCandlesByRange(rawCandles, this.dateRangePreset);
            return (filtered && filtered.length >= 30) ? filtered : rawCandles;
        }
        return rawCandles;
    }

    limpiarOverlaysEstrategia() {
        if (this.backtestChart && Array.isArray(this.btIndicatorSeries) && this.btIndicatorSeries.length > 0) {
            this.btIndicatorSeries.forEach(s => {
                try {
                    if (typeof this.backtestChart.removeSeries === 'function') {
                        this.backtestChart.removeSeries(s);
                    }
                } catch (e) {}
            });
        }
        this.btIndicatorSeries = [];
    }

    renderizarOverlaysEstrategia(candles, strat) {
        this.limpiarOverlaysEstrategia();
        if (!this.backtestChart || typeof this.backtestChart.addLineSeries !== 'function') return;
        if (!Array.isArray(candles) || candles.length < 15 || !strat) return;
        const ind = (typeof window !== 'undefined' && window.IndicatorsEngine) ? window.IndicatorsEngine : null;
        if (!ind) return;

        const addLine = (pts, color, lineStyle = 0) => {
            if (!Array.isArray(pts) || pts.length === 0) return;
            const cleanPts = pts.filter(p => p && Number.isFinite(p.time) && Number.isFinite(p.value));
            if (cleanPts.length === 0) return;
            try {
                const s = this.backtestChart.addLineSeries({
                    color,
                    lineWidth: 1,
                    lineStyle,
                    priceLineVisible: false,
                    lastValueVisible: false,
                    crosshairMarkerVisible: false
                });
                s.setData(cleanPts);
                this.btIndicatorSeries.push(s);
            } catch (e) {}
        };

        const stType = strat.strategyType || strat.id;
        const p = strat.params || {};
        if (stType === 'cruce_ema' || stType === 'ema_cross') {
            if (ind.calcularEMA) {
                addLine(ind.calcularEMA(candles, p.fastPeriod || 20), '#ff9800');
                addLine(ind.calcularEMA(candles, p.slowPeriod || 50), '#2962ff');
            }
        } else if (stType === 'rsi_reversion') {
            if (ind.calcularEMA) addLine(ind.calcularEMA(candles, p.filterEma || 200), '#ff9800');
        } else if (stType === 'bollinger_bounce' || stType === 'btc_vcp' || stType === 'vcp_squeeze' || stType === 'squeeze_momentum') {
            if (ind.calcularBollinger) {
                const bb = ind.calcularBollinger(candles, p.bbPeriod || p.bbLength || p.period || 20, p.bbMult || p.mult || 2.0);
                addLine(bb.upper, 'rgba(33, 150, 243, 0.72)');
                addLine(bb.lower, 'rgba(33, 150, 243, 0.72)');
            }
            if ((stType === 'btc_vcp' || stType === 'vcp_squeeze') && ind.calcularEMA) {
                addLine(ind.calcularEMA(candles, p.emaPeriod || 200), '#ff9800');
            }
        } else if (!strat.isPine) {
            if (ind.calcularDonchian) {
                const don = ind.calcularDonchian(candles, p.donchianPeriod || p.entryPeriod || 20);
                addLine(don.upper, 'rgba(8, 153, 129, 0.65)', 2);
                addLine(don.lower, 'rgba(242, 54, 69, 0.65)', 2);
            }
        }
    }

    limpiarHighlightTrade() {
        if (this.backtestChart && this.tradeHighlightSeries) {
            try {
                if (typeof this.backtestChart.removeSeries === 'function') {
                    this.backtestChart.removeSeries(this.tradeHighlightSeries);
                }
            } catch (e) {}
        }
        this.tradeHighlightSeries = null;

        if (this.backtestCandleSeries && Array.isArray(this.tradePriceLines) && this.tradePriceLines.length > 0) {
            this.tradePriceLines.forEach(pl => {
                try {
                    if (typeof this.backtestCandleSeries.removePriceLine === 'function') {
                        this.backtestCandleSeries.removePriceLine(pl);
                    }
                } catch (e) {}
            });
        }
        this.tradePriceLines = [];

        if (this.dom && this.dom.btTradeFocusBanner) {
            this.dom.btTradeFocusBanner.style.display = 'none';
        }
    }

    renderizarSwitcherMultiActivo(symbolsList, candlesMap) {
        const switcher = this.dom ? this.dom.btMultiChartSwitcher : null;
        if (!switcher) return;
        const syms = Array.isArray(symbolsList) ? symbolsList.filter(s => candlesMap && candlesMap[s]) : [];
        if (!this.isMultiAsset || syms.length === 0) {
            switcher.style.display = 'none';
            switcher.innerHTML = '';
            return;
        }
        const esc = (v) => (typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.escapeHtml(v)
            : String(v || '').replace(/[<>"'&]/g, '');

        switcher.style.display = 'flex';
        switcher.innerHTML = syms.map(sym => {
            const activeCls = sym === this.currentChartSymbol ? ' active' : '';
            return `<button type="button" class="bt-sym-pill${activeCls}" data-bt-sym="${esc(sym)}">${esc(sym)}</button>`;
        }).join('');

        if (!switcher._hasMultiDelegate) {
            switcher._hasMultiDelegate = true;
            switcher.addEventListener('click', (e) => {
                const btn = e.target && e.target.closest ? e.target.closest('.bt-sym-pill') : null;
                if (!btn) return;
                const sym = btn.getAttribute('data-bt-sym');
                if (sym) this.cambiarGraficoMultiActivo(sym);
            });
        }
    }

    cambiarGraficoMultiActivo(sym) {
        const candles = this.multiAssetCandlesMap && this.multiAssetCandlesMap[sym];
        const strat = (this.lastBacktestResult && this.lastBacktestResult.strategy) || this.getEstrategiaActiva();
        if (!candles || candles.length === 0) {
            return;
        }

        this.garantizarBacktestChart();
        this.currentChartSymbol = sym;
        this.currentCandles = candles;
        this.limpiarHighlightTrade();

        if (this.backtestCandleSeries) {
            this.backtestCandleSeries.setData(candles);
        }
        this.renderizarOverlaysEstrategia(candles, strat);
        this.actualizarMarcadoresEnGrafico();
        if (this.backtestChart && this.backtestChart.timeScale()) {
            this.backtestChart.timeScale().fitContent();
        }
        const isSymCsv = !!(this.resolverDatasetCSV(sym));
        this.actualizarLeyendaBacktest(sym, (strat && strat.name) || 'Multi-Activo', isSymCsv, candles.length);

        const switcher = this.dom ? this.dom.btMultiChartSwitcher : null;
        if (switcher && typeof switcher.querySelectorAll === 'function') {
            switcher.querySelectorAll('.bt-sym-pill').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-bt-sym') === sym);
            });
        }
    }

    // =========================================================================
    // MOTOR CUANTITATIVO DE BACKTESTING
    // =========================================================================
    async ejecutarBacktest() {
        const strat = this.getEstrategiaActiva();
        if (!strat) return;

        this.monteCarloResult = null;
        this.needsRefresh = false;
        this.limpiarHighlightTrade();
        this.limpiarMarcadoresEnGrafico();

        // Comprobar si estamos en Modo Multi-Activo (respetando cambio manual en #bt-mode-select)
        if (this.isMultiAsset) {
            let symbolsList = [];
            if (this.dom.btMultiSymbolsInput && this.dom.btMultiSymbolsInput.value.trim()) {
                symbolsList = this.dom.btMultiSymbolsInput.value.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
            }
            if (symbolsList.length === 0) {
                symbolsList = (strat && strat.symbols && strat.symbols.length) ? strat.symbols : this.multiAssetSymbols;
            }
            await this.ejecutarBacktestMultiActivo(symbolsList, strat);
            return;
        }

        // Modo Mono-Activo
        const curSym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || window.currentSymbol || 'BTC-USD';
        const curTf = (this.dom.selectTf ? this.dom.selectTf.value : null) || window.currentInterval || '1h';

        // 1. PRIORIDAD MÁXIMA: Resolver si existe dataset CSV cargado en memoria (o alias compatible)
        let candles = null;
        let esDeCsv = false;
        const csvMatch = this.resolverDatasetCSV(curSym);

        if (csvMatch && csvMatch.candles && csvMatch.candles.length >= 10) {
            candles = csvMatch.candles;
            this.currentCandles = candles;
            this.currentCandlesSymbol = curSym;
            esDeCsv = true;
            console.log(`📊 Usando dataset CSV cargado en memoria para '${curSym}': ${candles.length} velas.`);
        } else {
            // 2. Si aún no está en memoria, buscar si existe archivo CSV en la carpeta local del proyecto
            const autoCsv = await this.intentarCargarCSVLocalParaSimbolo(curSym);
            if (autoCsv && autoCsv.length >= 10) {
                candles = autoCsv;
                this.currentCandles = candles;
                this.currentCandlesSymbol = curSym;
                esDeCsv = true;
                console.log(`📂 Auto-cargado dataset CSV desde disco para '${curSym}': ${candles.length} velas.`);
            } else {
                // 3. Fallback a velas en vivo / API / sintéticas respetando la temporalidad elegida
                candles = await this.obtenerVelasParaSimbolo(curSym, curTf);
                this.currentCandles = candles;
                this.currentCandlesSymbol = curSym;
                esDeCsv = false;
            }
        }

        candles = this.aplicarFiltroRangoCandles(candles);
        this.currentCandles = candles;

        if (!candles || candles.length < 30) {
            console.warn("⚠️ No hay suficientes velas para ejecutar el backtest (mínimo 30).");
            this.lastBacktestResult = {
                strategy: strat,
                trades: [],
                metrics: this.calcularMetricas([], this.executionProps.initialCapital, this.executionProps.initialCapital, 0, 0),
                isMultiAsset: false,
                symbol: curSym,
                candlesCount: candles ? candles.length : 0,
                isCsv: esDeCsv
            };
            this.renderizarResumenKPIs();
            this.renderizarTradeBlotter();
            return;
        }

        this.garantizarBacktestChart();
        this.renderizarSwitcherMultiActivo([], {});
        this.currentChartSymbol = curSym;
        if (this.backtestCandleSeries && candles.length > 0) {
            this.backtestCandleSeries.setData(candles);
            this.renderizarOverlaysEstrategia(candles, strat);
            if (this.backtestChart && this.backtestChart.timeScale()) {
                this.backtestChart.timeScale().fitContent();
            }
        }

        this.actualizarLeyendaBacktest(curSym, strat.name, esDeCsv, candles.length);

        // Ejecutar en motor nativo Rust (para Live, CSV y Pine Script) cuando el runtime Tauri esté disponible
        const invoke = this._getTauriInvoke();
        if (invoke) {
            try {
                const rustConfig = this.construirRustConfig(strat, this.executionProps);
                if (rustConfig) {
                    const rustResult = await invoke('ejecutar_backtest_cuantitativo', {
                        config: rustConfig,
                        candles: candles
                    });
                    if (rustResult && rustResult.metrics) {
                        this.procesarResultadoRust(rustResult, strat, candles, curSym, esDeCsv);
                        return;
                    }
                }
            } catch (err) {
                console.warn("Fallo o fallback del motor Rust, ejecutando en motor JS local:", err);
            }
        }

        // Ejecutar en motor JS local de alta velocidad (Navegador / Fallback / Estrategias sin mapeo Rust)
        this.ejecutarBacktestJS(candles, strat, curSym, esDeCsv);
    }

    async obtenerVelasParaSimbolo(sym, tf = null) {
        const curTf = tf || (this.dom.selectTf ? this.dom.selectTf.value : null) || window.currentInterval || '1h';

        // Prioridad 1: Dataset CSV en memoria
        const csvMatch = this.resolverDatasetCSV(sym);
        if (csvMatch && csvMatch.candles && csvMatch.candles.length >= 10) {
            return csvMatch.candles;
        }

        // Prioridad 2: Auto-carga desde archivo CSV en disco si existe
        const autoCsv = await this.intentarCargarCSVLocalParaSimbolo(sym);
        if (autoCsv && autoCsv.length >= 10) {
            return autoCsv;
        }

        // Prioridad 3: Historial en memoria de la ventana principal sólo si coincide símbolo Y temporalidad
        const mainTf = window.currentInterval || '1h';
        if (sym === window.currentSymbol && curTf === mainTf && window.historialVelas && window.historialVelas.length >= 30) {
            return window.historialVelas;
        }

        // Prioridad 4: Invoke de Tauri
        const invoke = (window.__TAURI__ && window.__TAURI__.core) ? window.__TAURI__.core.invoke : (window.__TAURI__ ? window.__TAURI__.invoke : null);
        if (invoke) {
            try {
                const fetched = await invoke('cargar_historial', { simbolo: sym, intervalo: curTf });
                if (fetched && fetched.length >= 30) return fetched;
            } catch(e) {}
        }

        // Prioridad 5: API de servidor local
        if (!invoke) {
            try {
                const resp = await fetch(`/api/history?symbol=${encodeURIComponent(sym)}&interval=${encodeURIComponent(curTf)}`);
                if (resp.ok) {
                    const data = await resp.json();
                    if (Array.isArray(data) && data.length >= 30) return data;
                }
            } catch(e) {}
        }

        // Prioridad 6: Generador sintético de pruebas (no devolver velas 1h de Live si el TF pedido difiere)
        if (typeof window.generarVelasSinteticasGenericas === 'function') {
            return window.generarVelasSinteticasGenericas(sym, 300);
        }
        return (sym === window.currentSymbol && curTf === mainTf) ? (window.historialVelas || []) : [];
    }

    async ejecutarBacktestMultiActivo(symbolsList, strat) {
        if (!symbolsList || symbolsList.length === 0) {
            symbolsList = ['BTC-USD', 'ETH-USD', 'XAUUSD'];
        }

        this.monteCarloResult = null;
        this.needsRefresh = false;
        const curTf = (this.dom.selectTf ? this.dom.selectTf.value : null) || window.currentInterval || '1h';
        console.log(`🌐 Ejecutando Backtest Multi-Activo en ${symbolsList.length} activos:`, symbolsList);
        const totalCapital = this.executionProps.initialCapital || 10000;
        const capPerSymbol = totalCapital / symbolsList.length;

        let allTrades = [];
        const breakdown = {};
        const candlesMap = {};
        let firstCandles = null;
        let firstSymbol = null;

        let csvMatchesCount = 0;
        for (const sym of symbolsList) {
            const isSymCsv = !!(this.resolverDatasetCSV(sym));
            if (isSymCsv) csvMatchesCount++;

            let candles = await this.obtenerVelasParaSimbolo(sym, curTf);
            candles = this.aplicarFiltroRangoCandles(candles);
            if (!candles || candles.length < 30) {
                console.warn(`⚠️ Omitiendo ${sym}: velas insuficientes (${candles ? candles.length : 0}).`);
                continue;
            }

            candlesMap[sym] = candles;
            if (!firstCandles) {
                firstCandles = candles;
                firstSymbol = sym;
            }

            const sim = this.simularTradesParaVelas(candles, strat, sym, capPerSymbol);
            const symTrades = sim.trades;

            const wins = symTrades.filter(t => t.pnl > 0).length;
            const netPnL = symTrades.reduce((sum, t) => sum + t.pnl, 0);

            breakdown[sym] = {
                symbol: sym,
                candlesCount: candles.length,
                totalTrades: symTrades.length,
                wins: wins,
                winRate: symTrades.length > 0 ? (wins / symTrades.length) * 100 : 0,
                netPnL: netPnL,
                returnPct: capPerSymbol > 0 ? (netPnL / capPerSymbol) * 100 : 0
            };

            allTrades.push(...symTrades);
        }

        this.multiAssetCandlesMap = candlesMap;
        // Si tenemos velas de al menos un símbolo, dibujarlas en el chart dedicado del tester
        this.garantizarBacktestChart();
        this.currentChartSymbol = firstSymbol;
        if (firstCandles && this.backtestCandleSeries) {
            this.currentCandles = firstCandles;
            this.backtestCandleSeries.setData(firstCandles);
            this.renderizarOverlaysEstrategia(firstCandles, strat);
            if (this.backtestChart && this.backtestChart.timeScale()) {
                this.backtestChart.timeScale().fitContent();
            }
        }
        const totalCandlesCount = Object.values(candlesMap).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
        this.renderizarSwitcherMultiActivo(symbolsList, candlesMap);

        this.actualizarLeyendaBacktest(symbolsList.join(' / '), strat.name, csvMatchesCount > 0, totalCandlesCount);

        if (allTrades.length === 0) {
            console.warn("⚠️ No se generaron operaciones en la cesta multi-activo.");
            this.lastBacktestResult = {
                strategy: strat,
                trades: [],
                metrics: this.calcularMetricas([], totalCapital, totalCapital, 0, 0),
                isMultiAsset: true,
                symbols: symbolsList,
                breakdown: breakdown,
                candlesCount: totalCandlesCount,
                isCsv: csvMatchesCount > 0,
                csvCount: csvMatchesCount
            };
            if (this.dom.tradesCountBadge) {
                this.dom.tradesCountBadge.innerText = '0 Operaciones';
            }
            this.renderizarResumenKPIs();
            this.renderizarTradeBlotter();
            return;
        }

        // Ordenar cronológicamente todas las operaciones de la cartera por momento de salida
        allTrades.sort((a, b) => (a.exitTime || 0) - (b.exitTime || 0));

        // Re-calcular IDs y curva de capital consolidada del portafolio
        let portfolioBalance = totalCapital;
        let peakBalance = portfolioBalance;
        let maxDDUSD = 0;
        let maxDDPct = 0;

        allTrades.forEach((t, idx) => {
            t.id = idx + 1;
            portfolioBalance += t.pnl;
            if (portfolioBalance > peakBalance) peakBalance = portfolioBalance;
            const dd = peakBalance - portfolioBalance;
            const ddPct = peakBalance > 0 ? (dd / peakBalance) * 100 : 0;
            t.cumulativeBalance = portfolioBalance;
            t.drawdownPct = ddPct;
            if (dd > maxDDUSD) maxDDUSD = dd;
            if (ddPct > maxDDPct) maxDDPct = ddPct;
        });

        const portfolioMetrics = this.calcularMetricas(allTrades, totalCapital, portfolioBalance, maxDDUSD, maxDDPct);
        const oosReport = (this.oosSplitPct > 0 && firstCandles && typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.computeInSampleOutOfSampleSplit(allTrades, firstCandles, totalCapital, this.oosSplitPct)
            : null;

        this.lastBacktestResult = {
            strategy: strat,
            trades: allTrades,
            metrics: portfolioMetrics,
            candles: firstCandles || [],
            oosReport,
            isMultiAsset: true,
            symbols: symbolsList,
            breakdown: breakdown,
            candlesCount: totalCandlesCount,
            isCsv: csvMatchesCount > 0,
            csvCount: csvMatchesCount
        };

        this.renderizarResumenKPIs();
        this.renderizarTradeBlotter();
        if (this.activeTab === 'tab-curva') {
            this.garantizarChartsCurvaCapital();
        }
        this.actualizarMarcadoresEnGrafico();

        if (this.dom.tradesCountBadge) {
            this.dom.tradesCountBadge.innerText = `${allTrades.length} Operaciones`;
        }

        console.log(`✅ Backtest Multi-Activo completado: ${allTrades.length} operaciones consolidadas en ${symbolsList.length} activos. PnL Total: $${portfolioMetrics.netProfit.toFixed(2)} (${portfolioMetrics.returnPct.toFixed(2)}%).`);
    }

    construirRustConfig(strat, props) {
        let rustStratName = null;
        let params = {};
        const p = (strat && strat.params) ? strat.params : {};
        const stId = (strat && (strat.strategyType || strat.id)) || '';

        if (stId === 'cruce_ema' || stId === 'ema_cross') {
            rustStratName = 'MA_CROSS_MOMENTUM';
            params = {
                ema_fast: p.fastPeriod || 20,
                ema_slow: p.slowPeriod || 50,
                sl_pct: Number.isFinite(Number(p.stopLossPct)) ? Number(p.stopLossPct) : 2.0,
                tp_pct: Number.isFinite(Number(p.takeProfitPct)) ? Number(p.takeProfitPct) : 4.0,
                use_trailing: !!p.useTrailing,
                trailing_pct: Number.isFinite(Number(p.trailingPct)) ? Number(p.trailingPct) : 1.5,
                disable_atr_filter: true
            };
        } else if (stId === 'btc_vcp' || stId === 'vcp_squeeze') {
            rustStratName = 'BTC_VCP_SQUEEZE';
            params = {
                ema_trend: p.emaPeriod || 200,
                bb_period: p.bbPeriod || 20,
                bb_mult: p.bbMult || 2.0,
                bbw_threshold: 0.045,
                donchian_period: p.donchianPeriod || 24,
                sl_atr_mult: p.stopLossAtr || 1.25,
                tp_atr_mult: p.takeProfitAtr || 3.0,
                use_trailing: !!p.useTrailing,
                trailing_pct: Number.isFinite(Number(p.trailingPct)) ? Number(p.trailingPct) : undefined
            };
        } else if (stId === 'gold_ao') {
            rustStratName = 'GOLD_AO_BREAKOUT';
            params = {
                donchian_period: p.donchianPeriod || 24,
                sl_atr_mult: p.stopLossAtr || 1.5,
                tp_atr_mult: p.takeProfitAtr || 2.5,
                use_trailing: !!p.useTrailing,
                trailing_pct: Number.isFinite(Number(p.trailingPct)) ? Number(p.trailingPct) : undefined
            };
        } else if (stId === 'eurusd_vcp') {
            rustStratName = 'EURUSD_VCP_BREAKOUT';
            params = {
                donchian_period: p.donchianPeriod || 10,
                vcp_threshold: p.squeezeRatioMax || 2.5,
                sl_atr_mult: p.stopLossAtr || 1.0,
                tp_atr_mult: p.takeProfitAtr || 3.0,
                use_trailing: !!p.useTrailing,
                trailing_pct: Number.isFinite(Number(p.trailingPct)) ? Number(p.trailingPct) : undefined
            };
        } else if (strat && strat.isPine && strat.pineCode) {
            rustStratName = 'CUSTOM_RULES';
            params = {
                custom_script: strat.pineCode,
                sl_atr_mult: Number.isFinite(Number(p.stopLossAtr)) ? Number(p.stopLossAtr) : 1.5,
                tp_atr_mult: Number.isFinite(Number(p.takeProfitAtr)) ? Number(p.takeProfitAtr) : 2.5
            };
        } else if (strat && strat.isCustom && strat.rules) {
            rustStratName = 'CUSTOM_RULES';
            params = { custom_rules: strat.rules };
        }

        if (!rustStratName) return null;

        const initCap = (props && Number.isFinite(Number(props.initialCapital)) && Number(props.initialCapital) > 0)
            ? Number(props.initialCapital) : 10000;
        const spreadVal = (props && Number.isFinite(Number(props.spread)) && Number(props.spread) >= 0)
            ? Number(props.spread) : 0;
        const slipTicks = (props && props.slippageTicks !== undefined && Number.isFinite(Number(props.slippageTicks)) && Number(props.slippageTicks) >= 0)
            ? Number(props.slippageTicks) : 1;
        const commVal = (props && props.commissionPct !== undefined && Number.isFinite(Number(props.commissionPct)) && Number(props.commissionPct) >= 0)
            ? Number(props.commissionPct) : 0.06;
        const orderVal = (props && props.orderValue !== undefined && Number.isFinite(Number(props.orderValue)) && Number(props.orderValue) > 0)
            ? Number(props.orderValue) : 10;

        return {
            strategy: rustStratName,
            initial_balance: initCap,
            spread: {
                spread_type: 'points',
                value: spreadVal
            },
            slippage: {
                slippage_type: 'percent',
                value: slipTicks * 0.01
            },
            commission: {
                commission_type: 'percent',
                value: commVal
            },
            sizing: {
                mode: (props && props.orderType === 'fixed') ? 'fixed_amount' : 'percent_of_equity',
                value: orderVal
            },
            allow_long: !props || props.direction !== 'short',
            allow_short: !props || props.direction !== 'long',
            max_open_positions: 1,
            params: params
        };
    }

    procesarResultadoRust(rustResult, strat, candles, curSym = 'BTC-USD', isCsv = false) {
        const initCap = this.executionProps.initialCapital || 10000;
        let peakBal = initCap;
        const trades = (rustResult.trades || []).map((t, idx) => {
            const bal = Number.isFinite(t.balance_after) ? t.balance_after : initCap;
            if (bal > peakBal) peakBal = bal;
            const ddPct = peakBal > 0 ? Math.max(0, ((peakBal - bal) / peakBal) * 100) : 0;
            return {
                id: t.id || (idx + 1),
                symbol: curSym,
                type: String(t.direction || 'LONG').toUpperCase(),
                signal: (strat && strat.name) || 'Estrategia Rust',
                entryTime: t.entry_time,
                entryPrice: t.entry_price,
                exitTime: t.exit_time,
                exitPrice: t.exit_price,
                exitReason: t.exit_reason,
                contracts: t.qty,
                sizeUSD: (t.qty || 0) * (t.entry_price || 0),
                commission: t.commission || 0,
                grossPnL: t.gross_pnl || 0,
                pnl: t.net_pnl || 0,
                returnPct: t.pnl_pct || 0,
                cumulativeBalance: bal,
                drawdownPct: ddPct
            };
        });

        const eqCurve = Array.isArray(rustResult.equity_curve) ? rustResult.equity_curve : [];
        const rm = rustResult.metrics || {};
        const norm = (typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.normalizeMetrics({
                initialCapital: initCap,
                netProfit: rm.net_profit,
                returnPct: rm.return_pct,
                profitFactor: rm.profit_factor,
                winRate: rm.win_rate,
                maxDrawdownUSD: rm.max_drawdown,
                maxDrawdownPct: rm.max_drawdown_pct,
                sharpe: rm.sharpe_ratio,
                sortino: rm.sortino_ratio,
                totalTrades: rm.total_trades,
                winningTrades: rm.win_trades,
                losingTrades: rm.loss_trades,
                avgTrade: rm.avg_trade,
                avgWin: rm.avg_win,
                avgLoss: rm.avg_loss,
                maxLossStreak: rm.max_consecutive_losses
            }, trades, initCap, eqCurve)
            : this.calcularMetricas(trades, initCap, initCap + (rm.net_profit || 0), rm.max_drawdown || 0, rm.max_drawdown_pct || 0);

        const oosReport = (this.oosSplitPct > 0 && typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.computeInSampleOutOfSampleSplit(trades, candles, initCap, this.oosSplitPct)
            : null;

        this.lastBacktestResult = {
            strategy: strat,
            trades,
            metrics: norm,
            candles: candles,
            candlesCount: candles.length,
            rustEquityCurve: eqCurve,
            equityCurve: eqCurve,
            oosReport,
            isMultiAsset: false,
            symbol: curSym,
            isCsv: isCsv
        };

        this.renderizarResumenKPIs();
        this.renderizarTradeBlotter();
        if (this.activeTab === 'tab-curva') {
            this.garantizarChartsCurvaCapital();
        }
        this.actualizarMarcadoresEnGrafico();
        if (this.dom.tradesCountBadge) {
            this.dom.tradesCountBadge.innerText = `${trades.length} Operaciones`;
        }
    }

    _getTauriInvoke() {
        if (typeof window === 'undefined' || !window.__TAURI__) return null;
        if (window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
            return window.__TAURI__.core.invoke;
        }
        return typeof window.__TAURI__.invoke === 'function' ? window.__TAURI__.invoke : null;
    }

    normalizarClaveBotMT5(raw) {
        if (!raw) return '';
        let s = String(raw).trim();
        const leaf = s.split(/[\\/]/).pop() || s;
        s = leaf
            .replace(/\.(ex5|mq5|json|txt)$/i, '')
            .replace(/🤖|🏛️|🌲|⚡/g, '')
            .replace(/\[mt5\]/gi, '')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');
        return s;
    }

    simularTradesParaVelas(candles, strat, symbol = 'BTC-USD', initialCapital = 10000) {
        const props = this.executionProps;
        let capital = initialCapital;
        let peakCapital = capital;
        let maxDrawdownUSD = 0;
        let maxDrawdownPct = 0;

        const trades = [];
        let posicionActual = null; // { type: 'LONG'|'SHORT', entryPrice, entryTime, sizeUSD, contracts, stopLoss, takeProfit }

        // Indicadores según estrategia
        const ind = window.IndicatorsEngine || {};
        let seriesA = [], seriesB = [], seriesC = [];
        const stType = strat.strategyType || strat.id;

        if (stType === 'cruce_ema' || stType === 'ema_cross') {
            seriesA = ind.calcularEMA ? ind.calcularEMA(candles, (strat.params && strat.params.fastPeriod) || 20) : [];
            seriesB = ind.calcularEMA ? ind.calcularEMA(candles, (strat.params && strat.params.slowPeriod) || 50) : [];
        } else if (stType === 'squeeze_momentum' || stType === 'sqz_momentum') {
            const sqz = ind.calcularSqueezeMomentum ? ind.calcularSqueezeMomentum(candles, (strat.params && strat.params.bbLength) || 20, (strat.params && strat.params.bbMult) || 2.0, (strat.params && strat.params.kcLength) || 20, (strat.params && strat.params.kcMult) || 1.5) : { histogram: [], dots: [] };
            seriesA = sqz.histogram;
            seriesB = sqz.dots;
        } else if (stType === 'rsi_reversion') {
            seriesA = ind.calcularRSI ? ind.calcularRSI(candles, (strat.params && strat.params.period) || 14) : [];
            seriesB = ind.calcularEMA ? ind.calcularEMA(candles, (strat.params && strat.params.filterEma) || 200) : [];
        } else if (stType === 'macd_trend') {
            const macd = ind.calcularMACD ? ind.calcularMACD(candles, (strat.params && strat.params.fastP) || 12, (strat.params && strat.params.slowP) || 26, (strat.params && strat.params.sigP) || 9) : { macdLine: [], signalLine: [], histogram: [] };
            seriesA = macd.macdLine;
            seriesB = macd.signalLine;
            seriesC = macd.histogram;
        } else if (stType === 'donchian_breakout') {
            const don = ind.calcularDonchian ? ind.calcularDonchian(candles, (strat.params && strat.params.entryPeriod) || (strat.params && strat.params.donchianPeriod) || 20) : { upper: [], lower: [] };
            const donExit = ind.calcularDonchian ? ind.calcularDonchian(candles, (strat.params && strat.params.exitPeriod) || 10) : { upper: [], lower: [] };
            const atr = ind.calcularATR ? ind.calcularATR(candles, (strat.params && strat.params.atrPeriod) || 14) : [];
            seriesA = don.upper;
            seriesB = don.lower;
            seriesC = { exitUpper: donExit.upper, exitLower: donExit.lower, atr };
        } else if (stType === 'bollinger_bounce') {
            const bb = ind.calcularBollinger ? ind.calcularBollinger(candles, (strat.params && strat.params.period) || 20, (strat.params && strat.params.mult) || 2.0) : { upper: [], basis: [], lower: [] };
            seriesA = bb.upper;
            seriesB = bb.basis;
            seriesC = bb.lower;
        } else if (stType === 'btc_vcp' || stType === 'vcp_squeeze') {
            const bb = ind.calcularBollinger ? ind.calcularBollinger(candles, (strat.params && strat.params.bbPeriod) || 20, (strat.params && strat.params.bbMult) || 2.0) : { upper: [], basis: [], lower: [] };
            const ema = ind.calcularEMA ? ind.calcularEMA(candles, (strat.params && strat.params.emaPeriod) || 200) : [];
            const don = ind.calcularDonchian ? ind.calcularDonchian(candles, (strat.params && strat.params.donchianPeriod) || 24) : { upper: [], lower: [] };
            const atr = ind.calcularATR ? ind.calcularATR(candles, (strat.params && strat.params.atrPeriod) || 14) : [];
            seriesA = bb.upper;
            seriesB = ema;
            seriesC = { donUpper: don.upper, bbLower: bb.lower, bbBasis: bb.basis, atr };
        } else if (stType === 'gold_ao' || stType === 'eurusd_vcp') {
            const don = ind.calcularDonchian ? ind.calcularDonchian(candles, (strat.params && strat.params.donchianPeriod) || 24) : { upper: [], lower: [] };
            const atr = ind.calcularATR ? ind.calcularATR(candles, (strat.params && strat.params.atrPeriod) || 14) : [];
            const fastEma = ind.calcularEMA ? ind.calcularEMA(candles, 5) : [];
            const slowEma = ind.calcularEMA ? ind.calcularEMA(candles, 34) : [];
            seriesA = don.upper;
            seriesB = don.lower;
            seriesC = { atr, fastEma, slowEma };
        } else if (stType === 'gold_rush') {
            const gann = ind.calcularGannHiLo ? ind.calcularGannHiLo(candles, (strat.params && strat.params.gannPeriod) || 5) : [];
            const don = ind.calcularDonchian ? ind.calcularDonchian(candles, (strat.params && strat.params.donchianPeriod) || 51) : { upper: [], lower: [] };
            const atr = ind.calcularATR ? ind.calcularATR(candles, (strat.params && strat.params.atrPeriod) || 14) : [];
            seriesA = gann;
            seriesB = don.upper;
            seriesC = { atr, donLower: don.lower };
        } else {
            // Estrategias institucionales multi-activo, portafolios cuantitativos (v21/v22) o bots personalizados
            const donPeriod = (strat.params && (strat.params.donchianPeriod || strat.params.entryPeriod || strat.params.bbPeriod)) || 20;
            const don = ind.calcularDonchian ? ind.calcularDonchian(candles, donPeriod) : { upper: [], lower: [] };
            const donExit = ind.calcularDonchian ? ind.calcularDonchian(candles, (strat.params && strat.params.exitPeriod) || 10) : { upper: [], lower: [] };
            const atr = ind.calcularATR ? ind.calcularATR(candles, (strat.params && strat.params.atrPeriod) || 14) : [];
            const fastEma = ind.calcularEMA ? ind.calcularEMA(candles, (strat.params && strat.params.fastPeriod) || 12) : [];
            const slowEma = ind.calcularEMA ? ind.calcularEMA(candles, (strat.params && strat.params.slowPeriod) || 26) : [];
            seriesA = don.upper;
            seriesB = don.lower;
            seriesC = { exitUpper: donExit.upper, exitLower: donExit.lower, atr, fastEma, slowEma };
        }

        // Indexar por tiempo para búsqueda O(1)
        const mapA = new Map(Array.isArray(seriesA) ? seriesA.map(p => [p.time, (p && p.trend !== undefined) ? p : p.value]) : []);
        const mapB = new Map(Array.isArray(seriesB) ? seriesB.map(p => [p.time, p.value]) : []);
        const mapC = new Map(Array.isArray(seriesC) ? seriesC.map(p => [p.time, p.value]) : []);
        const mapATR = (seriesC && seriesC.atr && Array.isArray(seriesC.atr)) ? new Map(seriesC.atr.map(p => [p.time, p.value])) : null;
        const mapFastEma = (seriesC && seriesC.fastEma && Array.isArray(seriesC.fastEma)) ? new Map(seriesC.fastEma.map(p => [p.time, p.value])) : null;
        const mapSlowEma = (seriesC && seriesC.slowEma && Array.isArray(seriesC.slowEma)) ? new Map(seriesC.slowEma.map(p => [p.time, p.value])) : null;
        const mapDonUpper = (seriesC && seriesC.donUpper && Array.isArray(seriesC.donUpper)) ? new Map(seriesC.donUpper.map(p => [p.time, p.value])) : null;
        const mapBbLower = (seriesC && seriesC.bbLower && Array.isArray(seriesC.bbLower)) ? new Map(seriesC.bbLower.map(p => [p.time, p.value])) : null;
        const mapBbBasis = (seriesC && seriesC.bbBasis && Array.isArray(seriesC.bbBasis)) ? new Map(seriesC.bbBasis.map(p => [p.time, p.value])) : null;
        const mapExitUpper = (seriesC && seriesC.exitUpper && Array.isArray(seriesC.exitUpper)) ? new Map(seriesC.exitUpper.map(p => [p.time, p.value])) : null;
        const mapExitLower = (seriesC && seriesC.exitLower && Array.isArray(seriesC.exitLower)) ? new Map(seriesC.exitLower.map(p => [p.time, p.value])) : null;
        let mapAO = null;
        if (stType === 'gold_ao' && Array.isArray(candles) && candles.length >= 34) {
            mapAO = new Map();
            let sum5 = 0;
            let sum34 = 0;
            const med = candles.map(cd => ((Number(cd.high) || 0) + (Number(cd.low) || 0)) / 2);
            for (let k = 0; k < candles.length; k++) {
                sum5 += med[k];
                sum34 += med[k];
                if (k >= 5) sum5 -= med[k - 5];
                if (k >= 34) sum34 -= med[k - 34];
                if (k >= 33) mapAO.set(candles[k].time, (sum5 / 5) - (sum34 / 34));
            }
        }
        const equityCurve = [];
        let pendingOrder = null;

        const slippagePct = ((props.slippageTicks || 0) * 0.0001);
        const halfSpread = (props.spread || 0) / 2;
        const commPct = ((props.commissionPct || 0) / 100);
        const recordBarEquity = (barCandle) => {
            let unrealized = 0;
            if (posicionActual) {
                const diff = posicionActual.type === 'LONG'
                    ? (barCandle.close - posicionActual.entryPrice)
                    : (posicionActual.entryPrice - barCandle.close);
                unrealized = diff * posicionActual.contracts;
            }
            const curEq = capital + unrealized;
            if (curEq > peakCapital) peakCapital = curEq;
            const curDD = Math.max(0, peakCapital - curEq);
            const curDDPct = peakCapital > 0 ? (curDD / peakCapital) * 100 : 0;
            if (curDD > maxDrawdownUSD) maxDrawdownUSD = curDD;
            if (curDDPct > maxDrawdownPct) maxDrawdownPct = curDDPct;
            equityCurve.push({
                time: barCandle.time,
                balance: capital,
                equity: curEq,
                drawdown_pct: curDDPct
            });
        };
        if (candles.length > 0) recordBarEquity(candles[0]);
        if (candles.length > 1) recordBarEquity(candles[1]);

        // Bucle cronológico de velas
        for (let i = 2; i < candles.length; i++) {
            const c = candles[i];
            const prevC = candles[i - 1];
            const t = c.time;
            const prevT = prevC.time;

            // 1. Evaluar salida de posición existente si la hay (solo a partir de i > entryIndex)
            if (posicionActual && i > posicionActual.entryIndex) {
                let cerrar = false;
                let exitReason = '';
                let exitPrice = c.close;

                // Salida por Stop Loss o Take Profit Intrabar (con protección de gap en apertura)
                if (posicionActual.type === 'LONG') {
                    if (posicionActual.takeProfit && c.open >= posicionActual.takeProfit) {
                        cerrar = true;
                        exitPrice = c.open;
                        exitReason = 'Take Profit';
                    } else if (posicionActual.stopLoss && c.open <= posicionActual.stopLoss) {
                        cerrar = true;
                        exitPrice = c.open;
                        exitReason = 'Stop Loss';
                    } else if (posicionActual.stopLoss && c.low <= posicionActual.stopLoss) {
                        cerrar = true;
                        exitPrice = posicionActual.stopLoss;
                        exitReason = 'Stop Loss';
                    } else if (posicionActual.takeProfit && c.high >= posicionActual.takeProfit) {
                        cerrar = true;
                        exitPrice = posicionActual.takeProfit;
                        exitReason = 'Take Profit';
                    }
                } else if (posicionActual.type === 'SHORT') {
                    if (posicionActual.takeProfit && c.open <= posicionActual.takeProfit) {
                        cerrar = true;
                        exitPrice = c.open;
                        exitReason = 'Take Profit';
                    } else if (posicionActual.stopLoss && c.open >= posicionActual.stopLoss) {
                        cerrar = true;
                        exitPrice = c.open;
                        exitReason = 'Stop Loss';
                    } else if (posicionActual.stopLoss && c.high >= posicionActual.stopLoss) {
                        cerrar = true;
                        exitPrice = posicionActual.stopLoss;
                        exitReason = 'Stop Loss';
                    } else if (posicionActual.takeProfit && c.low <= posicionActual.takeProfit) {
                        cerrar = true;
                        exitPrice = posicionActual.takeProfit;
                        exitReason = 'Take Profit';
                    }
                }

                // Salidas técnicas por señal opuesta
                if (!cerrar) {
                    if (stType === 'cruce_ema' || stType === 'ema_cross') {
                        const fast = mapA.get(t), slow = mapB.get(t);
                        const prevFast = mapA.get(prevT), prevSlow = mapB.get(prevT);
                        if (posicionActual.type === 'LONG' && prevFast >= prevSlow && fast < slow) {
                            cerrar = true; exitPrice = c.close; exitReason = 'Cruce Bajista EMA';
                        } else if (posicionActual.type === 'SHORT' && prevFast <= prevSlow && fast > slow) {
                            cerrar = true; exitPrice = c.close; exitReason = 'Cruce Alcista EMA';
                        }
                    } else if (stType === 'donchian_breakout' && mapExitLower) {
                        const exitLow = mapExitLower.get(prevT);
                        const exitUp = mapExitUpper ? mapExitUpper.get(prevT) : null;
                        if (posicionActual.type === 'LONG' && exitLow !== undefined && c.close < exitLow) {
                            cerrar = true; exitPrice = c.close; exitReason = 'Ruptura Salida Donchian';
                        } else if (posicionActual.type === 'SHORT' && exitUp !== undefined && c.close > exitUp) {
                            cerrar = true; exitPrice = c.close; exitReason = 'Ruptura Salida Donchian';
                        }
                    } else if (stType === 'bollinger_bounce') {
                        const basis = mapB.get(t);
                        if (basis && ((posicionActual.type === 'LONG' && c.close >= basis) || (posicionActual.type === 'SHORT' && c.close <= basis))) {
                            cerrar = true; exitPrice = c.close; exitReason = 'Objetivo Media Central';
                        }
                    } else if (stType === 'gold_rush') {
                        const barsHeld = i - (posicionActual.entryIndex !== undefined ? posicionActual.entryIndex : i);
                        const timeExitLimit = (strat.params && strat.params.timeExitBars) || 5;
                        if (barsHeld >= timeExitLimit) {
                            cerrar = true;
                            exitPrice = c.close;
                            exitReason = `Time Exit (${timeExitLimit} velas)`;
                        }
                    }
                }

                // Ejecutar Cierre con spread y slippage
                if (cerrar) {
                    const finalExitPrice = posicionActual.type === 'LONG' 
                        ? (exitPrice * (1 - slippagePct) - halfSpread)
                        : (exitPrice * (1 + slippagePct) + halfSpread);

                    const priceDiff = posicionActual.type === 'LONG' 
                        ? (finalExitPrice - posicionActual.entryPrice)
                        : (posicionActual.entryPrice - finalExitPrice);

                    const grossPnL = priceDiff * posicionActual.contracts;
                    const commission = (posicionActual.entryPrice * posicionActual.contracts * commPct) +
                                       (finalExitPrice * posicionActual.contracts * commPct);
                    const netPnL = grossPnL - commission;
                    const returnPct = posicionActual.sizeUSD > 0 ? (netPnL / posicionActual.sizeUSD) * 100 : 0;

                    capital += netPnL;
                    if (capital > peakCapital) peakCapital = capital;
                    const currentDD = peakCapital - capital;
                    const currentDDPct = peakCapital > 0 ? (currentDD / peakCapital) * 100 : 0;
                    if (currentDD > maxDrawdownUSD) maxDrawdownUSD = currentDD;
                    if (currentDDPct > maxDrawdownPct) maxDrawdownPct = currentDDPct;

                    trades.push({
                        id: trades.length + 1,
                        symbol: symbol,
                        type: posicionActual.type,
                        signal: posicionActual.signal,
                        entryTime: posicionActual.entryTime,
                        entryPrice: posicionActual.entryPrice,
                        exitTime: t,
                        exitPrice: finalExitPrice,
                        exitReason: exitReason,
                        contracts: posicionActual.contracts,
                        sizeUSD: posicionActual.sizeUSD,
                        commission: commission,
                        grossPnL: grossPnL,
                        pnl: netPnL,
                        returnPct: returnPct,
                        stopLoss: posicionActual.stopLoss,
                        takeProfit: posicionActual.takeProfit,
                        cumulativeBalance: capital,
                        drawdownPct: currentDDPct
                    });

                    posicionActual = null;
                    recordBarEquity(c);
                    continue;
                }

                // Trailing Stop sin sesgo de anticipación (se ajusta tras evaluar SL/TP intrabar)
                const trPct = Number(strat && strat.params && strat.params.trailingPct);
                if (strat && strat.params && strat.params.useTrailing && Number.isFinite(trPct) && trPct > 0) {
                    if (posicionActual.type === 'LONG') {
                        const cand = Math.max(0.00001, c.high * (1 - trPct / 100));
                        posicionActual.stopLoss = posicionActual.stopLoss ? Math.max(posicionActual.stopLoss, cand) : cand;
                    } else {
                        const cand = c.low * (1 + trPct / 100);
                        posicionActual.stopLoss = posicionActual.stopLoss ? Math.min(posicionActual.stopLoss, cand) : cand;
                    }
                }
            }

            // 2. Si no hay posición abierta, evaluar entrada
            if (!posicionActual) {
                if (stType === 'gold_rush') {
                    // Gestionar orden pendiente Buy Stop existente
                    if (pendingOrder) {
                        if (i > pendingOrder.expiryIndex) {
                            pendingOrder = null; // Expirada (10 velas)
                        } else if (c.high >= pendingOrder.entryLevel) {
                            // Disparo de orden Buy Stop
                            const execPrice = Math.max(pendingOrder.entryLevel, c.open) * (1 + slippagePct) + halfSpread;
                            const slPrice = pendingOrder.slLevel;
                            let sizeUSD = props.orderType === 'percent' 
                                ? (capital * (props.orderValue / 100))
                                : Math.min(props.orderValue, capital);
                            sizeUSD = Math.min(capital, Math.max(10, sizeUSD));
                            const contracts = sizeUSD / execPrice;

                            posicionActual = {
                                type: 'LONG',
                                signal: 'Buy Stop Trigger (Gann Pullback Breakout)',
                                entryTime: t,
                                entryIndex: i,
                                entryPrice: execPrice,
                                sizeUSD,
                                contracts,
                                stopLoss: slPrice,
                                takeProfit: null
                            };
                            pendingOrder = null;
                        }
                    }

                    // Si no hay posición ni orden pendiente, buscar Setup
                    if (!posicionActual && !pendingOrder) {
                        let inSession = true;
                        if (strat.params && strat.params.filterSession) {
                            let barHour = 12;
                            if (typeof t === 'number') {
                                barHour = new Date(t * 1000).getUTCHours();
                            } else if (typeof t === 'string' && t.includes(':')) {
                                barHour = new Date(t).getUTCHours();
                            }
                            const sStart = strat.params.sessionStart !== undefined ? strat.params.sessionStart : 6;
                            const sEnd = strat.params.sessionEnd !== undefined ? strat.params.sessionEnd : 19;
                            inSession = (barHour >= sStart && barHour <= sEnd);
                        }

                        if (inSession && i >= 15) {
                            const gannDataPrev = mapA.get(prevT);
                            const prevTrend = gannDataPrev ? (gannDataPrev.trend !== undefined ? gannDataPrev.trend : gannDataPrev) : 0;
                            const rollingHighPrev = mapB.get(prevT);

                            if (rollingHighPrev && prevTrend === -1) {
                                let recentHigh = 0;
                                const lookback = Math.min(15, i);
                                for (let k = 1; k <= lookback; k++) {
                                    if (candles[i - k].high > recentHigh) recentHigh = candles[i - k].high;
                                }

                                const threshold = 1 - (((strat.params && strat.params.donchianThresholdPct) || 0.5) / 100);
                                const wasAtHighs = (recentHigh >= rollingHighPrev * threshold);

                                if (wasAtHighs) {
                                    const swingHigh = recentHigh;
                                    const atrVal = (mapATR && (mapATR.get(prevT) || mapATR.get(t))) ? (mapATR.get(prevT) || mapATR.get(t)) : (c.high - c.low);
                                    const slDistance = atrVal * ((strat.params && strat.params.atrStopMult) || 1.5);
                                    const slLevel = swingHigh - slDistance;

                                    pendingOrder = {
                                        entryLevel: swingHigh,
                                        slLevel: slLevel,
                                        createdIndex: i,
                                        expiryIndex: i + ((strat.params && strat.params.orderExpiryBars) || 10)
                                    };
                                }
                            }
                        }
                    }
                    recordBarEquity(c);
                    continue; // Siguiente barra para gold_rush
                }

                let entrarLong = false;
                let entrarShort = false;
                let signalName = '';

                if (stType === 'cruce_ema' || stType === 'ema_cross') {
                    const fast = mapA.get(t), slow = mapB.get(t);
                    const prevFast = mapA.get(prevT), prevSlow = mapB.get(prevT);
                    if (prevFast <= prevSlow && fast > slow) {
                        entrarLong = true; signalName = 'Cruce Dorado EMA (Alcista)';
                    } else if (prevFast >= prevSlow && fast < slow) {
                        entrarShort = true; signalName = 'Cruce de Muerte EMA (Bajista)';
                    }
                } 
                else if (stType === 'squeeze_momentum' || stType === 'sqz_momentum') {
                    const hist = mapA.get(t);
                    const prevHist = mapA.get(prevT);
                    if (hist !== undefined && prevHist !== undefined) {
                        if (prevHist < 0 && hist >= 0) {
                            entrarLong = true; signalName = 'Disparo Squeeze Alcista';
                        } else if (prevHist > 0 && hist <= 0) {
                            entrarShort = true; signalName = 'Disparo Squeeze Bajista';
                        }
                    }
                }
                else if (stType === 'rsi_reversion') {
                    const rsi = mapA.get(t);
                    const prevRsi = mapA.get(prevT);
                    const emaTrend = mapB.get(t) || 0;
                    if (rsi !== undefined && prevRsi !== undefined) {
                        if (prevRsi <= ((strat.params && strat.params.oversold) || 30) && rsi > ((strat.params && strat.params.oversold) || 30) && c.close > emaTrend) {
                            entrarLong = true; signalName = 'Rebote Sobreventa RSI + Tendencia';
                        } else if (prevRsi >= ((strat.params && strat.params.overbought) || 70) && rsi < ((strat.params && strat.params.overbought) || 70) && c.close < emaTrend) {
                            entrarShort = true; signalName = 'Rechazo Sobrecompra RSI + Tendencia';
                        }
                    }
                }
                else if (stType === 'macd_trend') {
                    const macd = mapA.get(t), sig = mapB.get(t);
                    const prevMacd = mapA.get(prevT), prevSig = mapB.get(prevT);
                    if (prevMacd <= prevSig && macd > sig) {
                        entrarLong = true; signalName = 'Cruce Alcista MACD';
                    } else if (prevMacd >= prevSig && macd < sig) {
                        entrarShort = true; signalName = 'Cruce Bajista MACD';
                    }
                }
                else if (stType === 'donchian_breakout') {
                    const upper = mapA.get(prevT);
                    const lower = mapB.get(prevT);
                    if (upper && c.close > upper) {
                        entrarLong = true; signalName = 'Ruptura Canal Superior Donchian';
                    } else if (lower && c.close < lower) {
                        entrarShort = true; signalName = 'Ruptura Canal Inferior Donchian';
                    }
                }
                else if (stType === 'bollinger_bounce') {
                    const upper = mapA.get(prevT);
                    const lower = mapC.get(prevT);
                    if (lower && prevC.close <= lower && c.close > lower) {
                        entrarLong = true; signalName = 'Rebote Banda Inferior BB';
                    } else if (upper && prevC.close >= upper && c.close < upper) {
                        entrarShort = true; signalName = 'Rebote Banda Superior BB';
                    }
                }
                else if (stType === 'btc_vcp' || stType === 'vcp_squeeze') {
                    const upVal = (mapDonUpper && mapDonUpper.get(prevT)) !== undefined ? mapDonUpper.get(prevT) : mapA.get(prevT);
                    const emaTrend = mapB.get(t) || 0;
                    const bbwLimit = (strat.params && strat.params.bbwThreshold) || 0.045;
                    let recentSqueeze = !mapBbLower || !mapBbBasis;
                    if (!recentSqueeze) {
                        for (let k = 0; k <= 3 && (i - k) >= 0; k++) {
                            const tk = candles[i - k].time;
                            const bu = mapA.get(tk);
                            const bl = mapBbLower.get(tk);
                            const bm = mapBbBasis.get(tk);
                            if (bu !== undefined && bl !== undefined && bm && bm > 0 && ((bu - bl) / bm) < bbwLimit) {
                                recentSqueeze = true;
                                break;
                            }
                        }
                    }
                    if (recentSqueeze && upVal && c.close > upVal && c.close > emaTrend) {
                        entrarLong = true; signalName = 'Ruptura VCP Squeeze';
                    }
                }
                else if (stType === 'gold_ao') {
                    const upper = mapA.get(prevT);
                    const lower = mapB.get(prevT);
                    const aoCurr = mapAO ? mapAO.get(t) : undefined;
                    const aoPrev = mapAO ? mapAO.get(prevT) : undefined;
                    const aoPrev2 = (mapAO && i >= 2) ? mapAO.get(candles[i - 2].time) : undefined;
                    const bullCross = (aoCurr !== undefined && aoPrev !== undefined)
                        ? ((aoPrev <= 0 && aoCurr > 0) || (aoCurr > 0 && aoPrev2 !== undefined && aoPrev2 <= 0))
                        : (c.close > prevC.close);
                    const bearCross = (aoCurr !== undefined && aoPrev !== undefined)
                        ? ((aoPrev >= 0 && aoCurr < 0) || (aoCurr < 0 && aoPrev2 !== undefined && aoPrev2 >= 0))
                        : (c.close < prevC.close);
                    if (upper && c.close > upper && bullCross) {
                        entrarLong = true; signalName = 'Gold AO Donchian Breakout (Long)';
                    } else if (lower && c.close < lower && bearCross) {
                        entrarShort = true; signalName = 'Gold AO Donchian Breakout (Short)';
                    }
                }
                else if (stType === 'eurusd_vcp') {
                    const upper = mapA.get(prevT);
                    const lower = mapB.get(prevT);
                    const vcpLimit = (strat.params && strat.params.squeezeRatioMax) || 2.5;
                    let contracted = !mapATR;
                    if (!contracted) {
                        for (let k = 1; k <= 4 && (i - k) >= 0; k++) {
                            const tk = candles[i - k].time;
                            const dh = mapA.get(tk);
                            const dl = mapB.get(tk);
                            const av = mapATR.get(tk);
                            if (dh !== undefined && dl !== undefined && av && av > 1e-9 && ((dh - dl) / av) < vcpLimit) {
                                contracted = true;
                                break;
                            }
                        }
                    }
                    if (contracted && upper && c.close > upper) {
                        entrarLong = true; signalName = 'EURUSD VCP Breakout (Long)';
                    } else if (contracted && lower && c.close < lower) {
                        entrarShort = true; signalName = 'EURUSD VCP Breakout (Short)';
                    }
                }
                else {
                    // Portafolios Cuantitativos (v21/v22), Multi-Asset Champion y Bots Personalizados
                    const upper = mapA.get(prevT);
                    const lower = mapB.get(prevT);
                    const fastEma = mapFastEma ? mapFastEma.get(t) : null;
                    const slowEma = mapSlowEma ? mapSlowEma.get(t) : null;
                    const prevFast = mapFastEma ? mapFastEma.get(prevT) : null;
                    const prevSlow = mapSlowEma ? mapSlowEma.get(prevT) : null;

                    if (upper && c.close > upper && c.close > prevC.close) {
                        entrarLong = true; signalName = `Breakout Quant (${strat.name || stType})`;
                    } else if (lower && c.close < lower && c.close < prevC.close) {
                        entrarShort = true; signalName = `Breakdown Quant (${strat.name || stType})`;
                    } else if (fastEma !== null && slowEma !== null && prevFast !== null && prevSlow !== null) {
                        if (prevFast <= prevSlow && fastEma > slowEma) {
                            entrarLong = true; signalName = `Impulso Quant Alcista (${strat.name || stType})`;
                        } else if (prevFast >= prevSlow && fastEma < slowEma) {
                            entrarShort = true; signalName = `Impulso Quant Bajista (${strat.name || stType})`;
                        }
                    }
                }

                // Filtrar según dirección permitida
                if (props.direction === 'long') entrarShort = false;
                if (props.direction === 'short') entrarLong = false;

                if (entrarLong || entrarShort) {
                    const type = entrarLong ? 'LONG' : 'SHORT';
                    const entryPrice = type === 'LONG' 
                        ? (c.close * (1 + slippagePct) + halfSpread)
                        : (c.close * (1 - slippagePct) - halfSpread);
                    
                    if (capital <= 0) {
                        break; // Cuenta quebrada: detener simulación
                    }

                    // Cálculo de tamaño de posición
                    let sizeUSD = props.orderType === 'percent' 
                        ? (capital * (props.orderValue / 100))
                        : Math.min(props.orderValue, capital);

                    sizeUSD = Math.min(capital, Math.max(10, sizeUSD));
                    const contracts = sizeUSD / entryPrice;

                    // Cálculo de SL y TP (soporta múltiplos ATR institucionales o porcentajes)
                    const curAtr = (mapATR && (mapATR.get(t) || mapATR.get(prevT))) || 0;
                    const slAtrMult = strat.params && (strat.params.slAtrMult || strat.params.stopLossAtr || strat.params.atrStopMult);
                    const tpAtrMult = strat.params && (strat.params.tpAtrMult || strat.params.takeProfitAtr);
                    const slPct = ((strat.params && strat.params.stopLossPct) || (strat.params && strat.params.slPct) || 2.0) / 100;
                    const tpPct = ((strat.params && strat.params.takeProfitPct) || (strat.params && strat.params.tpPct) || 4.0) / 100;

                    const slDist = (curAtr > 0 && slAtrMult) ? (curAtr * slAtrMult) : (entryPrice * slPct);
                    const tpDist = (curAtr > 0 && tpAtrMult) ? (curAtr * tpAtrMult) : (entryPrice * tpPct);

                    const stopLoss = type === 'LONG' ? Math.max(0.00001, entryPrice - slDist) : (entryPrice + slDist);
                    const takeProfit = type === 'LONG' ? (entryPrice + tpDist) : Math.max(0.00001, entryPrice - tpDist);

                    posicionActual = {
                        type,
                        signal: signalName,
                        entryTime: t,
                        entryIndex: i,
                        entryPrice,
                        sizeUSD,
                        contracts,
                        stopLoss,
                        takeProfit
                    };
                }
            }
            recordBarEquity(c);
        }

        // Liquidar cualquier posición aún abierta en la última barra para evitar operaciones huérfanas
        if (posicionActual && candles.length > 0) {
            const lastC = candles[candles.length - 1];
            const finalExitPrice = posicionActual.type === 'LONG' 
                ? (lastC.close * (1 - slippagePct) - halfSpread)
                : (lastC.close * (1 + slippagePct) + halfSpread);
            const priceDiff = posicionActual.type === 'LONG' 
                ? (finalExitPrice - posicionActual.entryPrice)
                : (posicionActual.entryPrice - finalExitPrice);
            const grossPnL = priceDiff * posicionActual.contracts;
            const commission = (posicionActual.entryPrice * posicionActual.contracts * commPct) +
                               (finalExitPrice * posicionActual.contracts * commPct);
            const netPnL = grossPnL - commission;
            capital += netPnL;
            if (capital > peakCapital) peakCapital = capital;
            const currentDD = peakCapital - capital;
            const currentDDPct = peakCapital > 0 ? (currentDD / peakCapital) * 100 : 0;
            if (currentDD > maxDrawdownUSD) maxDrawdownUSD = currentDD;
            if (currentDDPct > maxDrawdownPct) maxDrawdownPct = currentDDPct;

            trades.push({
                id: trades.length + 1,
                symbol: symbol,
                type: posicionActual.type,
                signal: posicionActual.signal,
                entryTime: posicionActual.entryTime,
                entryPrice: posicionActual.entryPrice,
                exitTime: lastC.time,
                exitPrice: finalExitPrice,
                exitReason: 'Fin de Datos (TIME)',
                contracts: posicionActual.contracts,
                sizeUSD: posicionActual.sizeUSD,
                commission: commission,
                grossPnL: grossPnL,
                pnl: netPnL,
                returnPct: posicionActual.sizeUSD > 0 ? (netPnL / posicionActual.sizeUSD) * 100 : 0,
                stopLoss: posicionActual.stopLoss,
                takeProfit: posicionActual.takeProfit,
                cumulativeBalance: capital,
                drawdownPct: currentDDPct
            });
            posicionActual = null;
            if (equityCurve.length > 0) {
                equityCurve[equityCurve.length - 1] = {
                    time: lastC.time,
                    balance: capital,
                    equity: capital,
                    drawdown_pct: currentDDPct
                };
            }
        }

        return {
            trades,
            finalCapital: capital,
            maxDrawdownUSD,
            maxDrawdownPct,
            equityCurve
        };
    }

    ejecutarBacktestJS(candles, strat, symbol = null, isCsv = false) {
        const curSym = symbol || (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || window.currentSymbol || 'BTC-USD';
        const props = this.executionProps;
        const isPineFallback = !!(strat && strat.isPine);
        const sim = isPineFallback
            ? { trades: [], finalCapital: props.initialCapital, maxDrawdownUSD: 0, maxDrawdownPct: 0, equityCurve: [] }
            : this.simularTradesParaVelas(candles, strat, curSym, props.initialCapital);
        const metricas = this.calcularMetricas(sim.trades, props.initialCapital, sim.finalCapital, sim.maxDrawdownUSD, sim.maxDrawdownPct, sim.equityCurve);
        const oosReport = (this.oosSplitPct > 0 && typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.computeInSampleOutOfSampleSplit(sim.trades, candles, props.initialCapital, this.oosSplitPct)
            : null;

        this.lastBacktestResult = {
            strategy: strat,
            trades: sim.trades,
            metrics: metricas,
            equityCurve: sim.equityCurve,
            candles: candles,
            candlesCount: candles.length,
            oosReport,
            pineDesktopNotice: isPineFallback,
            isMultiAsset: false,
            symbol: curSym,
            isCsv: isCsv
        };

        // Renderizar vistas
        this.renderizarResumenKPIs();
        this.renderizarTradeBlotter();
        if (this.activeTab === 'tab-curva') {
            this.garantizarChartsCurvaCapital();
        }

        // Renderizar marcadores sobre el gráfico principal
        this.actualizarMarcadoresEnGrafico();

        // Actualizar badge de contador
        if (this.dom.tradesCountBadge) {
            this.dom.tradesCountBadge.innerText = `${sim.trades.length} Operaciones`;
        }

        console.log(`✅ Backtest completado: ${sim.trades.length} operaciones calculadas para ${curSym}. Ganancia Neta: $${metricas.netProfit.toFixed(2)} (${metricas.returnPct.toFixed(2)}%).`);
    }

    procesarResultadosExternos(trades, metrics) {
        if (!trades || !Array.isArray(trades)) return;

        const initialCap = (this.executionProps && this.executionProps.initialCapital) || 10000;
        let finalCap = initialCap;
        if (trades.length > 0) {
            const lastTrade = trades[trades.length - 1];
            finalCap = lastTrade.balanceAfter !== undefined ? lastTrade.balanceAfter : (initialCap + trades.reduce((acc, t) => acc + (t.netPnL || t.pnl || 0), 0));
        }

        const rawMetrics = metrics || this.calcularMetricas(trades, initialCap, finalCap, 0, 0);
        const normalized = (typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.normalizeMetrics(rawMetrics, trades, initialCap, null)
            : rawMetrics;

        this.lastBacktestResult = {
            strategy: { name: "Estrategia QuantEngine Pro", id: "PYTHON_QUANTENGINE" },
            trades: trades,
            metrics: normalized,
            candlesCount: this.currentCandles ? this.currentCandles.length : 0
        };

        this.renderizarResumenKPIs();
        this.renderizarTradeBlotter();
        if (this.activeTab === 'tab-curva') {
            this.garantizarChartsCurvaCapital();
        }
        this.actualizarMarcadoresEnGrafico();

        if (this.dom.tradesCountBadge) {
            this.dom.tradesCountBadge.innerText = `${trades.length} Operaciones`;
        }
    }

    calcularMetricas(trades, initialCapital, finalCapital, maxDDUSD, maxDDPct, equityCurve = null) {
        if (typeof window !== 'undefined' && window.BacktestAnalytics) {
            return window.BacktestAnalytics.normalizeMetrics({
                initialCapital,
                finalCapital,
                netProfit: finalCapital - initialCapital,
                maxDrawdownUSD: maxDDUSD,
                maxDrawdownPct: maxDDPct
            }, trades, initialCapital, equityCurve);
        }
        const totalTrades = trades.length;
        if (totalTrades === 0) {
            return {
                netProfit: 0, returnPct: 0, initialCapital, finalCapital,
                profitFactor: 0, winRate: 0, totalTrades: 0,
                winningTrades: 0, losingTrades: 0, winTrades: 0, lossTrades: 0,
                grossProfit: 0, grossLoss: 0,
                maxDrawdownUSD: 0, maxDrawdownPct: 0, maxDrawdown: 0,
                avgTrade: 0, expectancy: 0, avgWin: 0, avgLoss: 0, riskReward: 0, riskRewardRatio: 0,
                sharpe: 0, sortino: 0, sharpeRatio: 0, sortinoRatio: 0, recoveryFactor: 0,
                maxWinStreak: 0, maxLossStreak: 0,
                longTrades: 0, longWins: 0, longWinRate: 0, longPnL: 0,
                shortTrades: 0, shortWins: 0, shortWinRate: 0, shortPnL: 0,
                totalCommission: 0
            };
        }

        const netProfit = finalCapital - initialCapital;
        const returnPct = (netProfit / initialCapital) * 100;

        let grossProfit = 0;
        let grossLoss = 0;
        let winningTrades = 0;
        let losingTrades = 0;
        let totalCommission = 0;

        let longTrades = 0, longWins = 0, longPnL = 0;
        let shortTrades = 0, shortWins = 0, shortPnL = 0;

        let currentWinStreak = 0, maxWinStreak = 0;
        let currentLossStreak = 0, maxLossStreak = 0;

        const returnsArray = [];

        trades.forEach(t => {
            const comm = Number.isFinite(t.commission) ? t.commission : 0;
            totalCommission += comm;

            const ret = Number.isFinite(t.returnPct) 
                ? t.returnPct 
                : (t.sizeUSD > 0 ? ((t.pnl || t.netPnL || 0) / t.sizeUSD) * 100 : 0);
            returnsArray.push(Number.isFinite(ret) ? ret : 0);

            if (t.type === 'LONG') {
                longTrades++;
                longPnL += t.pnl;
                if (t.pnl > 0) longWins++;
            } else {
                shortTrades++;
                shortPnL += t.pnl;
                if (t.pnl > 0) shortWins++;
            }

            if (t.pnl > 0) {
                grossProfit += t.pnl;
                winningTrades++;
                currentWinStreak++;
                currentLossStreak = 0;
                if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak;
            } else if (t.pnl < 0) {
                grossLoss += Math.abs(t.pnl);
                losingTrades++;
                currentLossStreak++;
                currentWinStreak = 0;
                if (currentLossStreak > maxLossStreak) maxLossStreak = currentLossStreak;
            }
        });

        const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
        const profitFactor = grossLoss === 0 ? (grossProfit > 0 ? 99.99 : 0) : (grossProfit / grossLoss);
        const avgTrade = netProfit / totalTrades;
        const avgWin = winningTrades > 0 ? grossProfit / winningTrades : 0;
        const avgLoss = losingTrades > 0 ? grossLoss / losingTrades : 0;
        const riskReward = avgLoss === 0 ? 0 : (avgWin / avgLoss);
        const recoveryFactor = maxDDUSD > 0 ? (netProfit / maxDDUSD) : (netProfit > 0 ? 99.99 : 0);

        // Sharpe y Sortino
        const meanReturn = totalTrades > 0 ? (returnsArray.reduce((a, b) => a + b, 0) / totalTrades) : 0;
        const variance = totalTrades > 1 
            ? (returnsArray.reduce((a, b) => a + Math.pow(b - meanReturn, 2), 0) / (totalTrades - 1))
            : 0;
        const stdDev = Math.sqrt(variance);

        let annualFactor = Math.sqrt(252);
        if (totalTrades > 1 && trades[0]?.entryTime && trades[trades.length - 1]?.exitTime) {
            let startT = trades[0].entryTime;
            let endT = trades[trades.length - 1].exitTime;
            if (typeof startT === 'string') startT = Date.parse(startT) / 1000;
            if (typeof endT === 'string') endT = Date.parse(endT) / 1000;
            const diffDays = Math.abs(Number(endT) - Number(startT)) / 86400;
            if (diffDays > 0) {
                const tradesPerYear = (totalTrades / diffDays) * 252;
                if (tradesPerYear > 0) {
                    annualFactor = Math.sqrt(tradesPerYear);
                }
            }
        }

        const sharpe = (stdDev === 0 || !Number.isFinite(stdDev)) 
            ? (meanReturn > 0 ? 9.99 : 0) 
            : (meanReturn / stdDev) * annualFactor;

        const downsideVariance = totalTrades > 1 
            ? returnsArray.reduce((acc, r) => acc + Math.pow(Math.min(0, r), 2), 0) / (totalTrades - 1) 
            : 0;
        const downsideStdDev = Math.sqrt(downsideVariance);
        const sortino = (downsideStdDev === 0 || !Number.isFinite(downsideStdDev)) 
            ? (meanReturn > 0 ? 9.99 : 0) 
            : (meanReturn / downsideStdDev) * annualFactor;

        return {
            netProfit, returnPct, initialCapital, finalCapital,
            profitFactor, winRate, totalTrades,
            winningTrades, losingTrades, winTrades: winningTrades, lossTrades: losingTrades,
            grossProfit, grossLoss,
            maxDrawdownUSD: maxDDUSD, maxDrawdownPct: maxDDPct, maxDrawdown: maxDDUSD,
            avgTrade, expectancy: avgTrade, avgWin, avgLoss, riskReward, riskRewardRatio: riskReward,
            sharpe, sortino, sharpeRatio: sharpe, sortinoRatio: sortino, recoveryFactor,
            maxWinStreak, maxLossStreak,
            longTrades, longWins, longWinRate: longTrades > 0 ? (longWins / longTrades) * 100 : 0, longPnL,
            shortTrades, shortWins, shortWinRate: shortTrades > 0 ? (shortWins / shortTrades) * 100 : 0, shortPnL,
            totalCommission
        };
    }

    // =========================================================================
    // RENDERIZADO TAB 1: RESUMEN DEL RENDIMIENTO
    // =========================================================================
    renderizarResumenKPIs() {
        if (!this.lastBacktestResult) return;
        const m = this.lastBacktestResult.metrics;

        // 1. Grid de Tarjetas KPI
        if (this.dom.summaryGrid) {
            const res = this.lastBacktestResult;
            const isCsv = !!(res && res.isCsv);
            const candlesCount = (res && res.candlesCount) || 0;
            const symLabel = (res && res.isMultiAsset) 
                ? (res.symbols || []).join(', ') 
                : (res && res.symbol ? res.symbol : (this.dom.selectSymbol ? this.dom.selectSymbol.value : 'Activo'));

            const dataSourceBanner = isCsv
                ? `<div style="grid-column: 1 / -1; display:flex; align-items:center; justify-content:space-between; background:rgba(8,153,129,0.12); border:1px solid rgba(8,153,129,0.35); border-radius:6px; padding:8px 14px; margin-bottom:8px; font-size:12px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:16px;">📊</span>
                        <span style="font-weight:bold; color:#fff;">Fuente de Datos:</span>
                        <span style="color:#089981; font-weight:bold; background:rgba(8,153,129,0.2); padding:2px 8px; border-radius:4px;">Archivo Histórico CSV (${candlesCount.toLocaleString()} velas reales)</span>
                        <span style="color:var(--tv-text-secondary); font-size:11px;">[${symLabel}]</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#089981; box-shadow:0 0 6px #089981;"></span>
                        <span style="color:#089981; font-weight:600; font-size:11px;">DATOS HISTÓRICOS REALES VERIFICADOS</span>
                    </div>
                   </div>`
                : `<div style="grid-column: 1 / -1; display:flex; align-items:center; justify-content:space-between; background:rgba(41,98,255,0.08); border:1px solid rgba(41,98,255,0.25); border-radius:6px; padding:8px 14px; margin-bottom:8px; font-size:12px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:16px;">🌐</span>
                        <span style="font-weight:bold; color:#fff;">Fuente de Datos:</span>
                        <span style="color:#5b8cff; font-weight:bold; background:rgba(41,98,255,0.2); padding:2px 8px; border-radius:4px;">Feed de Mercado en Vivo / API (${candlesCount.toLocaleString()} velas)</span>
                        <span style="color:var(--tv-text-secondary); font-size:11px;">[${symLabel}]</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#5b8cff; box-shadow:0 0 6px #5b8cff;"></span>
                        <span style="color:#5b8cff; font-weight:600; font-size:11px;">FEED DE MERCADO EN VIVO</span>
                    </div>
                   </div>`;

            const netSign = m.netProfit >= 0 ? '+' : '';
            const netClass = m.netProfit >= 0 ? 'pos' : 'neg';
            const pfColor = m.profitFactor >= 1.5 ? 'pos' : (m.profitFactor >= 1.0 ? '' : 'neg');
            const pineNoticeBanner = (res && res.pineDesktopNotice)
                ? `<div style="grid-column: 1 / -1; background: rgba(240, 185, 11, 0.12); border: 1px solid rgba(240, 185, 11, 0.4); border-radius: 6px; padding: 8px 12px; margin-bottom: 6px; font-size: 11px; color: #f0b90b;">
                    🌲 Las estrategias <strong>Pine Script nativas</strong> se ejecutan mediante el compilador Rust en la aplicación Tauri Desktop.
                   </div>`
                : '';

            this.dom.summaryGrid.innerHTML = `
                ${dataSourceBanner}
                ${pineNoticeBanner}
                <div class="tv-kpi-card accent-green">
                    <div class="tv-kpi-label">Ganancia Neta</div>
                    <div class="tv-kpi-value ${netClass}">${netSign}$${m.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    <div class="tv-kpi-sub">${netSign}${m.returnPct.toFixed(2)}% retorno</div>
                </div>
                <div class="tv-kpi-card accent-blue">
                    <div class="tv-kpi-label">Profit Factor</div>
                    <div class="tv-kpi-value ${pfColor}">${m.profitFactor.toFixed(2)}</div>
                    <div class="tv-kpi-sub">Bruto: +$${m.grossProfit.toFixed(0)} / -$${m.grossLoss.toFixed(0)}</div>
                </div>
                <div class="tv-kpi-card accent-green">
                    <div class="tv-kpi-label">Win Rate (% Acierto)</div>
                    <div class="tv-kpi-value">${m.winRate.toFixed(1)}%</div>
                    <div class="tv-kpi-sub">${m.winningTrades} Ganadoras / ${m.losingTrades} Perdedoras</div>
                </div>
                <div class="tv-kpi-card accent-red">
                    <div class="tv-kpi-label">Max Drawdown</div>
                    <div class="tv-kpi-value neg">-${m.maxDrawdownPct.toFixed(2)}%</div>
                    <div class="tv-kpi-sub">-$${m.maxDrawdownUSD.toFixed(2)} pico-a-valle</div>
                </div>
                <div class="tv-kpi-card accent-blue">
                    <div class="tv-kpi-label">Ratio de Sharpe</div>
                    <div class="tv-kpi-value">${m.sharpe.toFixed(2)}</div>
                    <div class="tv-kpi-sub">Rendimiento ajustado a riesgo</div>
                </div>
                <div class="tv-kpi-card accent-blue">
                    <div class="tv-kpi-label">Ratio de Sortino</div>
                    <div class="tv-kpi-value">${m.sortino.toFixed(2)}</div>
                    <div class="tv-kpi-sub">Penaliza sólo volatilidad a la baja</div>
                </div>
                <div class="tv-kpi-card accent-amber">
                    <div class="tv-kpi-label">Ratio R:R Promedio</div>
                    <div class="tv-kpi-value">1 : ${m.riskReward.toFixed(2)}</div>
                    <div class="tv-kpi-sub">Avg Win $${m.avgWin.toFixed(0)} / Loss $${m.avgLoss.toFixed(0)}</div>
                </div>
                <div class="tv-kpi-card accent-amber">
                    <div class="tv-kpi-label">Factor Recuperación</div>
                    <div class="tv-kpi-value">${m.recoveryFactor.toFixed(2)}</div>
                    <div class="tv-kpi-sub">Ganancia Neta / Max DD</div>
                </div>
            `;
        }

        // 2. Desglose detallado institucional
        if (this.dom.detailsGrid) {
            const winPct = m.totalTrades > 0 ? (m.winningTrades / m.totalTrades) * 100 : 0;
            const lossPct = 100 - winPct;

            this.dom.detailsGrid.innerHTML = `
                <!-- BLOQUE 1: OPERACIONES Y COSTES -->
                <div class="metrics-block">
                    <div class="metrics-block-title">
                        <span>Desglose de Operaciones</span>
                        <span style="color:var(--tv-blue);">${m.totalTrades} Ejecutadas</span>
                    </div>
                    <div class="metrics-row"><span class="m-label">Operaciones Totales:</span><span class="m-val">${m.totalTrades}</span></div>
                    <div class="metrics-row"><span class="m-label">Operaciones Ganadoras:</span><span class="m-val" style="color:var(--tv-green);">${m.winningTrades} (${winPct.toFixed(1)}%)</span></div>
                    <div class="metrics-row"><span class="m-label">Operaciones Perdedoras:</span><span class="m-val" style="color:var(--tv-red);">${m.losingTrades} (${lossPct.toFixed(1)}%)</span></div>
                    <div class="metrics-row"><span class="m-label">Ganancia Bruta:</span><span class="m-val" style="color:var(--tv-green);">+$${m.grossProfit.toFixed(2)}</span></div>
                    <div class="metrics-row"><span class="m-label">Pérdida Bruta:</span><span class="m-val" style="color:var(--tv-red);">-$${m.grossLoss.toFixed(2)}</span></div>
                    <div class="metrics-row"><span class="m-label">Comisiones Pagadas:</span><span class="m-val">-$${m.totalCommission.toFixed(2)}</span></div>
                    
                    <div class="win-loss-visual">
                        <div class="win-loss-bar-wrap">
                            <div class="win-bar-segment" style="width:${winPct}%;"></div>
                            <div class="loss-bar-segment" style="width:${lossPct}%;"></div>
                        </div>
                        <div class="win-loss-legend">
                            <span>🟢 Wins: ${m.winningTrades}</span>
                            <span>🔴 Losses: ${m.losingTrades}</span>
                        </div>
                    </div>
                </div>

                <!-- BLOQUE 2: PROMEDIOS Y RACHAS -->
                <div class="metrics-block">
                    <div class="metrics-block-title">
                        <span>Promedios & Rachas</span>
                        <span style="color:var(--tv-text-secondary);">Estadísticas</span>
                    </div>
                    <div class="metrics-row"><span class="m-label">Operación Promedio:</span><span class="m-val ${m.avgTrade>=0?'pnl-pos':'pnl-neg'}">${m.avgTrade>=0?'+':''}$${m.avgTrade.toFixed(2)}</span></div>
                    <div class="metrics-row"><span class="m-label">Ganancia Media:</span><span class="m-val" style="color:var(--tv-green);">+$${m.avgWin.toFixed(2)}</span></div>
                    <div class="metrics-row"><span class="m-label">Pérdida Media:</span><span class="m-val" style="color:var(--tv-red);">-$${m.avgLoss.toFixed(2)}</span></div>
                    <div class="metrics-row"><span class="m-label">Racha Ganadora Máxima:</span><span class="m-val" style="color:var(--tv-green);">${m.maxWinStreak} consecutivas</span></div>
                    <div class="metrics-row"><span class="m-label">Racha Perdedora Máxima:</span><span class="m-val" style="color:var(--tv-red);">${m.maxLossStreak} consecutivas</span></div>
                    <div class="metrics-row"><span class="m-label">Capital Inicial / Final:</span><span class="m-val">$${m.initialCapital.toFixed(0)} ➔ $${m.finalCapital.toFixed(2)}</span></div>
                </div>

                <!-- BLOQUE 3: LONG VS SHORT -->
                <div class="metrics-block">
                    <div class="metrics-block-title">
                        <span>Dirección: Long vs Short</span>
                        <span style="color:var(--tv-text-secondary);">Balance</span>
                    </div>
                    <div class="metrics-row"><span class="m-label">Operaciones Long:</span><span class="m-val">${m.longTrades} trades</span></div>
                    <div class="metrics-row"><span class="m-label">Win Rate Long:</span><span class="m-val">${m.longWinRate.toFixed(1)}% (${m.longWins} aciertos)</span></div>
                    <div class="metrics-row"><span class="m-label">PnL Neto Long:</span><span class="m-val ${m.longPnL>=0?'pnl-pos':'pnl-neg'}">${m.longPnL>=0?'+':''}$${m.longPnL.toFixed(2)}</span></div>
                    
                    <div style="margin-top:6px; border-top:1px dashed var(--tv-border); padding-top:4px;"></div>
                    
                    <div class="metrics-row"><span class="m-label">Operaciones Short:</span><span class="m-val">${m.shortTrades} trades</span></div>
                    <div class="metrics-row"><span class="m-label">Win Rate Short:</span><span class="m-val">${m.shortWinRate.toFixed(1)}% (${m.shortWins} aciertos)</span></div>
                    <div class="metrics-row"><span class="m-label">PnL Neto Short:</span><span class="m-val ${m.shortPnL>=0?'pnl-pos':'pnl-neg'}">${m.shortPnL>=0?'+':''}$${m.shortPnL.toFixed(2)}</span></div>
                </div>

                ${(() => {
                    const analytics = (typeof window !== 'undefined' && window.BacktestAnalytics) ? window.BacktestAnalytics : null;
                    if (!analytics || typeof analytics.computeAdvancedMetrics !== 'function') return '';
                    const res = this.lastBacktestResult;
                    const candlesForAdv = (res && Array.isArray(res.candles) && res.candles.length > 0) ? res.candles : (this.currentCandles || []);
                    const symMap = (res && res.isMultiAsset && this.multiAssetCandlesMap) ? this.multiAssetCandlesMap : null;
                    const adv = analytics.computeAdvancedMetrics(res.trades || [], candlesForAdv, m, m.initialCapital || this.executionProps.initialCapital, symMap);
                    const durTxt = adv.avgDurationHours >= 24 ? `${(adv.avgDurationHours / 24).toFixed(1)}d` : `${adv.avgDurationHours.toFixed(1)}h`;
                    const alphaSign = adv.alphaPct >= 0 ? '+' : '';
                    const alphaCls = adv.alphaPct >= 0 ? 'pnl-pos' : 'pnl-neg';
                    let extraHtml = `
                        <div class="metrics-block">
                            <div class="metrics-block-title">
                                <span>Métricas Avanzadas &amp; Excursión</span>
                                <span style="color:var(--tv-blue);">Institucional</span>
                            </div>
                            <div class="metrics-row"><span class="m-label">Calmar Ratio:</span><span class="m-val">${adv.calmarRatio.toFixed(2)}</span></div>
                            <div class="metrics-row"><span class="m-label">SQN (Van Tharp):</span><span class="m-val">${adv.sqn.toFixed(2)}</span></div>
                            <div class="metrics-row"><span class="m-label">Expectancy ($ / R):</span><span class="m-val ${m.avgTrade>=0?'pnl-pos':'pnl-neg'}">$${m.avgTrade.toFixed(2)} (${adv.expectancyR >= 0 ? '+' : ''}${adv.expectancyR.toFixed(2)}R)</span></div>
                            <div class="metrics-row"><span class="m-label">Alpha vs Buy &amp; Hold:</span><span class="m-val ${alphaCls}">${alphaSign}${adv.alphaPct.toFixed(2)}% (B&amp;H ${adv.buyAndHoldReturnPct.toFixed(2)}%)</span></div>
                            <div class="metrics-row"><span class="m-label">MAE / MFE Promedio:</span><span class="m-val">-${adv.avgMaePct.toFixed(2)}% / +${adv.avgMfePct.toFixed(2)}%</span></div>
                            <div class="metrics-row"><span class="m-label">Duración Media Trade:</span><span class="m-val">${durTxt}</span></div>
                        </div>
                    `;

                    const oos = (res && res.oosReport) || (this.oosSplitPct > 0 && candlesForAdv.length >= 10
                        ? analytics.computeInSampleOutOfSampleSplit(res.trades || [], candlesForAdv, m.initialCapital || this.executionProps.initialCapital, this.oosSplitPct)
                        : null);
                    if (oos) {
                        const vCls = String(oos.verdict || 'INSUFICIENTE').toLowerCase();
                        extraHtml += `
                            <div class="metrics-block">
                                <div class="metrics-block-title">
                                    <span>Validación In-Sample (${oos.splitPct}%) vs OOS (${100 - oos.splitPct}%)</span>
                                    <span class="bt-oos-verdict ${vCls}">${oos.verdict}</span>
                                </div>
                                <div class="metrics-row"><span class="m-label">IS Trades / PF:</span><span class="m-val">${oos.isMetrics.totalTrades} trades · PF ${oos.isMetrics.profitFactor.toFixed(2)}</span></div>
                                <div class="metrics-row"><span class="m-label">IS Retorno / MaxDD:</span><span class="m-val ${oos.isMetrics.returnPct>=0?'pnl-pos':'pnl-neg'}">${oos.isMetrics.returnPct >= 0 ? '+' : ''}${oos.isMetrics.returnPct.toFixed(2)}% / -${oos.isMetrics.maxDrawdownPct.toFixed(2)}%</span></div>
                                <div style="margin:4px 0; border-top:1px dashed var(--tv-border);"></div>
                                <div class="metrics-row"><span class="m-label">OOS Trades / PF:</span><span class="m-val">${oos.oosMetrics.totalTrades} trades · PF ${oos.oosMetrics.profitFactor.toFixed(2)}</span></div>
                                <div class="metrics-row"><span class="m-label">OOS Retorno / MaxDD:</span><span class="m-val ${oos.oosMetrics.returnPct>=0?'pnl-pos':'pnl-neg'}">${oos.oosMetrics.returnPct >= 0 ? '+' : ''}${oos.oosMetrics.returnPct.toFixed(2)}% / -${oos.oosMetrics.maxDrawdownPct.toFixed(2)}%</span></div>
                                <div style="font-size:10px; color:var(--text-muted); margin-top:4px;">${oos.verdictLabel}</div>
                            </div>
                        `;
                    }

                    if (typeof analytics.computeMonthlyReturnsMatrix === 'function' && (res.trades || []).length > 0) {
                        const hm = analytics.computeMonthlyReturnsMatrix(res.trades || [], m.initialCapital || this.executionProps.initialCapital);
                        if (hm.years.length > 0) {
                            const monthHeaders = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
                            const rowsHtml = hm.years.map(yr => {
                                const cells = yr.months.map(val => {
                                    if (val === null || val === undefined) return `<td class="hm-cell hm-zero">—</td>`;
                                    const cls = val > 0.005 ? 'hm-pos' : (val < -0.005 ? 'hm-neg' : 'hm-zero');
                                    const sgn = val > 0 ? '+' : '';
                                    return `<td class="hm-cell ${cls}">${sgn}${val.toFixed(1)}%</td>`;
                                }).join('');
                                const yCls = yr.ytdPct >= 0 ? 'hm-pos' : 'hm-neg';
                                const ySgn = yr.ytdPct >= 0 ? '+' : '';
                                return `<tr><td style="font-weight:700; color:#fff;">${yr.year}</td>${cells}<td class="hm-cell ${yCls}">${ySgn}${yr.ytdPct.toFixed(1)}%</td></tr>`;
                            }).join('');
                            extraHtml += `
                                <div class="metrics-block" style="grid-column: 1 / -1;">
                                    <div class="metrics-block-title">
                                        <span>Mapa de Calor de Retornos Mensuales (% UTC)</span>
                                        <span style="color:var(--text-muted);">${hm.totalMonths} meses activos</span>
                                    </div>
                                    <div style="overflow-x:auto;">
                                        <table class="bt-heatmap-table">
                                            <thead><tr><th>Año</th>${monthHeaders.map(mh => `<th>${mh}</th>`).join('')}<th>YTD</th></tr></thead>
                                            <tbody>${rowsHtml}</tbody>
                                        </table>
                                    </div>
                                </div>
                            `;
                        }
                    }
                    return extraHtml;
                })()}

                ${(this.lastBacktestResult && this.lastBacktestResult.isMultiAsset && this.lastBacktestResult.breakdown) ? `
                <!-- BLOQUE 4: DESGLOSE MULTI-ACTIVO POR INSTRUMENTO -->
                <div class="metrics-block" style="grid-column: 1 / -1; border-color: rgba(41,98,255,0.4); background: rgba(41,98,255,0.03);">
                    <div class="metrics-block-title">
                        <span style="color:var(--tv-blue); font-weight:bold;">🌐 Desglose por Activo del Portafolio</span>
                        <span style="background:rgba(41,98,255,0.15); padding:2px 8px; border-radius:4px; font-size:11px;">${(this.lastBacktestResult.symbols || []).length} Activos en Cesta</span>
                    </div>
                    <div style="overflow-x:auto; margin-top:8px;">
                        <table style="width:100%; border-collapse:collapse; font-size:11px; text-align:left;">
                            <thead>
                                <tr style="border-bottom:1px solid var(--tv-border); color:var(--tv-text-secondary);">
                                    <th style="padding:6px 8px;">Activo</th>
                                    <th style="padding:6px 8px;">Velas</th>
                                    <th style="padding:6px 8px;">Operaciones</th>
                                    <th style="padding:6px 8px;">Win Rate %</th>
                                    <th style="padding:6px 8px;">PnL Neto USD</th>
                                    <th style="padding:6px 8px;">Retorno %</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${Object.values(this.lastBacktestResult.breakdown).map(b => {
                                    const pnlCls = b.netPnL >= 0 ? 'pnl-pos' : 'pnl-neg';
                                    const pnlSign = b.netPnL >= 0 ? '+' : '';
                                    return `
                                        <tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
                                            <td style="padding:6px 8px; font-weight:bold; color:var(--tv-blue);">${b.symbol}</td>
                                            <td style="padding:6px 8px; color:var(--tv-text-secondary);">${b.candlesCount}</td>
                                            <td style="padding:6px 8px; font-weight:bold;">${b.totalTrades} (${b.wins}W)</td>
                                            <td style="padding:6px 8px;">${b.winRate.toFixed(1)}%</td>
                                            <td style="padding:6px 8px;" class="${pnlCls}">${pnlSign}$${b.netPnL.toFixed(2)}</td>
                                            <td style="padding:6px 8px;" class="${pnlCls}">${pnlSign}${b.returnPct.toFixed(2)}%</td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                ` : ''}
            `;
        }
    }

    // =========================================================================
    // RENDERIZADO TAB 2: CURVA DE CAPITAL & UNDERWATER DRAWDOWN
    // =========================================================================
    garantizarChartsCurvaCapital() {
        if (!this.lastBacktestResult) return;
        const trades = this.lastBacktestResult.trades;
        const initialCap = this.executionProps.initialCapital;
        const sortedTrades = [...trades].sort((a, b) => (a.exitTime || 0) - (b.exitTime || 0));
        const datasetCandles = (this.lastBacktestResult && this.lastBacktestResult.candles) 
            || this.currentCandles 
            || window.historialVelas 
            || [];
        const baseStartTime = (datasetCandles.length > 0 ? datasetCandles[0].time : Math.floor(Date.now() / 1000) - 86400);
        const startTime = (sortedTrades.length > 0 && sortedTrades[0].entryTime && sortedTrades[0].entryTime < baseStartTime)
            ? sortedTrades[0].entryTime
            : baseStartTime;

        // Actualizar chips de métricas superiores en Tab 2
        const capFinalEl = document.getElementById('chip-cap-final');
        const capMaxEl = document.getElementById('chip-cap-max');
        const ddMaxEl = document.getElementById('chip-dd-max');
        const finalCapVal = Number.isFinite(this.lastBacktestResult.metrics.finalCapital)
            ? this.lastBacktestResult.metrics.finalCapital
            : (initialCap + (this.lastBacktestResult.metrics.netProfit || 0));
        const peakEquity = trades.reduce((max, t) => Math.max(max, t.cumulativeBalance || initialCap), initialCap);

        if (capFinalEl) capFinalEl.innerText = `$${finalCapVal.toFixed(2)}`;
        if (capMaxEl) capMaxEl.innerText = `$${peakEquity.toFixed(2)}`;
        if (ddMaxEl) ddMaxEl.innerText = `-${(this.lastBacktestResult.metrics.maxDrawdownPct || 0).toFixed(2)}%`;

        const eqContainer = this.dom.equityChartContainer;
        const ddContainer = this.dom.drawdownChartContainer;
        if (!eqContainer || !ddContainer) return;

        // Construir datos de curva de capital (barra a barra si existe, o trade a trade en cartera multi-activo)
        const eqData = [];
        const ddData = [];
        const rawBarCurve = (!this.lastBacktestResult.isMultiAsset && Array.isArray(this.lastBacktestResult.rustEquityCurve) && this.lastBacktestResult.rustEquityCurve.length > 0)
            ? this.lastBacktestResult.rustEquityCurve
            : ((!this.lastBacktestResult.isMultiAsset && Array.isArray(this.lastBacktestResult.equityCurve) && this.lastBacktestResult.equityCurve.length > 0)
                ? this.lastBacktestResult.equityCurve
                : null);

        if (rawBarCurve) {
            let lastT = -Infinity;
            rawBarCurve.forEach((pt) => {
                let ptTime = Number(pt.time);
                if (!Number.isFinite(ptTime)) ptTime = (lastT === -Infinity ? startTime : lastT + 1);
                if (ptTime <= lastT) ptTime = lastT + 1;
                lastT = ptTime;
                eqData.push({ time: ptTime, value: Number.isFinite(pt.equity) ? pt.equity : initialCap });
                ddData.push({ time: ptTime, value: -Math.abs(pt.drawdown_pct || 0) });
            });
        } else {
            eqData.push({ time: startTime, value: initialCap });
            ddData.push({ time: startTime, value: 0 });
            let prevTime = startTime;

            sortedTrades.forEach((t) => {
                let tradeTime = t.exitTime || (prevTime + 1);
                if (tradeTime <= prevTime) tradeTime = prevTime + 1; // Evitar timestamps duplicados
                prevTime = tradeTime;

                eqData.push({
                    time: tradeTime,
                    value: t.cumulativeBalance
                });

                ddData.push({
                    time: tradeTime,
                    value: -Math.abs(t.drawdownPct || 0)
                });
            });
        }
        const equityData = eqData;
        const drawdownData = ddData;

        // 1. Inicializar o Actualizar Chart de Capital (Equity)
        if (!this.equityChart && window.LightweightCharts) {
            eqContainer.innerHTML = '';
            const w = eqContainer.clientWidth > 0 ? eqContainer.clientWidth : 600;
            const h = eqContainer.clientHeight > 0 ? eqContainer.clientHeight : 130;

            this.equityChart = LightweightCharts.createChart(eqContainer, {
                width: w,
                height: h,
                layout: {
                    background: { type: 'solid', color: '#131722' },
                    textColor: '#d1d4dc',
                    fontSize: 10,
                },
                grid: { vertLines: { color: '#1f2937' }, horzLines: { color: '#1f2937' } },
                rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.1, bottom: 0.1 } },
                timeScale: { borderColor: '#2a2e39', timeVisible: true },
            });

            this.equitySeries = this.equityChart.addAreaSeries({
                topColor: 'rgba(8, 153, 129, 0.4)',
                bottomColor: 'rgba(8, 153, 129, 0.02)',
                lineColor: '#089981',
                lineWidth: 2,
                priceFormat: { type: 'price', precision: 2, minMove: 0.01 }
            });

            if (typeof this.equityChart.addLineSeries === 'function') {
                this.bhSeries = this.equityChart.addLineSeries({
                    color: '#787b86',
                    lineWidth: 1,
                    lineStyle: 2,
                    priceLineVisible: false,
                    lastValueVisible: false,
                    crosshairMarkerVisible: false
                });
            }
        }

        if (this.equitySeries && equityData.length > 0) {
            this.equitySeries.setData(equityData);
            if (this.bhSeries && typeof window !== 'undefined' && window.BacktestAnalytics && typeof window.BacktestAnalytics.computeBuyAndHoldSeries === 'function') {
                const bh = (!this.lastBacktestResult.isMultiAsset && datasetCandles.length > 0)
                    ? window.BacktestAnalytics.computeBuyAndHoldSeries(datasetCandles, initialCap)
                    : { points: [], returnPct: 0 };
                this.bhSeries.setData(bh.points);
                const bhChip = document.getElementById('chip-bh-return');
                const alphaChip = document.getElementById('chip-alpha');
                const stratRet = (this.lastBacktestResult.metrics && Number.isFinite(this.lastBacktestResult.metrics.returnPct))
                    ? this.lastBacktestResult.metrics.returnPct : 0;
                const alpha = stratRet - bh.returnPct;
                if (bhChip) {
                    bhChip.innerText = datasetCandles.length > 0 && !this.lastBacktestResult.isMultiAsset
                        ? `${bh.returnPct >= 0 ? '+' : ''}${bh.returnPct.toFixed(2)}%`
                        : 'Multi (N/A)';
                }
                if (alphaChip) {
                    if (datasetCandles.length > 0 && !this.lastBacktestResult.isMultiAsset) {
                        alphaChip.innerText = `${alpha >= 0 ? '+' : ''}${alpha.toFixed(2)}%`;
                        alphaChip.style.color = alpha >= 0 ? '#089981' : '#f23645';
                    } else {
                        alphaChip.innerText = 'N/A';
                        alphaChip.style.color = '#9598a1';
                    }
                }
            }
            this.equityChart.timeScale().fitContent();
        }

        // 2. Inicializar o Actualizar Chart de Drawdown Submarino
        if (!this.drawdownChart && window.LightweightCharts) {
            ddContainer.innerHTML = '';
            const w = ddContainer.clientWidth > 0 ? ddContainer.clientWidth : 600;
            const h = ddContainer.clientHeight > 0 ? ddContainer.clientHeight : 100;

            this.drawdownChart = LightweightCharts.createChart(ddContainer, {
                width: w,
                height: h,
                layout: {
                    background: { type: 'solid', color: '#131722' },
                    textColor: '#d1d4dc',
                    fontSize: 10,
                },
                grid: { vertLines: { color: '#1f2937' }, horzLines: { color: '#1f2937' } },
                rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.05, bottom: 0.1 } },
                timeScale: { borderColor: '#2a2e39', timeVisible: true },
            });

            this.drawdownSeries = this.drawdownChart.addAreaSeries({
                topColor: 'rgba(242, 54, 69, 0.02)',
                bottomColor: 'rgba(242, 54, 69, 0.45)',
                lineColor: '#f23645',
                lineWidth: 2,
                priceFormat: { type: 'custom', formatter: (p) => `${p.toFixed(2)}%` }
            });

            // Sincronizar escalas de tiempo con guarda anti-recursión
            if (this.equityChart) {
                let isSyncingRange = false;
                this.equityChart.timeScale().subscribeVisibleLogicalRangeChange(range => {
                    if (isSyncingRange) return;
                    isSyncingRange = true;
                    if (this.drawdownChart && range) this.drawdownChart.timeScale().setVisibleLogicalRange(range);
                    isSyncingRange = false;
                });
                this.drawdownChart.timeScale().subscribeVisibleLogicalRangeChange(range => {
                    if (isSyncingRange) return;
                    isSyncingRange = true;
                    if (this.equityChart && range) this.equityChart.timeScale().setVisibleLogicalRange(range);
                    isSyncingRange = false;
                });
            }
        }

        if (this.drawdownSeries && drawdownData.length > 0) {
            this.drawdownSeries.setData(drawdownData);
            this.drawdownChart.timeScale().fitContent();
        }

        this.resizeCharts();
    }

    resizeCharts() {
        const container = document.getElementById('backtest-chart-container');
        if (this.backtestChart && container) {
            const w = container.clientWidth;
            const h = container.clientHeight;
            if (w > 0 && h > 0) this.backtestChart.applyOptions({ width: w, height: h });
        }
        if (this.equityChart && this.dom.equityChartContainer) {
            const w = this.dom.equityChartContainer.clientWidth;
            const h = this.dom.equityChartContainer.clientHeight;
            if (w > 0 && h > 0) this.equityChart.applyOptions({ width: w, height: h });
        }
        if (this.drawdownChart && this.dom.drawdownChartContainer) {
            const w = this.dom.drawdownChartContainer.clientWidth;
            const h = this.dom.drawdownChartContainer.clientHeight;
            if (w > 0 && h > 0) this.drawdownChart.applyOptions({ width: w, height: h });
        }
    }

    resize() {
        this.resizeCharts();
    }

    // =========================================================================
    // RENDERIZADO TAB 3: TRADE BLOTTER (LISTA DE OPERACIONES)
    // =========================================================================
    renderizarTradeBlotter() {
        if (!this.dom.blotterTableBody) return;
        if (!this.lastBacktestResult || this.lastBacktestResult.trades.length === 0) {
            this.dom.blotterTableBody.innerHTML = `
                <tr><td colspan="14" style="text-align:center; padding:24px; color:var(--tv-text-secondary);">
                    No hay operaciones ejecutadas. Seleccione una estrategia y pulse '▶ Ejecutar Backtest'.
                </td></tr>
            `;
            if (this.dom.blotterPaginationInfo) this.dom.blotterPaginationInfo.innerText = "0 operaciones";
            return;
        }

        const trades = this.lastBacktestResult.trades;

        // Filtrado
        let filtered = trades.filter(t => {
            if (this.blotterFilter === 'long' && t.type !== 'LONG') return false;
            if (this.blotterFilter === 'short' && t.type !== 'SHORT') return false;
            if (this.blotterFilter === 'win' && t.pnl <= 0) return false;
            if (this.blotterFilter === 'loss' && t.pnl >= 0) return false;

            if (this.blotterSearchTerm) {
                const searchStr = `${t.id} ${t.symbol || ''} ${t.type} ${t.signal} ${t.exitReason} ${t.entryPrice} ${t.exitPrice}`.toLowerCase();
                if (!searchStr.includes(this.blotterSearchTerm)) return false;
            }
            return true;
        });

        const totalFiltered = filtered.length;
        const totalPages = Math.ceil(totalFiltered / this.blotterPageSize) || 1;
        if (this.blotterCurrentPage > totalPages) this.blotterCurrentPage = totalPages;

        const startIndex = (this.blotterCurrentPage - 1) * this.blotterPageSize;
        const pageTrades = filtered.slice(startIndex, startIndex + this.blotterPageSize);

        // Construir filas HTML
        const formatDate = (ts) => {
            if (!ts) return '--';
            const d = new Date(ts * 1000);
            return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
        };

        const curSelectedSym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || 'BTC-USD';
        const esc = (v) => (typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.escapeHtml(v)
            : String(v === undefined || v === null ? '' : v)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

        const rowsHTML = pageTrades.map(t => {
            const isLong = t.type === 'LONG';
            const typeBadge = isLong 
                ? `<span class="badge-trade-type long">▲ LONG</span>`
                : `<span class="badge-trade-type short">▼ SHORT</span>`;

            const pnlClass = t.pnl >= 0 ? 'pnl-pos' : 'pnl-neg';
            const pnlSign = t.pnl >= 0 ? '+' : '';
            const symDisplay = esc(t.symbol || curSelectedSym);
            const sigDisplay = esc(t.signal);
            const reasonDisplay = esc(t.exitReason);
            const eTimeSafe = Number(t.entryTime) || 0;
            const xTimeSafe = Number(t.exitTime) || 0;

            return `
                <tr>
                    <td style="font-weight:bold; color:var(--tv-text-secondary);">${Number(t.id) || 0}</td>
                    <td style="font-weight:bold; color:var(--tv-blue);"><span class="sym-badge" style="background:rgba(41,98,255,0.15); padding:2px 6px; border-radius:4px; font-size:11px;">${symDisplay}</span></td>
                    <td>${typeBadge}</td>
                    <td style="color:var(--tv-text-bright);">${sigDisplay}</td>
                    <td>${formatDate(t.entryTime)}</td>
                    <td style="font-weight:bold;">${this.formatPrecio(t.entryPrice)}</td>
                    <td>${formatDate(t.exitTime)}</td>
                    <td style="font-weight:bold;">${this.formatPrecio(t.exitPrice)}</td>
                    <td style="color:var(--tv-text-secondary);">${reasonDisplay}</td>
                    <td style="color:var(--tv-text-secondary);">-$${(Number(t.commission) || 0).toFixed(2)}</td>
                    <td class="${pnlClass}">${pnlSign}$${(Number(t.pnl) || 0).toFixed(2)}</td>
                    <td class="${pnlClass}">${pnlSign}${(Number(t.returnPct) || 0).toFixed(2)}%</td>
                    <td style="color:var(--tv-text-bright); font-weight:bold;">$${(Number(t.cumulativeBalance) || 0).toFixed(2)}</td>
                    <td>
                        <button class="btn-table-action" onclick="window.StrategyTester.centrarGraficoEnTrade(${eTimeSafe}, ${xTimeSafe}, ${Number(t.id) || 0})" title="Ver y resaltar este trade en el gráfico">Ver</button>
                    </td>
                </tr>
            `;
        }).join('');

        this.dom.blotterTableBody.innerHTML = rowsHTML;

        // Actualizar Info Paginación
        if (this.dom.blotterPaginationInfo) {
            const startDisplay = totalFiltered === 0 ? 0 : startIndex + 1;
            const endDisplay = Math.min(startIndex + this.blotterPageSize, totalFiltered);
            this.dom.blotterPaginationInfo.innerText = `Mostrando ${startDisplay}-${endDisplay} de ${totalFiltered} operaciones`;
        }

        // Renderizar botones de paginación
        if (this.dom.blotterPaginationControls) {
            let btnsHTML = `
                <button class="page-btn" ${this.blotterCurrentPage === 1 ? 'disabled' : ''} onclick="window.StrategyTester.irPagina(1)">«</button>
                <button class="page-btn" ${this.blotterCurrentPage === 1 ? 'disabled' : ''} onclick="window.StrategyTester.irPagina(${this.blotterCurrentPage - 1})">‹</button>
            `;

            for (let p = Math.max(1, this.blotterCurrentPage - 2); p <= Math.min(totalPages, this.blotterCurrentPage + 2); p++) {
                btnsHTML += `
                    <button class="page-btn ${p === this.blotterCurrentPage ? 'active' : ''}" onclick="window.StrategyTester.irPagina(${p})">${p}</button>
                `;
            }

            btnsHTML += `
                <button class="page-btn" ${this.blotterCurrentPage === totalPages ? 'disabled' : ''} onclick="window.StrategyTester.irPagina(${this.blotterCurrentPage + 1})">›</button>
                <button class="page-btn" ${this.blotterCurrentPage === totalPages ? 'disabled' : ''} onclick="window.StrategyTester.irPagina(${totalPages})">»</button>
            `;

            this.dom.blotterPaginationControls.innerHTML = btnsHTML;
        }
    }

    irPagina(num) {
        this.blotterCurrentPage = num;
        this.renderizarTradeBlotter();
    }

    centrarGraficoEnTrade(entryTime, exitTime, tradeId = null) {
        this.garantizarBacktestChart();
        const chart = this.backtestChart;
        if (!chart || !entryTime) return;

        const tradesList = (this.lastBacktestResult && Array.isArray(this.lastBacktestResult.trades))
            ? this.lastBacktestResult.trades : [];
        const matchedTrade = tradesList.find(t =>
            (tradeId !== null && t.id === tradeId) ||
            (t.entryTime === entryTime && (!exitTime || t.exitTime === exitTime))
        );

        if (this.lastBacktestResult && this.lastBacktestResult.isMultiAsset && matchedTrade && matchedTrade.symbol
            && matchedTrade.symbol !== this.currentChartSymbol && this.multiAssetCandlesMap) {
            if (this.multiAssetCandlesMap[matchedTrade.symbol]) {
                this.cambiarGraficoMultiActivo(matchedTrade.symbol);
            }
        }

        this.limpiarHighlightTrade();

        try {
            let barStep = 3600;
            if (Array.isArray(this.currentCandles) && this.currentCandles.length >= 2) {
                const diffs = [];
                for (let i = 1; i < Math.min(20, this.currentCandles.length); i++) {
                    const d = Number(this.currentCandles[i].time) - Number(this.currentCandles[i - 1].time);
                    if (d > 0) diffs.push(d);
                }
                if (diffs.length > 0) barStep = Math.min(...diffs);
            }
            const endT = exitTime || entryTime;
            const span = Math.max(barStep * 16, Math.abs(endT - entryTime));
            const buffer = Math.max(barStep * 8, Math.round(span * 0.45));
            chart.timeScale().setVisibleRange({
                from: Math.min(entryTime, endT) - buffer,
                to: Math.max(entryTime, endT) + buffer
            });

            if (matchedTrade) {
                if (typeof chart.addLineSeries === 'function' && Number.isFinite(matchedTrade.entryPrice) && Number.isFinite(matchedTrade.exitPrice)) {
                    const isWin = (matchedTrade.pnl || 0) >= 0;
                    const line = chart.addLineSeries({
                        color: isWin ? '#089981' : '#f23645',
                        lineWidth: 2,
                        lineStyle: 2,
                        priceLineVisible: false,
                        lastValueVisible: false
                    });
                    const pts = (endT > entryTime)
                        ? [{ time: entryTime, value: matchedTrade.entryPrice }, { time: endT, value: matchedTrade.exitPrice }]
                        : [{ time: entryTime, value: matchedTrade.entryPrice }];
                    line.setData(pts);
                    this.tradeHighlightSeries = line;
                }

                if (this.backtestCandleSeries && typeof this.backtestCandleSeries.createPriceLine === 'function') {
                    const addLvl = (price, color, title) => {
                        if (!Number.isFinite(price) || price <= 0) return;
                        this.tradePriceLines.push(this.backtestCandleSeries.createPriceLine({
                            price,
                            color,
                            lineWidth: 1,
                            lineStyle: 2,
                            axisLabelVisible: true,
                            title
                        }));
                    };
                    addLvl(matchedTrade.entryPrice, '#2962ff', 'Ent.');
                    if (Number.isFinite(matchedTrade.stopLoss)) addLvl(matchedTrade.stopLoss, '#f23645', 'SL');
                    if (Number.isFinite(matchedTrade.takeProfit)) addLvl(matchedTrade.takeProfit, '#089981', 'TP');
                }

                if (this.dom && this.dom.btTradeFocusBanner && this.dom.btTradeFocusText) {
                    const pnlVal = Number(matchedTrade.pnl) || 0;
                    const sgn = pnlVal >= 0 ? '+' : '';
                    const symTag = matchedTrade.symbol || this.currentChartSymbol || '';
                    this.dom.btTradeFocusText.textContent = `#${matchedTrade.id} ${symTag} ${matchedTrade.type} · ${this.formatPrecio(matchedTrade.entryPrice)} → ${this.formatPrecio(matchedTrade.exitPrice)} · ${sgn}$${pnlVal.toFixed(2)}`;
                    this.dom.btTradeFocusBanner.style.display = 'flex';
                }
            }
        } catch (e) {
            console.error("Error al centrar gráfico de backtest en trade:", e);
        }
    }

    exportarBlotterCSV() {
        if (!this.lastBacktestResult || !this.lastBacktestResult.trades.length) {
            alert("⚠️ No hay operaciones disponibles para exportar.");
            return;
        }

        const trades = this.lastBacktestResult.trades;
        const fallbackSym = this.lastBacktestResult.symbol || (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || 'BTC-USD';
        const headers = ["#", "Activo", "Tipo", "Señal", "Fecha Entrada", "Precio Entrada", "Fecha Salida", "Precio Salida", "Motivo Salida", "Comisión USD", "PnL Neto USD", "Retorno %", "Capital Acumulado USD"];
        
        const csvRows = [headers.join(',')];

        trades.forEach(t => {
            const entryD = t.entryTime ? new Date(t.entryTime * 1000).toISOString() : '';
            const exitD = t.exitTime ? new Date(t.exitTime * 1000).toISOString() : '';
            const sym = String(t.symbol || fallbackSym).replace(/"/g, '""');
            const row = [
                t.id,
                `"${sym}"`,
                t.type,
                `"${String(t.signal || '').replace(/"/g, '""')}"`,
                entryD,
                this.formatPrecio(t.entryPrice),
                exitD,
                this.formatPrecio(t.exitPrice),
                `"${String(t.exitReason || '').replace(/"/g, '""')}"`,
                (Number(t.commission) || 0).toFixed(4),
                (Number(t.pnl) || 0).toFixed(4),
                (Number(t.returnPct) || 0).toFixed(4),
                (Number(t.cumulativeBalance) || 0).toFixed(4)
            ];
            csvRows.push(row.join(','));
        });

        const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `QuantVisor_Trades_${this.activeStrategyId}_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    // =========================================================================
    // RENDERIZADO TAB 4: CONFIGURACIÓN & PROPIEDADES
    // =========================================================================
    renderizarFormularioPropiedades() {
        const strat = this.getEstrategiaActiva();
        if (!strat) return;

        // Rellenar sección de capital y ejecución
        const initCapEl = document.getElementById('prop-initial-capital');
        const orderTypeEl = document.getElementById('prop-order-type');
        const orderValEl = document.getElementById('prop-order-value');
        const commEl = document.getElementById('prop-commission');
        const slipEl = document.getElementById('prop-slippage');
        const dirEl = document.getElementById('prop-direction');

        if (initCapEl) initCapEl.value = this.executionProps.initialCapital;
        if (orderTypeEl) orderTypeEl.value = this.executionProps.orderType;
        if (orderValEl) orderValEl.value = this.executionProps.orderValue;
        if (commEl) commEl.value = this.executionProps.commissionPct;
        if (slipEl) slipEl.value = this.executionProps.slippageTicks;
        if (dirEl) dirEl.value = this.executionProps.direction;

        // Rellenar sección dinámica de parámetros de la estrategia
        const dynContainer = this.dom.dynamicParamsContainer;
        if (!dynContainer) return;

        const esc = (v) => (typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.escapeHtml(v)
            : String(v === undefined || v === null ? '' : v)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

        let fieldsHTML = '';
        Object.entries(strat.params).forEach(([key, val]) => {
            const label = this.formatearEtiquetaParametro(key);
            const isBool = typeof val === 'boolean';
            const isString = typeof val === 'string';
            const isFloat = typeof val === 'number' && !Number.isInteger(val);

            if (isBool) {
                fieldsHTML += `
                    <div class="prop-row">
                        <label>${label}:</label>
                        <input type="checkbox" id="param-${key}" ${val ? 'checked' : ''} style="width:20px; height:20px; cursor:pointer;">
                    </div>
                `;
            } else if (isString) {
                fieldsHTML += `
                    <div class="prop-row">
                        <label>${label}:</label>
                        <input type="text" id="param-${key}" value="${esc(val)}" style="width:140px;">
                    </div>
                `;
            } else {
                const step = isFloat ? '0.1' : '1';
                fieldsHTML += `
                    <div class="prop-row">
                        <label>${label}:</label>
                        <input type="number" id="param-${key}" value="${val}" step="${step}" min="0">
                    </div>
                `;
            }
        });

        dynContainer.innerHTML = fieldsHTML;
    }

    guardarFormularioPropiedades() {
        const strat = this.getEstrategiaActiva();
        if (!strat) return;

        const initCapEl = document.getElementById('prop-initial-capital');
        const orderTypeEl = document.getElementById('prop-order-type');
        const orderValEl = document.getElementById('prop-order-value');
        const commEl = document.getElementById('prop-commission');
        const slipEl = document.getElementById('prop-slippage');
        const dirEl = document.getElementById('prop-direction');

        if (initCapEl) {
            const cap = parseFloat(initCapEl.value);
            this.executionProps.initialCapital = (Number.isFinite(cap) && cap > 0) ? cap : 10000;
        }
        if (orderTypeEl) this.executionProps.orderType = orderTypeEl.value;
        if (orderValEl) {
            const ov = parseFloat(orderValEl.value);
            this.executionProps.orderValue = (Number.isFinite(ov) && ov > 0) ? ov : 10;
        }
        if (commEl) {
            const comm = parseFloat(commEl.value);
            this.executionProps.commissionPct = (Number.isFinite(comm) && comm >= 0) ? comm : 0.06;
        }
        if (slipEl) {
            const slip = parseInt(slipEl.value, 10);
            this.executionProps.slippageTicks = (Number.isFinite(slip) && slip >= 0) ? slip : 1;
        }
        if (dirEl) this.executionProps.direction = dirEl.value;

        // Guardar parámetros específicos
        Object.keys(strat.params || {}).forEach(key => {
            const input = document.getElementById(`param-${key}`);
            if (input) {
                if (input.type === 'checkbox') {
                    strat.params[key] = input.checked;
                } else if (input.type === 'text') {
                    strat.params[key] = String(input.value || '').trim();
                } else {
                    const v = parseFloat(input.value);
                    if (Number.isFinite(v)) strat.params[key] = v;
                }
            }
        });
        this.monteCarloResult = null;
    }

    resetearPropiedadesPorDefecto() {
        this.executionProps = {
            initialCapital: 10000,
            orderType: 'percent',
            orderValue: 10,
            commissionPct: 0.06,
            slippageTicks: 1,
            spread: 0,
            direction: 'both',
            exitMode: 'intrabar'
        };

        if (this.preloadedStrategies[this.activeStrategyId] && this.defaultStrategyParams && this.defaultStrategyParams[this.activeStrategyId]) {
            this.preloadedStrategies[this.activeStrategyId].params = JSON.parse(
                JSON.stringify(this.defaultStrategyParams[this.activeStrategyId].params)
            );
        }
        this.monteCarloResult = null;
        this.renderizarFormularioPropiedades();
    }

    formatearEtiquetaParametro(key) {
        const labels = {
            fastPeriod: 'Período EMA Rápida',
            slowPeriod: 'Período EMA Lenta',
            stopLossPct: 'Stop Loss (%)',
            takeProfitPct: 'Take Profit (%)',
            useTrailing: 'Activar Trailing Stop',
            trailingPct: 'Trailing Stop (%)',
            bbLength: 'Longitud Bandas Bollinger',
            bbMult: 'Factor Mult Bollinger',
            kcLength: 'Longitud Keltner Channel',
            kcMult: 'Factor Mult Keltner',
            period: 'Período',
            oversold: 'Nivel Sobreventa',
            overbought: 'Nivel Sobrecompra',
            filterEma: 'Filtro Tendencial EMA',
            fastP: 'Período Rápido MACD',
            slowP: 'Período Lento MACD',
            sigP: 'Período Señal MACD',
            entryPeriod: 'Período Entrada Ruptura',
            exitPeriod: 'Período Salida Donchian',
            atrPeriod: 'Período ATR',
            atrStopMult: 'Multiplicador Stop ATR',
            mult: 'Multiplicador Desviación',
            gannPeriod: 'Período Gann HiLo',
            donchianPeriod: 'Período Donchian High',
            donchianThresholdPct: 'Umbral Donchian High (%)',
            orderExpiryBars: 'Expiración Buy Stop (Velas)',
            timeExitBars: 'Salida Temporal (Velas)',
            filterSession: 'Filtro Sesión Londres/NY',
            sessionStart: 'Hora Inicio Sesión UTC',
            sessionEnd: 'Hora Fin Sesión UTC'
        };
        return labels[key] || key;
    }

    // =========================================================================
    // MARCADORES VISUALES EN LIGHTWEIGHT CHARTS
    // =========================================================================
    limpiarMarcadoresEnGrafico() {
        if (this.backtestCandleSeries && typeof this.backtestCandleSeries.setMarkers === 'function') {
            this.backtestCandleSeries.setMarkers([]);
        }
        if (window.activePriceSeries && typeof window.activePriceSeries.setMarkers === 'function') {
            window.activePriceSeries.setMarkers([]);
        }
    }

    actualizarMarcadoresEnGrafico() {
        // Asegurar que el gráfico principal NUNCA tenga marcadores para no confundir
        if (window.activePriceSeries && typeof window.activePriceSeries.setMarkers === 'function') {
            window.activePriceSeries.setMarkers([]);
        }

        this.garantizarBacktestChart();
        const btSeries = this.backtestCandleSeries;
        if (!btSeries || typeof btSeries.setMarkers !== 'function') return;

        if (!this.markersVisible || !this.lastBacktestResult || !this.lastBacktestResult.trades.length) {
            btSeries.setMarkers([]);
            return;
        }

        let trades = this.lastBacktestResult.trades;
        if (this.lastBacktestResult.isMultiAsset) {
            const targetChartSym = this.currentChartSymbol || (this.lastBacktestResult.symbols && this.lastBacktestResult.symbols[0]);
            if (targetChartSym) {
                trades = trades.filter(t => !t.symbol || t.symbol === targetChartSym);
            }
        }
        const markers = [];

        trades.forEach(t => {
            const isLong = t.type === 'LONG';
            const isWin = t.pnl >= 0;

            // 1. Marcador de Entrada
            markers.push({
                time: t.entryTime,
                position: isLong ? 'belowBar' : 'aboveBar',
                color: isLong ? '#089981' : '#f23645',
                shape: isLong ? 'arrowUp' : 'arrowDown',
                text: `${isLong ? '▲ Long' : '▼ Short'} @ ${this.formatPrecio(t.entryPrice)}`,
                size: 1
            });

            // 2. Marcador de Salida
            markers.push({
                time: t.exitTime,
                position: isLong ? 'aboveBar' : 'belowBar',
                color: isWin ? '#089981' : '#f23645',
                shape: 'circle',
                text: `✕ Salida ${isWin ? '+' : ''}$${t.pnl.toFixed(2)} (${isWin ? '+' : ''}${t.returnPct.toFixed(2)}%)`,
                size: 1
            });
        });

        // Requisito estricto LWC: Orden cronológico ascendente por 'time'
        markers.sort((a, b) => a.time - b.time);
        btSeries.setMarkers(markers);
    }

    actualizarVisibilidadMarcadores() {
        const text = this.markersVisible ? 'Marcadores: ON' : 'Marcadores: OFF';
        const clsActive = this.markersVisible;

        if (this.dom.btnToggleMarkers) {
            this.dom.btnToggleMarkers.innerText = text;
            if (clsActive) {
                this.dom.btnToggleMarkers.classList.add('toggle-active');
                this.dom.btnToggleMarkers.classList.remove('toggle-inactive');
            } else {
                this.dom.btnToggleMarkers.classList.add('toggle-inactive');
                this.dom.btnToggleMarkers.classList.remove('toggle-active');
            }
        }

        const btnBottom = document.getElementById('btn-bottom-toggle-markers');
        if (btnBottom) btnBottom.innerText = text;
        const btnTop = document.getElementById('btn-toggle-markers-top');
        if (btnTop) btnTop.innerText = text;

        this.actualizarMarcadoresEnGrafico();
    }

    // =========================================================================
    // PARSER & TRANSPILADOR DE BOTS METATRADER 5 (.MQ5 / .EX5 / .JSON)
    // =========================================================================
    extractStringsFromBuffer(buffer) {
        if (!buffer) return [];
        let bytes;
        if (buffer instanceof Uint8Array) {
            bytes = buffer;
        } else if (buffer instanceof ArrayBuffer) {
            bytes = new Uint8Array(buffer);
        } else if (buffer.buffer && buffer.byteOffset !== undefined) {
            bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
        } else {
            bytes = new Uint8Array(buffer);
        }
        const strings = [];

        // ASCII strings (min 3 chars)
        let curAscii = '';
        for (let i = 0; i < bytes.length; i++) {
            const b = bytes[i];
            if (b >= 32 && b <= 126) {
                curAscii += String.fromCharCode(b);
            } else {
                if (curAscii.length >= 3) strings.push(curAscii);
                curAscii = '';
            }
        }
        if (curAscii.length >= 3) strings.push(curAscii);

        // UTF-16LE strings (min 3 chars)
        let curUtf16 = '';
        for (let i = 0; i < bytes.length - 1; i += 2) {
            const b0 = bytes[i];
            const b1 = bytes[i + 1];
            if (b1 === 0 && b0 >= 32 && b0 <= 126) {
                curUtf16 += String.fromCharCode(b0);
            } else {
                if (curUtf16.length >= 3) strings.push(curUtf16);
                curUtf16 = '';
            }
        }
        if (curUtf16.length >= 3) strings.push(curUtf16);

        return [...new Set(strings)];
    }

    detectarSimbolosDeBot(fuente, filename = '') {
        const encontrados = new Set();

        const mapaAlias = {
            'XAUUSD': 'XAUUSD', 'GOLD': 'XAUUSD', 'ORO': 'XAUUSD',
            'XAGUSD': 'XAGUSD', 'SILVER': 'XAGUSD', 'PLATA': 'XAGUSD',
            'BTCUSD': 'BTC-USD', 'BTCUSDT': 'BTC-USD', 'BTC-USD': 'BTC-USD', 'BITCOIN': 'BTC-USD', 'BTC': 'BTC-USD',
            'ETHUSD': 'ETH-USD', 'ETHUSDT': 'ETH-USD', 'ETH-USD': 'ETH-USD', 'ETHEREUM': 'ETH-USD', 'ETH': 'ETH-USD',
            'SOLUSD': 'SOL-USD', 'SOLUSDT': 'SOL-USD', 'SOL-USD': 'SOL-USD', 'SOLANA': 'SOL-USD', 'SOL': 'SOL-USD',
            'XRPUSD': 'XRP-USD', 'BNBUSD': 'BNB-USD', 'ADAUSD': 'ADA-USD',
            'EURUSD': 'EURUSD', 'GBPUSD': 'GBPUSD', 'USDJPY': 'USDJPY', 'AUDUSD': 'AUDUSD',
            'USDCAD': 'USDCAD', 'USDCHF': 'USDCHF', 'NZDUSD': 'NZDUSD',
            'EURGBP': 'EURGBP', 'EURJPY': 'EURJPY', 'GBPJPY': 'GBPJPY', 'AUDJPY': 'AUDJPY',
            'NASDAQ': 'NASDAQ', 'US100': 'NASDAQ', 'USTEC': 'NASDAQ', 'NDX': 'NASDAQ',
            'SP500': 'SP500', 'US500': 'SP500', 'SPX': 'SP500',
            'US30': 'US30', 'DOW': 'US30', 'DJI': 'US30',
            'DAX': 'DAX', 'GER40': 'DAX',
            'NVDA': 'NVDA', 'AAPL': 'AAPL', 'TSLA': 'TSLA', 'MSFT': 'MSFT', 'AMZN': 'AMZN', 'GOOGL': 'GOOGL'
        };

        const CURRENCIES = new Set(['USD','EUR','GBP','JPY','AUD','CAD','CHF','NZD','CNH','SGD','HKD','SEK','NOK','MXN','ZAR','TRY','PLN']);
        const CRYPTOS = new Set(['BTC','ETH','SOL','XRP','BNB','ADA','DOG','DOT','AVX','LTC','LNK']);
        const METALS = new Set(['XAU','XAG','XPT','XPD']);

        const esParValido = (str) => {
            if (!str || str.length !== 6) return false;
            const base = str.slice(0, 3);
            const quote = str.slice(3, 6);
            if (METALS.has(base) && CURRENCIES.has(quote)) return true;
            if (CRYPTOS.has(base) && CURRENCIES.has(quote)) return true;
            if (CURRENCIES.has(base) && CURRENCIES.has(quote)) return true;
            return false;
        };

        const normalizar = (raw) => {
            if (!raw) return null;
            const clean = raw.trim().toUpperCase();
            // Descartar inmediatamente cadenas que contengan puntuación o ruido binario
            if (/[^A-Z0-9_\-]/.test(clean)) return null;
            const noGuion = clean.replace(/[-_]/g, '');
            if (mapaAlias[clean]) return mapaAlias[clean];
            if (mapaAlias[noGuion]) return mapaAlias[noGuion];
            if (esParValido(noGuion)) return noGuion;
            return null;
        };

        // 1. Extraer de código fuente MQL5 o JSON (estructuras, variables, comentarios)
        if (typeof fuente === 'string') {
            // Inputs explícitos de símbolos
            const regexInputString = /(?:input|sinput)\s+string\s+[a-zA-Z0-9_]*(?:symbol|symbols|pair|pairs|basket|instruments|asset|assets)[a-zA-Z0-9_]*\s*=\s*["']([^"']+)["']/gi;
            let m;
            while ((m = regexInputString.exec(fuente)) !== null) {
                const lista = m[1].split(/[,;\s|]+/);
                lista.forEach(item => {
                    const norm = normalizar(item);
                    if (norm) encontrados.add(norm);
                });
            }

            // Llamadas MQL5 con símbolo explícito: SymbolInfo..., iClose("EURUSD"...
            const regexFuncSymbol = /(?:SymbolInfoDouble|SymbolInfoInteger|SymbolInfoString|iClose|iOpen|iHigh|iLow|iVolume|iTime|iMA|iRSI|iATR|iBands|OrderSend)\s*\(\s*["']([A-Z0-9_\-]+)["']/gi;
            let mf;
            while ((mf = regexFuncSymbol.exec(fuente)) !== null) {
                const norm = normalizar(mf[1]);
                if (norm) encontrados.add(norm);
            }

            // Literales de símbolos entre comillas o corchetes: "XAUUSD", "USTEC", [BTCUSD], etc.
            const regexQuotes = /["'\[]([A-Z0-9_\-]{3,12})["'\]]/g;
            let mq;
            while ((mq = regexQuotes.exec(fuente)) !== null) {
                const norm = normalizar(mq[1]);
                if (norm) encontrados.add(norm);
            }
        }

        // 2. Extraer de array de cadenas (EX5) con filtro estricto de ruido
        if (Array.isArray(fuente)) {
            fuente.forEach(str => {
                if (!str || typeof str !== 'string') return;
                const trimmed = str.trim();
                if (trimmed.length < 3 || trimmed.length > 20) return;
                if (trimmed.includes(',') || trimmed.includes(';') || trimmed.includes('|')) {
                    trimmed.split(/[,;|\s]+/).forEach(p => {
                        const n = normalizar(p);
                        if (n) encontrados.add(n);
                    });
                } else {
                    const norm = normalizar(trimmed);
                    if (norm) encontrados.add(norm);
                }
            });
        }

        // 3. Extraer de nombre de archivo (ej: "QuantPortfolio_V21_PersonalCapital_BTC_Quad.ex5")
        if (filename) {
            const cleanFn = filename.toUpperCase().replace(/\.(MQ5|EX5|JSON|TXT)$/i, '');
            Object.keys(mapaAlias).forEach(k => {
                if (k.length <= 3) {
                    const reg = new RegExp(`(^|[^A-Z0-9])${k}([^A-Z0-9]|$)`, 'i');
                    if (reg.test(cleanFn)) encontrados.add(mapaAlias[k]);
                } else if (cleanFn.includes(k)) {
                    encontrados.add(mapaAlias[k]);
                }
            });
        }

        // 4. Si aún no hay símbolos y el texto menciona símbolos conocidos (fallback)
        if (typeof fuente === 'string' && encontrados.size === 0) {
            const upperCode = fuente.toUpperCase();
            const prioritized = ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'BTC-USD', 'ETH-USD', 'SOL-USD', 'BTCUSD', 'ETHUSD', 'SOLUSD', 'NASDAQ', 'US100', 'SP500', 'US500', 'US30'];
            prioritized.forEach(sym => {
                const reg = new RegExp(`\\b${sym.replace('-', '[-]?')}\\b`, 'i');
                if (reg.test(upperCode)) {
                    const norm = normalizar(sym);
                    if (norm) encontrados.add(norm);
                }
            });
        }

        return Array.from(encontrados);
    }

    parseEX5(buffer, filename = '') {
        const strings = this.extractStringsFromBuffer(buffer);
        const cleanName = filename ? filename.replace(/\.ex5$/i, '').replace(/[_-]/g, ' ') : 'Bot MT5 Compilado';
        const detectedSymbols = this.detectarSimbolosDeBot(strings, filename);
        const isMulti = detectedSymbols.length > 1;
        const fallbackSym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : 'BTC-USD');
        const primarySymbol = detectedSymbols[0] || fallbackSym;
        const symbolsList = detectedSymbols.length > 0 ? detectedSymbols : [primarySymbol];

        const bot = {
            id: 'bot_ex5_' + Date.now(),
            name: cleanName,
            symbol: primarySymbol,
            symbols: symbolsList,
            multiAsset: isMulti,
            timeframe: (this.dom.selectTf ? this.dom.selectTf.value : '1h'),
            magic: Math.floor(1000 + Math.random() * 8999),
            description: `Expert Advisor MT5 compilado (.ex5) con parámetros extraídos dinámicamente del binario.`,
            strategyType: 'donchian_breakout',
            category: isMulti ? 'Bot MT5 Multi-Activo (.ex5)' : 'Bot MT5 (.ex5)',
            riskMode: 'LOTS',
            riskValue: 0.10,
            params: {
                donchianPeriod: 20,
                atrPeriod: 14,
                slAtrMult: 1.5,
                tpAtrMult: 3.0,
                stopLossPct: 2.0,
                takeProfitPct: 4.5
            }
        };

        // Escanear cadenas en busca de Magic Number, inputs y patrones
        strings.forEach(s => {
            const lower = s.toLowerCase();
            if (lower.includes('magic') && /\d+/.test(s)) {
                const match = s.match(/magic[^\d]*(\d+)/i) || s.match(/\d+/);
                if (match) {
                    const num = parseInt(match[1] || match[0], 10);
                    if (num > 100) bot.magic = num;
                }
            }
            if (s.startsWith('Inp') || s.startsWith('inp')) {
                const paramName = s.replace(/^inp/i, '');
                const cleanKey = paramName.charAt(0).toLowerCase() + paramName.slice(1);
                if (!bot.params[cleanKey]) {
                    if (cleanKey.toLowerCase().includes('period') || cleanKey.toLowerCase().includes('len')) {
                        bot.params[cleanKey] = 20;
                    } else if (cleanKey.toLowerCase().includes('mult') || cleanKey.toLowerCase().includes('ratio')) {
                        bot.params[cleanKey] = 1.5;
                    } else {
                        bot.params[cleanKey] = 10;
                    }
                }
            }

            if (lower.includes('vcp') || lower.includes('squeeze')) {
                bot.strategyType = 'vcp_squeeze';
            } else if (lower.includes('momentum')) {
                bot.strategyType = 'sqz_momentum';
            } else if (lower.includes('ema') || lower.includes('ma_cross')) {
                bot.strategyType = 'cruce_ema';
            } else if (lower.includes('breakout') || lower.includes('donchian')) {
                bot.strategyType = 'donchian_breakout';
            }
        });

        return bot;
    }

    parseMQL5(code, filename = '') {
        const cleanName = filename ? filename.replace(/\.(mq5|txt)$/i, '').replace(/[_-]/g, ' ') : 'Bot MQL5';
        const detectedSymbols = this.detectarSimbolosDeBot(code, filename);
        const isMulti = detectedSymbols.length > 1;
        const fallbackSym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : 'BTC-USD');
        const primarySymbol = detectedSymbols[0] || fallbackSym;
        const symbolsList = detectedSymbols.length > 0 ? detectedSymbols : [primarySymbol];

        const bot = {
            id: 'bot_mql5_' + Date.now(),
            name: cleanName,
            symbol: primarySymbol,
            symbols: symbolsList,
            multiAsset: isMulti,
            timeframe: (this.dom.selectTf ? this.dom.selectTf.value : '1h'),
            magic: Math.floor(1000 + Math.random() * 8999),
            description: 'Expert Advisor MQL5 personalizado.',
            strategyType: 'donchian_breakout',
            category: isMulti ? 'Bot MT5 Multi-Activo (.mq5)' : 'Bot MT5 (.mq5)',
            riskMode: 'LOTS',
            riskValue: 0.10,
            params: {}
        };

        const propDesc = code.match(/#property\s+description\s+["']([^"']+)["']/i);
        if (propDesc && propDesc[1]) bot.description = propDesc[1];

        const propName = code.match(/\/\/\s*\|\s*([a-zA-Z0-9_\- ]+)\.mq5/i);
        if (propName && propName[1]) bot.name = propName[1].trim();

        // Magic Number
        const magicMatch = code.match(/(?:input|sinput)\s+(?:ulong|int|uint|long)\s+[a-zA-Z0-9_]*magic[a-zA-Z0-9_]*\s*=\s*(\d+)/i)
            || code.match(/#define\s+[a-zA-Z0-9_]*MAGIC[a-zA-Z0-9_]*\s+(\d+)/i)
            || code.match(/(?:ulong|int|uint)\s+[a-zA-Z0-9_]*Magic(?:Number)?\s*=\s*(\d+)/i);
        if (magicMatch && magicMatch[1]) {
            bot.magic = parseInt(magicMatch[1], 10);
        }

        // Parse inputs
        const inputRegex = /(?:input|sinput)\s+(?:group\s+["'][^"']*["']\s*;|([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_]+)\s*(?:=\s*([^;]+))?\s*;(?:\s*\/\/\s*([^\r\n]+))?)/gi;
        let match;
        while ((match = inputRegex.exec(code)) !== null) {
            const type = match[1];
            const varName = match[2];
            let valRaw = match[3];

            if (!varName) continue;
            if (valRaw !== undefined) valRaw = valRaw.trim();
            else valRaw = '';

            let val = valRaw;
            if (type === 'bool') {
                val = valRaw.toLowerCase() === 'true';
            } else if (['int', 'uint', 'ulong', 'long', 'char', 'short'].includes(type)) {
                val = parseInt(valRaw, 10);
                if (isNaN(val)) val = 0;
            } else if (['double', 'float'].includes(type)) {
                val = parseFloat(valRaw);
                if (isNaN(val)) val = 0.0;
            } else if (type === 'string') {
                val = valRaw.replace(/^["']|["']$/g, '');
            } else {
                if (valRaw.toLowerCase() === 'true') val = true;
                else if (valRaw.toLowerCase() === 'false') val = false;
                else if (!isNaN(Number(valRaw)) && valRaw !== '') val = Number(valRaw);
            }

            let paramKey = varName;
            paramKey = paramKey.replace(/^(?:inp_|Inp_|inp|Inp)/, '');
            if (paramKey.length > 0) {
                paramKey = paramKey.charAt(0).toLowerCase() + paramKey.slice(1);
            } else {
                paramKey = varName;
            }

            bot.params[paramKey] = val;
        }

        // Detectar tipo de estrategia según indicadores presentes
        const codeLower = code.toLowerCase();
        if (/\bvcp\b/i.test(codeLower) || (codeLower.includes('bands') && codeLower.includes('donchian'))) {
            bot.strategyType = 'vcp_squeeze';
        } else if (/\b(squeeze|keltner)\b/i.test(codeLower)) {
            bot.strategyType = 'sqz_momentum';
        } else if (/\b(ema|ima|moving_average)\b/i.test(codeLower)) {
            bot.strategyType = 'cruce_ema';
        } else if (/\b(macd|imacd)\b/i.test(codeLower)) {
            bot.strategyType = 'macd_trend';
        } else if (/\b(donchian|breakout|channel)\b/i.test(codeLower)) {
            bot.strategyType = 'donchian_breakout';
        } else if (/\b(rsi|irsi|relative_strength)\b/i.test(codeLower)) {
            bot.strategyType = 'rsi_reversion';
        }

        // Parámetros por defecto si está vacío
        if (Object.keys(bot.params).length === 0) {
            bot.params = {
                fastPeriod: 20,
                slowPeriod: 50,
                donchianPeriod: 24,
                atrPeriod: 14,
                stopLossPct: 2.0,
                takeProfitPct: 4.5
            };
        }

        return bot;
    }

    procesarArchivoBot(file) {
        if (!file) return;
        const name = file.name;
        const lower = name.toLowerCase();

        const statusEl = this.dom.btImportStatus;
        if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.innerText = `⏳ Analizando archivo: ${name}...`;
        }

        if (lower.endsWith('.mq5') || lower.endsWith('.txt')) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const code = e.target.result;
                const bot = this.parseMQL5(code, name);
                this.cargarBotEnFormularioImport(bot);
            };
            reader.readAsText(file);
        } else if (lower.endsWith('.ex5')) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const buffer = e.target.result;
                let bot = this.parseEX5(buffer, name);

                const invoke = this._getTauriInvoke();
                const cleanBase = name.replace(/\.ex5$/i, '');
                let linkedSrc = null;

                if (invoke) {
                    try {
                        const rawSrc = await invoke('buscar_fuente_bot_local', { baseName: cleanBase });
                        if (rawSrc && rawSrc.content) {
                            linkedSrc = {
                                content: rawSrc.content,
                                filename: rawSrc.filename || (rawSrc.is_mq5 ? `${cleanBase}.mq5` : `${cleanBase}.json`),
                                isMq5: !!rawSrc.is_mq5,
                                isJson: !!rawSrc.is_json
                            };
                        }
                    } catch (err) {}
                } else if (typeof fetch === 'function') {
                    try {
                        const resp = await fetch(`/api/backtest/find_bot_source?name=${encodeURIComponent(cleanBase)}`);
                        if (resp.ok) {
                            const data = await resp.json();
                            if (data && data.success && data.content) {
                                linkedSrc = data;
                            }
                        }
                    } catch (err) {}
                }

                if (linkedSrc && linkedSrc.content) {
                    try {
                        if (linkedSrc.isMq5) {
                            const botMq5 = this.parseMQL5(linkedSrc.content, linkedSrc.filename || `${cleanBase}.mq5`);
                            bot = { ...bot, ...botMq5, name: bot.name || botMq5.name, isLinkedToMq5: true, linkedFile: linkedSrc.filename };
                            console.log(`🔗 Auto-vinculado con código fuente .mq5 (${linkedSrc.filename}). Activos extraídos:`, bot.symbols);
                        } else if (linkedSrc.isJson) {
                            const parsed = JSON.parse(linkedSrc.content);
                            if (parsed.symbols || parsed.symbol) {
                                bot.symbols = Array.isArray(parsed.symbols) && parsed.symbols.length > 0 ? parsed.symbols : [parsed.symbol];
                                bot.symbol = bot.symbols[0];
                                bot.multiAsset = bot.symbols.length > 1;
                                bot.isLinkedToMq5 = true;
                                bot.linkedFile = linkedSrc.filename;
                            }
                            if (parsed.params && typeof parsed.params === 'object') {
                                bot.params = { ...(bot.params || {}), ...parsed.params };
                            }
                        }
                    } catch (err) {}
                }

                this.cargarBotEnFormularioImport(bot);
            };
            reader.readAsArrayBuffer(file);
        } else if (lower.endsWith('.json')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const parsed = JSON.parse(e.target.result);
                    const detectedSymbols = Array.isArray(parsed.symbols) && parsed.symbols.length > 0
                        ? parsed.symbols 
                        : (parsed.symbol ? [parsed.symbol] : this.detectarSimbolosDeBot(JSON.stringify(parsed), name));
                    const isMulti = detectedSymbols.length > 1;
                    const fallbackSym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : 'BTC-USD');
                    const primarySymbol = detectedSymbols[0] || fallbackSym;
                    const symbolsList = detectedSymbols.length > 0 ? detectedSymbols : [primarySymbol];

                    const bot = {
                        id: parsed.id || 'bot_' + Date.now(),
                        name: parsed.name || name.replace(/\.json$/i, ''),
                        symbol: primarySymbol,
                        symbols: symbolsList,
                        multiAsset: isMulti,
                        timeframe: parsed.timeframe || '1h',
                        magic: parsed.magic || 1001,
                        description: parsed.description || 'Estrategia JSON cuantitativa',
                        strategyType: parsed.strategyType || parsed.id || 'donchian_breakout',
                        category: isMulti ? 'Bot Multi-Activo' : (parsed.category || 'Bot Personalizado'),
                        params: parsed.params || {}
                    };
                    this.cargarBotEnFormularioImport(bot);
                } catch (err) {
                    if (statusEl) statusEl.innerText = `⚠️ Error al parsear JSON: ${err.message}`;
                }
            };
            reader.readAsText(file);
        } else {
            if (statusEl) statusEl.innerText = `⚠️ Extensión no reconocida. Selecciona un archivo .mq5, .ex5 o .json`;
        }
    }

    cargarBotEnFormularioImport(bot) {
        this.currentImportBot = bot;
        this._importJsonDirty = false;

        if (this.dom.btImportName) this.dom.btImportName.value = bot.name || '';
        if (this.dom.btImportMagic) this.dom.btImportMagic.value = bot.magic || 1001;
        if (this.dom.btImportStrat) this.dom.btImportStrat.value = bot.strategyType || 'donchian_breakout';
        if (this.dom.btImportSymbols) {
            this.dom.btImportSymbols.value = (bot.symbols && bot.symbols.length) 
                ? bot.symbols.join(', ') 
                : (bot.symbol || (this.dom.selectSymbol ? this.dom.selectSymbol.value : 'BTC-USD'));
        }

        this.renderizarImportParamsGrid(bot.params || {});

        if (this.dom.strategyModalEditor) {
            this.dom.strategyModalEditor.value = JSON.stringify(bot, null, 2);
        }

        // Feedback detallado con detección automática de activos
        const statusEl = this.dom.btImportStatus;
        if (statusEl) {
            statusEl.style.display = 'block';
            const syms = bot.symbols || [bot.symbol || 'BTC-USD'];
            if (syms.length > 1) {
                statusEl.innerHTML = `✅ <b>${bot.name}</b> ${bot.isLinkedToMq5 ? `(compilado .ex5 vinculado con código fuente <b>${bot.linkedFile || '.mq5'}</b>)` : ''} analizado con éxito.<br>🎯 <span style="color:var(--tv-blue); font-weight:bold;">${syms.length} Activos detectados automáticamente:</span> ${syms.map(s => `<span style="background:rgba(41,98,255,0.2); color:#5b8cff; padding:2px 6px; border-radius:3px; font-weight:bold; font-size:11px;">${s}</span>`).join(' ')} <span style="color:var(--tv-green); font-size:11px;">(Modo Multi-Activo)</span>`;
            } else {
                statusEl.innerHTML = `✅ <b>${bot.name}</b> ${bot.isLinkedToMq5 ? `(compilado .ex5 vinculado con código fuente <b>${bot.linkedFile || '.mq5'}</b>)` : ''} analizado con éxito.<br>🎯 <span style="color:var(--tv-blue); font-weight:bold;">Activo detectado automáticamente:</span> <span style="background:rgba(41,98,255,0.2); color:#5b8cff; padding:2px 6px; border-radius:3px; font-weight:bold; font-size:11px;">${syms[0]}</span>`;
            }
        }
    }

    renderizarImportParamsGrid(params) {
        const grid = this.dom.btImportParamsGrid;
        if (!grid) return;

        const entries = Object.entries(params);
        if (entries.length === 0) {
            grid.innerHTML = '<div style="color:var(--tv-text-secondary); font-size:12px; grid-column:1/-1;">Sin parámetros configurables.</div>';
            return;
        }

        const esc = (v) => (typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.escapeHtml(v)
            : String(v === undefined || v === null ? '' : v)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

        grid.innerHTML = entries.map(([key, val]) => {
            const label = this.formatearEtiquetaParametro(key);
            const isBool = typeof val === 'boolean';
            const isString = typeof val === 'string';
            const isNum = typeof val === 'number';

            if (isBool) {
                return `
                    <div class="prop-row" style="background:#131722; padding:6px 10px; border-radius:4px; border:1px solid var(--tv-border);">
                        <label style="font-size:11px;">${label}:</label>
                        <input type="checkbox" id="import-param-${key}" ${val ? 'checked' : ''} style="cursor:pointer;">
                    </div>
                `;
            } else if (isString) {
                return `
                    <div class="prop-row" style="background:#131722; padding:6px 10px; border-radius:4px; border:1px solid var(--tv-border);">
                        <label style="font-size:11px;">${label}:</label>
                        <input type="text" id="import-param-${key}" value="${esc(val)}" style="width:120px; background:#1e222d; border:1px solid #2a2e39; color:#fff; border-radius:3px; padding:3px 6px; font-size:11px;">
                    </div>
                `;
            } else {
                return `
                    <div class="prop-row" style="background:#131722; padding:6px 10px; border-radius:4px; border:1px solid var(--tv-border);">
                        <label style="font-size:11px;">${label}:</label>
                        <input type="number" id="import-param-${key}" value="${val}" step="${isNum && !Number.isInteger(val) ? '0.1' : '1'}" style="width:70px; background:#1e222d; border:1px solid #2a2e39; color:#fff; border-radius:3px; padding:3px 6px;">
                    </div>
                `;
            }
        }).join('');
    }

    importarBotDesdeEditor() {
        const modal = this.dom.strategyImportModal;
        let bot = this.currentImportBot || {};

        let name = (this.dom.btImportName && this.dom.btImportName.value.trim()) || bot.name || 'Bot Personalizado';
        name = name.replace(/^🤖\s*/, ''); // Evitar duplicar emoji 🤖
        let magic = (this.dom.btImportMagic && parseInt(this.dom.btImportMagic.value, 10)) || bot.magic || 1001;
        let stratType = (this.dom.btImportStrat && this.dom.btImportStrat.value) || bot.strategyType || 'donchian_breakout';
        let symbolsRaw = (this.dom.btImportSymbols && this.dom.btImportSymbols.value.trim()) || 'BTC-USD';
        let symbols = symbolsRaw.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
        let finalParams = { ...(bot.params || {}) };
        let customDesc = bot.description || '';
        let customId = bot.id || ('bot_' + Date.now());

        // Recoger parámetros dinámicos desde inputs del formulario
        Object.keys(finalParams).forEach(k => {
            const input = document.getElementById(`import-param-${k}`);
            if (input) {
                if (input.type === 'checkbox') {
                    finalParams[k] = input.checked;
                } else if (input.type === 'text') {
                    finalParams[k] = String(input.value || '').trim();
                } else {
                    const parsedNum = parseFloat(input.value);
                    finalParams[k] = Number.isFinite(parsedNum) ? parsedNum : 0;
                }
            }
        });

        // Si el usuario editó manualmente el JSON en #strategy-modal-editor, tomarlo como fuente prioritaria
        if (this._importJsonDirty && this.dom.strategyModalEditor && this.dom.strategyModalEditor.value.trim()) {
            try {
                const parsedJson = JSON.parse(this.dom.strategyModalEditor.value);
                if (parsedJson && typeof parsedJson === 'object') {
                    if (parsedJson.id) customId = String(parsedJson.id).trim();
                    if (parsedJson.name) name = String(parsedJson.name).trim().replace(/^🤖\s*/, '');
                    if (parsedJson.magic !== undefined && Number.isFinite(Number(parsedJson.magic))) {
                        magic = parseInt(parsedJson.magic, 10);
                    }
                    if (parsedJson.strategyType) stratType = String(parsedJson.strategyType).trim();
                    if (parsedJson.description) customDesc = String(parsedJson.description);
                    if (Array.isArray(parsedJson.symbols) && parsedJson.symbols.length > 0) {
                        symbols = parsedJson.symbols.map(s => String(s).trim().toUpperCase()).filter(Boolean);
                    } else if (parsedJson.symbol) {
                        symbols = [String(parsedJson.symbol).trim().toUpperCase()].filter(Boolean);
                    }
                    if (parsedJson.params && typeof parsedJson.params === 'object') {
                        finalParams = { ...finalParams, ...parsedJson.params };
                    }
                }
            } catch (err) {
                const statusEl = this.dom.btImportStatus;
                if (statusEl) {
                    statusEl.style.display = 'block';
                    statusEl.innerText = `⚠️ JSON inválido en el editor: ${err.message}`;
                }
                return;
            }
        }

        if (symbols.length === 0) symbols = ['BTC-USD'];
        const isMulti = symbols.length > 1;

        // Asegurar que parámetros esenciales estén definidos solo si faltan
        if (finalParams.stopLossPct === undefined) finalParams.stopLossPct = 2.0;
        if (finalParams.takeProfitPct === undefined) finalParams.takeProfitPct = 4.5;

        const normalizedNewKey = this.normalizarClaveBotMT5(name);
        let botId = customId;
        if (normalizedNewKey) {
            const duplicateIds = [];
            this.customStrategies.forEach((existing, existingId) => {
                if (existing && existingId !== botId && this.normalizarClaveBotMT5(existing.name) === normalizedNewKey) {
                    duplicateIds.push(existingId);
                }
            });
            if (duplicateIds.length > 0 && (!bot.id || customId.startsWith('bot_') || customId.startsWith('mt5_ea_'))) {
                botId = duplicateIds[0];
            }
            duplicateIds.forEach((dupId) => {
                if (dupId !== botId) {
                    this.customStrategies.delete(dupId);
                    if (window.MT5Emulator && window.MT5Emulator.botsCatalog && window.MT5Emulator.botsCatalog[dupId]) {
                        delete window.MT5Emulator.botsCatalog[dupId];
                    }
                }
            });
        }
        this._importJsonDirty = false;

        const finalBot = {
            id: botId,
            name: `🤖 ${name}`,
            category: isMulti ? 'Bot Multi-Activo' : 'Bot Personalizado',
            description: customDesc || `Estrategia personalizada (${stratType})`,
            strategyType: stratType,
            multiAsset: isMulti,
            symbols: symbols,
            symbol: symbols[0] || 'BTC-USD',
            magic: magic,
            params: finalParams
        };

        // Registrar en el Strategy Tester
        this.customStrategies.set(botId, finalBot);
        this.guardarCustomStrategies();

        // Sincronizar con la Flota de MT5 para que esté disponible en vivo
        if (window.MT5Emulator && window.MT5Emulator.botsCatalog) {
            window.MT5Emulator.botsCatalog[botId] = {
                id: botId,
                name: name,
                enabled: true,
                symbol: symbols[0] || 'BTC-USD',
                symbols: symbols,
                multiAsset: isMulti,
                timeframe: '1h',
                strategyType: stratType,
                magic: magic,
                riskMode: 'LOTS',
                riskValue: 0.10,
                params: finalParams
            };
            if (typeof window.MT5Emulator.guardarBotsCustom === 'function') {
                window.MT5Emulator.guardarBotsCustom();
            }
        }

        // Re-poblar selectores para que incluyan el nuevo bot
        this.poblarSelectoresEstrategia();

        // Activar y configurar automáticamente el bot recién cargado
        this.seleccionarEstrategia(botId);

        if (modal) modal.style.display = 'none';
        console.log(`🤖 Bot '${name}' cargado y activado con éxito en el Tester.`);
    }

    importarDesdeFlotaMT5() {
        const fleetBots = (window.MT5Emulator && window.MT5Emulator.botsCatalog) ? window.MT5Emulator.botsCatalog : {};
        const botKeys = Object.keys(fleetBots);

        if (botKeys.length === 0) {
            alert("⚠️ No hay bots activos configurados en la flota del emulador MT5.");
            return;
        }

        const botListNames = botKeys.map((k, i) => `${i + 1}. ${fleetBots[k].name} (${fleetBots[k].strategyType || 'Breakout'})`).join('\n');
        const elegida = prompt(`Seleccione el número del bot de la Flota MT5 a importar al Tester:\n\n${botListNames}`, "1");
        if (!elegida) return;

        const idx = parseInt(elegida, 10) - 1;
        if (idx >= 0 && idx < botKeys.length) {
            const b = fleetBots[botKeys[idx]];
            this.cargarBotEnFormularioImport(b);
            const statusEl = this.dom.btImportStatus;
            if (statusEl) {
                statusEl.style.display = 'block';
                statusEl.innerText = `✅ Bot '${b.name}' importado desde la Flota MT5.`;
            }
        }
    }

    limpiarFormularioImportBot() {
        this.currentImportBot = null;
        this._importJsonDirty = false;
        if (this.dom.strategyModalFile) this.dom.strategyModalFile.value = '';
        if (this.dom.strategyFileInput) this.dom.strategyFileInput.value = '';
        if (this.dom.btImportStatus) {
            this.dom.btImportStatus.style.display = 'none';
            this.dom.btImportStatus.innerHTML = '';
        }
        if (this.dom.btImportName) this.dom.btImportName.value = '';
        if (this.dom.btImportMagic) this.dom.btImportMagic.value = '1001';
        if (this.dom.btImportStrat) this.dom.btImportStrat.value = 'donchian_breakout';
        if (this.dom.btImportSymbols) this.dom.btImportSymbols.value = '';
        if (this.dom.btImportParamsGrid) {
            this.dom.btImportParamsGrid.innerHTML = '<div style="font-size: 11px; color: var(--text-muted); grid-column: 1/-1;">Cargue o arrastre un archivo .mq5, .ex5 o .json para analizar y editar sus parámetros.</div>';
        }
        if (this.dom.strategyModalEditor) {
            this.dom.strategyModalEditor.value = '';
        }
    }

    abrirModalImportacion() {
        this.limpiarFormularioImportBot();
        if (this.dom.strategyImportModal) {
            this.dom.strategyImportModal.style.display = 'flex';
        } else if (this.dom.strategyFileInput) {
            this.dom.strategyFileInput.value = '';
            this.dom.strategyFileInput.click();
        }
    }

    initModalImportacion() {
        const modal = this.dom.strategyImportModal;
        if (!modal) return;

        const btnClose = document.getElementById('modal-strategy-close');
        const btnCancel = document.getElementById('btn-strategy-import-cancel');
        const btnApply = document.getElementById('btn-strategy-import-apply');
        const btnPickFile = document.getElementById('btn-bt-pick-bot-file');
        const fileInput = document.getElementById('strategy-modal-file');
        const dropzone = this.dom.btDropzoneBot;
        const btnFleet = this.dom.btnBtImportFromFleet;

        const cerrarModal = () => { modal.style.display = 'none'; };
        if (btnClose) btnClose.onclick = cerrarModal;
        if (btnCancel) btnCancel.onclick = cerrarModal;

        const abrirSelectorArchivo = (e) => {
            if (e) e.stopPropagation();
            if (fileInput) {
                fileInput.value = '';
                fileInput.click();
            }
        };

        if (btnPickFile) btnPickFile.onclick = abrirSelectorArchivo;
        if (dropzone) dropzone.onclick = abrirSelectorArchivo;

        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (file) this.procesarArchivoBot(file);
            });
        }

        if (this.dom.strategyModalEditor) {
            const markDirty = () => { this._importJsonDirty = true; };
            this.dom.strategyModalEditor.addEventListener('input', markDirty);
            this.dom.strategyModalEditor.addEventListener('change', markDirty);
        }

        // Drag & drop en dropzone de bot
        if (dropzone) {
            dropzone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = 'var(--tv-blue)';
                dropzone.style.background = 'rgba(41,98,255,0.08)';
            });
            dropzone.addEventListener('dragleave', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = 'var(--tv-border)';
                dropzone.style.background = 'rgba(255,255,255,0.02)';
            });
            dropzone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = 'var(--tv-border)';
                dropzone.style.background = 'rgba(255,255,255,0.02)';
                if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    this.procesarArchivoBot(e.dataTransfer.files[0]);
                }
            });
        }

        if (btnFleet) {
            btnFleet.onclick = () => this.importarDesdeFlotaMT5();
        }

        if (btnApply) {
            btnApply.onclick = () => this.importarBotDesdeEditor();
        }
    }

    // =========================================================================
    // GESTOR DE DATOS HISTÓRICOS CSV Y LECTURA DE CARPETAS
    // =========================================================================
    parseCSVData(csvText, fileName = '') {
        if (!csvText || typeof csvText !== 'string') return [];
        const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0 && !l.startsWith('#'));
        if (lines.length < 2) return [];

        // Detectar delimitador analizando la primera línea
        const headerLine = lines[0];
        let delimiter = ',';
        if (headerLine.includes('\t')) delimiter = '\t';
        else if (headerLine.includes(';')) delimiter = ';';

        const headers = headerLine.split(delimiter).map(h => h.trim().toLowerCase().replace(/['"]/g, ''));

        // Localizar índices de columnas
        let idxTime = -1, idxDate = -1, idxOnlyTime = -1;
        let idxOpen = -1, idxHigh = -1, idxLow = -1, idxClose = -1, idxVol = -1;

        headers.forEach((h, i) => {
            if (h === 'datetime' || h === 'timestamp' || h === 'time_utc' || h === 'open_time' || h === '0') {
                idxTime = i;
            } else if (h === 'date' || h === '<date>') {
                idxDate = i;
            } else if (h === 'time' || h === '<time>') {
                idxOnlyTime = i;
            } else if (h === 'open' || h === 'bid_open' || h === '<open>') {
                idxOpen = i;
            } else if (h === 'high' || h === 'bid_high' || h === '<high>') {
                idxHigh = i;
            } else if (h === 'low' || h === 'bid_low' || h === '<low>') {
                idxLow = i;
            } else if (h === 'close' || h === 'bid_close' || h === '<close>') {
                idxClose = i;
            } else if (h.includes('vol') || h === '<vol>' || h === '<tickvol>') {
                idxVol = i;
            }
        });

        // Si no se detectó cabecera explícita, usar orden estándar por defecto
        if (idxOpen === -1 && lines.length > 1) {
            idxTime = 0;
            idxOpen = 1;
            idxHigh = 2;
            idxLow = 3;
            idxClose = 4;
            idxVol = 5;
        }

        const candles = [];
        let baseTime = Math.floor(Date.now() / 1000) - (lines.length * 3600);

        for (let i = 1; i < lines.length; i++) {
            const parts = lines[i].split(delimiter).map(p => p.trim().replace(/['"]/g, ''));
            if (parts.length < 4) continue;

            // Extraer tiempo
            let ts = 0;
            let timeStr = '';
            if (idxDate !== -1 && idxOnlyTime !== -1) {
                timeStr = `${parts[idxDate]} ${parts[idxOnlyTime]}`;
            } else if (idxTime !== -1) {
                timeStr = parts[idxTime];
            } else if (idxDate !== -1) {
                timeStr = parts[idxDate];
            }

            if (timeStr) {
                if (!isNaN(Number(timeStr)) && !timeStr.includes('-') && !timeStr.includes('/') && !timeStr.includes(':')) {
                    const num = Number(timeStr);
                    if (num > 1e14) ts = Math.floor(num / 1000000);      // Microsegundos -> Segundos
                    else if (num > 1e10) ts = Math.floor(num / 1000);    // Milisegundos -> Segundos
                    else ts = Math.floor(num);                           // Segundos
                } else {
                    // Normalizar fechas estilo MT5: "2024.01.02 08:00:00" forzando UTC si no trae zona horaria
                    let normalizedDate = timeStr.replace(/(\d{4})\.(\d{2})\.(\d{2})/, '$1-$2-$3').trim();
                    if (normalizedDate.includes(' ') && !normalizedDate.includes('T')) {
                        normalizedDate = normalizedDate.replace(' ', 'T');
                    }
                    if (!normalizedDate.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(normalizedDate)) {
                        normalizedDate += 'Z';
                    }
                    const parsedDate = Date.parse(normalizedDate);
                    if (!isNaN(parsedDate)) {
                        ts = Math.floor(parsedDate / 1000);
                    } else {
                        const directParsed = Date.parse(timeStr);
                        if (!isNaN(directParsed)) {
                            ts = Math.floor(directParsed / 1000);
                        }
                    }
                }
            }

            if (!ts || isNaN(ts) || ts <= 0) {
                ts = baseTime + (i * 3600);
            }

            const o = parseFloat(parts[idxOpen !== -1 ? idxOpen : 1]);
            const h = parseFloat(parts[idxHigh !== -1 ? idxHigh : 2]);
            const l = parseFloat(parts[idxLow !== -1 ? idxLow : 3]);
            const c = parseFloat(parts[idxClose !== -1 ? idxClose : 4]);
            const v = (idxVol !== -1 && parts[idxVol]) ? parseFloat(parts[idxVol]) : 100;

            if (Number.isFinite(o) && Number.isFinite(h) && Number.isFinite(l) && Number.isFinite(c) && o > 0 && h > 0 && l > 0 && c > 0) {
                candles.push({
                    time: ts,
                    open: o,
                    high: Math.max(h, o, c),
                    low: Math.min(l, o, c),
                    close: c,
                    volume: (Number.isFinite(v) && v >= 0) ? v : 100
                });
            }
        }

        // Ordenar cronológicamente y limpiar duplicados de timestamp
        candles.sort((a, b) => a.time - b.time);
        const deduplicated = [];
        let prevT = 0;
        for (const c of candles) {
            if (c.time > prevT) {
                deduplicated.push(c);
                prevT = c.time;
            }
        }

        return deduplicated;
    }

    detectarSimboloDeNombre(fileName = '') {
        const clean = fileName.toUpperCase().replace(/\.(CSV|TXT)$/i, '');
        const symsConocidos = ['XAUUSD', 'GOLD', 'BTC-USD', 'BTCUSD', 'ETH-USD', 'ETHUSD', 'SOL-USD', 'SOLUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'NASDAQ', 'NDX', 'SP500', 'SPX', 'NVDA', 'AAPL', 'TSLA'];

        for (const s of symsConocidos) {
            if (clean.includes(s.replace('-', '')) || clean.includes(s)) {
                return s.includes('BTC') ? 'BTC-USD' : (s.includes('ETH') ? 'ETH-USD' : (s.includes('SOL') ? 'SOL-USD' : (s === 'GOLD' ? 'XAUUSD' : s)));
            }
        }

        const match = clean.match(/^([A-Z0-9_-]+)/);
        return match ? match[1] : 'CUSTOM-SYM';
    }

    resolverDatasetCSV(sym) {
        if (!sym || !this.csvDatasets) return null;
        if (this.csvDatasets[sym] && this.csvDatasets[sym].length >= 10) {
            return { symbol: sym, candles: this.csvDatasets[sym] };
        }
        const clean = sym.toUpperCase().replace(/[-_/]/g, '');
        for (const [s, c] of Object.entries(this.csvDatasets)) {
            if (!c || c.length < 10) continue;
            const sClean = s.toUpperCase().replace(/[-_/]/g, '');
            if (sClean === clean || 
                (clean.includes('XAU') && sClean.includes('GOLD')) || 
                (clean.includes('GOLD') && sClean.includes('XAU')) ||
                (clean.includes('BTC') && sClean.includes('BTC')) ||
                (clean.includes('ETH') && sClean.includes('ETH')) ||
                (clean.includes('SOL') && sClean.includes('SOL')) ||
                (clean.includes('EUR') && sClean.includes('EUR'))) {
                return { symbol: s, candles: c };
            }
        }
        return null;
    }

    async intentarCargarCSVLocalParaSimbolo(sym) {
        if (!sym) return null;
        const invoke = (window.__TAURI__ && window.__TAURI__.core)
            ? window.__TAURI__.core.invoke
            : (window.__TAURI__ ? window.__TAURI__.invoke : null);
        const clean = sym.toUpperCase().replace(/[-_/]/g, '');
        const matchEntry = (f) => {
            const sClean = (f.symbol || '').toUpperCase().replace(/[-_/]/g, '');
            const fnClean = (f.filename || f.name || '').toUpperCase().replace(/[-_/]/g, '');
            return sClean === clean ||
                fnClean.includes(clean) ||
                (clean.includes('XAU') && fnClean.includes('GOLD')) ||
                (clean.includes('GOLD') && fnClean.includes('XAU')) ||
                (clean.includes('BTC') && fnClean.includes('BTC')) ||
                (clean.includes('ETH') && fnClean.includes('ETH'));
        };

        try {
            if (invoke) {
                const files = await invoke('listar_csvs_locales');
                if (Array.isArray(files) && files.length > 0) {
                    const match = files.find(matchEntry);
                    if (match && match.rel_path) {
                        const content = await invoke('leer_csv_local', { relPath: match.rel_path, maxLines: 50000 });
                        const candles = this.parseCSVData(content, match.filename || match.rel_path);
                        if (candles && candles.length >= 10) {
                            this.registrarDatasetCSV(sym, candles, match.filename || match.rel_path);
                            return candles;
                        }
                    }
                }
                return null;
            }
            if (typeof fetch === 'undefined') return null;
            const resp = await fetch('/api/backtest/list_csvs');
            if (!resp.ok) return null;
            const data = await resp.json();
            if (!data.success || !data.files || data.files.length === 0) return null;

            const match = data.files.find(matchEntry);
            if (match) {
                const targetFileName = match.filename || match.name;
                const readResp = await fetch(`/api/backtest/read_csv?file=${encodeURIComponent(targetFileName)}&limit=50000`);
                if (readResp.ok) {
                    const content = await readResp.text();
                    const candles = this.parseCSVData(content, targetFileName);
                    if (candles && candles.length >= 10) {
                        this.registrarDatasetCSV(sym, candles, targetFileName);
                        return candles;
                    }
                }
            }
        } catch (e) {}
        return null;
    }

    registrarDatasetCSV(symbol, candles, fileName = '') {
        if (!candles || candles.length < 5) return;
        this.csvDatasets[symbol] = candles;
        this.currentCandles = candles;
        this.currentCandlesSymbol = symbol;

        const count = Object.keys(this.csvDatasets).length;
        if (this.dom.btCsvBadge) {
            this.dom.btCsvBadge.innerText = `${count} CSV`;
            this.dom.btCsvBadge.style.display = 'inline-block';
        }

        this.poblarSelectoresEstrategia();
        if (this.dom.selectSymbol) {
            this.dom.selectSymbol.value = symbol;
        }
        this.renderizarTablaDatasetsCSV();
        console.log(`📊 Dataset CSV '${symbol}' registrado: ${candles.length} velas.`);
    }

    renderizarTablaDatasetsCSV() {
        const tbody = this.dom.btCsvTableBody;
        if (!tbody) return;

        const entries = Object.entries(this.csvDatasets);
        if (entries.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--tv-text-secondary);">No hay datasets CSV cargados aún.</td></tr>';
            return;
        }

        const formatDate = (ts) => {
            const d = new Date(ts * 1000);
            return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
        };

        const esc = (v) => (typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.escapeHtml(v)
            : String(v === undefined || v === null ? '' : v)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

        tbody.innerHTML = entries.map(([sym, candles]) => {
            const first = candles[0];
            const last = candles[candles.length - 1];
            const range = `${formatDate(first.time)} ➔ ${formatDate(last.time)}`;
            const safeSym = esc(sym);

            return `
                <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                    <td style="padding:8px; font-weight:bold; color:var(--tv-blue);">${safeSym}</td>
                    <td style="padding:8px; font-weight:bold; color:#fff;">${candles.length.toLocaleString()}</td>
                    <td style="padding:8px; color:var(--tv-text-secondary); font-size:11px;">${range}</td>
                    <td style="padding:8px; font-size:11px;">$${this.formatPrecio(last.close)}</td>
                    <td style="padding:8px; display:flex; gap:6px;">
                        <button class="btn-table-action" data-csv-action="use" data-csv-sym="${safeSym}" style="background:#089981; color:#fff; border:none; padding:3px 8px; border-radius:3px; cursor:pointer;">▶ Usar</button>
                        <button class="btn-table-action" data-csv-action="delete" data-csv-sym="${safeSym}" style="background:#f23645; color:#fff; border:none; padding:3px 8px; border-radius:3px; cursor:pointer;">🗑️</button>
                    </td>
                </tr>
            `;
        }).join('');

        if (!tbody._hasCsvDelegate) {
            tbody._hasCsvDelegate = true;
            tbody.addEventListener('click', (e) => {
                const btn = e.target && e.target.closest ? e.target.closest('button[data-csv-action]') : null;
                if (!btn) return;
                const action = btn.getAttribute('data-csv-action');
                const symKey = btn.getAttribute('data-csv-sym');
                if (action === 'use') this.usarDatasetEnGrafico(symKey);
                else if (action === 'delete') this.eliminarDatasetCSV(symKey);
            });
        }
    }

    usarDatasetEnGrafico(symbol) {
        if (!this.csvDatasets[symbol]) return;
        this.isMultiAsset = false;
        if (this.dom.btModeSelect) this.dom.btModeSelect.value = 'single';
        if (this.dom.btSingleSymbolWrap) this.dom.btSingleSymbolWrap.style.display = 'flex';
        if (this.dom.btMultiSymbolWrap) this.dom.btMultiSymbolWrap.style.display = 'none';

        if (this.dom.selectSymbol) {
            this.dom.selectSymbol.value = symbol;
        }

        this.currentCandles = this.csvDatasets[symbol];
        if (this.dom.btCsvModal) this.dom.btCsvModal.style.display = 'none';
        this.ejecutarBacktest();
    }

    eliminarDatasetCSV(symbol) {
        delete this.csvDatasets[symbol];
        const count = Object.keys(this.csvDatasets).length;
        if (this.dom.btCsvBadge) {
            if (count > 0) {
                this.dom.btCsvBadge.innerText = `${count} CSV`;
                this.dom.btCsvBadge.style.display = 'inline-block';
            } else {
                this.dom.btCsvBadge.style.display = 'none';
            }
        }
        this.poblarSelectoresEstrategia();
        this.renderizarTablaDatasetsCSV();
    }

    procesarArchivosCSV(files) {
        if (!files || files.length === 0) return;
        const statusEl = this.dom.btCsvStatus;
        if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.innerText = `⏳ Procesando ${files.length} archivo(s)...`;
        }

        let procesados = 0;
        Array.from(files).forEach(file => {
            if (!file.name.toLowerCase().endsWith('.csv') && !file.name.toLowerCase().endsWith('.txt')) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target.result;
                const candles = this.parseCSVData(text, file.name);
                if (candles && candles.length >= 10) {
                    const sym = this.detectarSimboloDeNombre(file.name);
                    this.registrarDatasetCSV(sym, candles, file.name);
                    procesados++;
                }

                if (statusEl) {
                    statusEl.innerText = `✅ Procesados ${procesados} datasets CSV válidos.`;
                }
            };
            reader.readAsText(file);
        });
    }

    async autoEscanearCarpetaCSV() {
        const statusEl = this.dom.btCsvStatus;
        if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.innerText = '🔍 Escaneando directorio raíz y subcarpetas en busca de archivos CSV...';
        }

        const invoke = (window.__TAURI__ && window.__TAURI__.core)
            ? window.__TAURI__.core.invoke
            : (window.__TAURI__ ? window.__TAURI__.invoke : null);

        try {
            let importados = 0;
            if (invoke) {
                const files = await invoke('listar_csvs_locales');
                if (!Array.isArray(files) || files.length === 0) {
                    if (statusEl) statusEl.innerText = 'ℹ️ No se encontraron archivos .csv en el proyecto.';
                    return;
                }
                for (const f of files) {
                    try {
                        if (!f.rel_path) continue;
                        const csvContent = await invoke('leer_csv_local', { relPath: f.rel_path, maxLines: 50000 });
                        const candles = this.parseCSVData(csvContent, f.filename || f.rel_path);
                        if (candles && candles.length >= 10) {
                            this.registrarDatasetCSV(f.symbol || this.detectarSimboloDeNombre(f.filename || f.rel_path), candles, f.filename || f.rel_path);
                            importados++;
                        }
                    } catch (e) {}
                }
            } else {
                const resp = await fetch('/api/backtest/list_csvs');
                if (!resp.ok) throw new Error('Servidor local no disponible');
                const data = await resp.json();

                if (!data.success || !data.files || data.files.length === 0) {
                    if (statusEl) statusEl.innerText = 'ℹ️ No se encontraron archivos .csv en el proyecto.';
                    return;
                }

                for (const f of data.files) {
                    try {
                        const fName = f.filename || f.name;
                        if (!fName) continue;
                        const readResp = await fetch(`/api/backtest/read_csv?file=${encodeURIComponent(fName)}&limit=50000`);
                        if (readResp.ok) {
                            const csvContent = await readResp.text();
                            const candles = this.parseCSVData(csvContent, fName);
                            if (candles && candles.length >= 10) {
                                this.registrarDatasetCSV(f.symbol || this.detectarSimboloDeNombre(fName), candles, fName);
                                importados++;
                            }
                        }
                    } catch(e) {}
                }
            }

            if (statusEl) {
                statusEl.innerText = `✅ Auto-escaneo completado: ${importados} datasets CSV cargados automáticamente.`;
            }
        } catch (err) {
            if (statusEl) {
                statusEl.innerText = `⚠️ Error al escanear: ${err.message}. Puedes usar 'Cargar Carpeta Completa' directamente.`;
            }
        }
    }

    initModalCSV() {
        const modal = this.dom.btCsvModal;
        if (!modal) return;

        const btnClose = this.dom.modalCsvClose;
        const btnDone = this.dom.btnCsvModalDone;
        const btnOpen = this.dom.btnBtCargarCsv;
        const dropzone = this.dom.btCsvDropzone;
        const fileInput = this.dom.btCsvFileInput;
        const folderInput = this.dom.btCsvFolderInput;
        const btnPickFiles = this.dom.btnBtPickCsvFiles;
        const btnPickFolder = this.dom.btnBtPickCsvFolder;
        const btnAutoScan = this.dom.btnBtAutoScanCsvs;
        const btnClear = this.dom.btnBtClearCsvs;

        const cerrarModal = () => { modal.style.display = 'none'; };
        if (btnClose) btnClose.onclick = cerrarModal;
        if (btnDone) btnDone.onclick = cerrarModal;

        if (btnOpen) {
            btnOpen.onclick = () => {
                modal.style.display = 'flex';
                this.renderizarTablaDatasetsCSV();
            };
        }

        if (btnPickFiles && fileInput) {
            btnPickFiles.onclick = () => fileInput.click();
        }
        if (fileInput) {
            fileInput.onchange = (e) => this.procesarArchivosCSV(e.target.files);
        }

        if (btnPickFolder && folderInput) {
            btnPickFolder.onclick = () => folderInput.click();
        }
        if (folderInput) {
            folderInput.onchange = (e) => this.procesarArchivosCSV(e.target.files);
        }

        if (btnAutoScan) {
            btnAutoScan.onclick = () => this.autoEscanearCarpetaCSV();
        }

        if (btnClear) {
            btnClear.onclick = () => {
                this.csvDatasets = {};
                if (this.dom.btCsvBadge) this.dom.btCsvBadge.style.display = 'none';
                this.poblarSelectoresEstrategia();
                this.renderizarTablaDatasetsCSV();
            };
        }

        // Drag & drop de CSV o Carpetas
        if (dropzone) {
            dropzone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = 'var(--tv-blue)';
                dropzone.style.background = 'rgba(41,98,255,0.08)';
            });
            dropzone.addEventListener('dragleave', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = 'var(--tv-border)';
                dropzone.style.background = 'rgba(255,255,255,0.02)';
            });
            dropzone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = 'var(--tv-border)';
                dropzone.style.background = 'rgba(255,255,255,0.02)';
                if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    this.procesarArchivosCSV(e.dataTransfer.files);
                }
            });
        }
    }

    // =========================================================================
    // UTILIDADES & NOTIFICACIONES
    // =========================================================================
    getEstrategiaActiva() {
        if (!this.activeStrategyId) return null;
        if (this.pineStrategies && this.pineStrategies.has(this.activeStrategyId)) {
            return this.pineStrategies.get(this.activeStrategyId);
        }
        if (this.customStrategies && this.customStrategies.has(this.activeStrategyId)) {
            return this.customStrategies.get(this.activeStrategyId);
        }
        if (this.preloadedStrategies && this.preloadedStrategies[this.activeStrategyId]) {
            return this.preloadedStrategies[this.activeStrategyId];
        }
        if (window.MT5Emulator && window.MT5Emulator.botsCatalog && window.MT5Emulator.botsCatalog[this.activeStrategyId]) {
            return window.MT5Emulator.botsCatalog[this.activeStrategyId];
        }
        return null;
    }

    onCandlesLoaded() {
        // Evitar recalcular en segundo plano mientras la pestaña de Backtesting no está activa
        if (this.dom && this.dom.workspace && this.dom.workspace.classList && !this.dom.workspace.classList.contains('active')) {
            this.needsRefresh = true;
            return;
        }
        this.ejecutarBacktest();
    }

    formatPrecio(price) {
        if (typeof window !== 'undefined' && window.BacktestAnalytics && typeof window.BacktestAnalytics.formatPrecio === 'function') {
            return window.BacktestAnalytics.formatPrecio(price);
        }
        if (price === undefined || price === null || isNaN(price)) return '0.00';
        const absP = Math.abs(price);
        if (absP === 0) return '0.00';
        if (absP < 0.0001) return Number(price).toFixed(8);
        if (absP < 0.01) return Number(price).toFixed(6);
        if (absP < 20) return Number(price).toFixed(4);
        return Number(price).toFixed(2);
    }

    // =========================================================================
    // SIMULACIÓN MONTE CARLO & FAN CHART (WALL STREET RISK SUITE)
    // =========================================================================
    renderizarMonteCarlo() {
        if (!this.monteCarloResult && this.lastBacktestResult?.trades?.length >= 3) {
            this.ejecutarMonteCarlo();
        } else if (this.monteCarloResult) {
            this.renderizarFanChart();
        }
    }

    ejecutarMonteCarlo() {
        const trades = this.lastBacktestResult?.trades || [];
        if (!trades || trades.length < 3) {
            alert("⚠️ Se requieren al menos 3 operaciones ejecutadas en el Strategy Tester para correr la simulación Monte Carlo.");
            return;
        }

        const numIterations = parseInt(this.dom.mcInputIterations?.value, 10) || 1000;
        const ruinLimitPct = parseFloat(this.dom.mcInputRuin?.value) || 10.0;
        const targetGoalPct = parseFloat(this.dom.mcInputTarget?.value) || 10.0;
        const initialCapital = this.executionProps.initialCapital || 10000;
        const defaultMode = this.executionProps.orderType === 'fixed' ? 'fixed' : 'percent';
        const mode = (this.dom.mcInputMode && this.dom.mcInputMode.value) ? this.dom.mcInputMode.value : defaultMode;

        if (typeof window !== 'undefined' && window.BacktestAnalytics && typeof window.BacktestAnalytics.runMonteCarloSimulation === 'function') {
            this.monteCarloResult = window.BacktestAnalytics.runMonteCarloSimulation(trades, {
                numIterations,
                ruinLimitPct,
                targetGoalPct,
                initialCapital,
                mode
            });
            this.actualizarDOMMonteCarlo();
            this.renderizarFanChart();
            return;
        }

        const ruinCapitalThreshold = initialCapital * (1 - ruinLimitPct / 100);
        const targetCapitalThreshold = initialCapital * (1 + targetGoalPct / 100);

        const nSteps = trades.length;
        let runCap = initialCapital;
        const samples = trades.map(t => {
            const pnl = Number(t.pnl !== undefined ? t.pnl : t.profit) || 0;
            if (mode === 'fixed') return pnl;
            const balBefore = Number.isFinite(t.cumulativeBalance) ? Math.max(1, t.cumulativeBalance - pnl) : Math.max(1, runCap);
            runCap += pnl;
            return Math.max(-0.99, pnl / balBefore);
        });

        const allPaths = [];
        const finalEquities = [];
        const maxDrawdowns = [];
        let hitRuinCount = 0;
        let hitTargetCount = 0;

        const stepEquities = Array.from({ length: nSteps + 1 }, () => []);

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
                    currentEquity = mode === 'fixed'
                        ? Math.max(0, currentEquity + sample)
                        : Math.max(0, currentEquity * (1 + sample));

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

            if (iter < 80) {
                allPaths.push(path);
            }
        }

        finalEquities.sort((a, b) => a - b);
        maxDrawdowns.sort((a, b) => a - b);

        const getPercentile = (arr, p) => {
            const idx = Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * (p / 100))));
            return arr[idx];
        };

        const p5Final = getPercentile(finalEquities, 5);
        const p50Final = getPercentile(finalEquities, 50);
        const p95Final = getPercentile(finalEquities, 95);
        const maxDD95 = getPercentile(maxDrawdowns, 95);

        const riskOfRuinPct = (hitRuinCount / numIterations) * 100;
        const passTargetPct = (hitTargetCount / numIterations) * 100;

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

        this.monteCarloResult = {
            numIterations,
            initialCapital,
            ruinCapitalThreshold,
            targetCapitalThreshold,
            nSteps,
            allPaths,
            p5Final,
            p50Final,
            p95Final,
            maxDD95,
            riskOfRuinPct,
            passTargetPct,
            p5Curve,
            p25Curve,
            p50Curve,
            p75Curve,
            p95Curve
        };

        this.actualizarDOMMonteCarlo();
        this.renderizarFanChart();
    }

    actualizarDOMMonteCarlo() {
        if (!this.monteCarloResult) return;
        const res = this.monteCarloResult;

        if (this.dom.mcKpiRuin) {
            this.dom.mcKpiRuin.textContent = `${res.riskOfRuinPct.toFixed(2)}%`;
            this.dom.mcKpiRuin.style.color = res.riskOfRuinPct > 5 ? '#f23645' : res.riskOfRuinPct > 2 ? '#ff9800' : '#089981';
        }
        if (this.dom.mcKpiPass) {
            this.dom.mcKpiPass.textContent = `${res.passTargetPct.toFixed(2)}%`;
        }
        if (this.dom.mcKpiP5) {
            this.dom.mcKpiP5.textContent = `$${res.p5Final.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            this.dom.mcKpiP5.style.color = res.p5Final < res.initialCapital ? '#f23645' : '#fff';
        }
        if (this.dom.mcKpiP50) {
            this.dom.mcKpiP50.textContent = `$${res.p50Final.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            this.dom.mcKpiP50.style.color = res.p50Final >= res.initialCapital ? '#089981' : '#f23645';
        }
        if (this.dom.mcKpiP95) {
            this.dom.mcKpiP95.textContent = `$${res.p95Final.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
        if (this.dom.mcKpiMaxDd) {
            this.dom.mcKpiMaxDd.textContent = `${res.maxDD95.toFixed(2)}%`;
        }
    }

    renderizarFanChart() {
        const canvas = this.dom.mcFanChartCanvas;
        if (!canvas || !this.monteCarloResult) return;
        const res = this.monteCarloResult;

        const parent = canvas.parentElement;
        const width = parent.clientWidth || 800;
        const height = parent.clientHeight || 260;
        const dpr = window.devicePixelRatio || 1;

        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        ctx.clearRect(0, 0, width, height);

        ctx.fillStyle = '#131722';
        ctx.fillRect(0, 0, width, height);

        const padLeft = 65;
        const padRight = 20;
        const padTop = 25;
        const padBottom = 25;
        const plotW = width - padLeft - padRight;
        const plotH = height - padTop - padBottom;

        if (plotW <= 0 || plotH <= 0) return;

        let minY = Math.min(res.ruinCapitalThreshold, ...res.p5Curve);
        let maxY = Math.max(res.targetCapitalThreshold, ...res.p95Curve);
        const yRange = (maxY - minY) || 1;
        minY -= yRange * 0.05;
        maxY += yRange * 0.05;

        const nSteps = res.nSteps;
        const mapX = (step) => padLeft + (step / nSteps) * plotW;
        const mapY = (val) => padTop + plotH - ((val - minY) / (maxY - minY)) * plotH;

        ctx.strokeStyle = '#2a2e39';
        ctx.lineWidth = 1;
        ctx.fillStyle = '#787b86';
        ctx.font = '10px monospace';
        ctx.textAlign = 'right';

        const yTicks = 5;
        for (let i = 0; i <= yTicks; i++) {
            const val = minY + (i / yTicks) * (maxY - minY);
            const y = mapY(val);
            ctx.beginPath();
            ctx.moveTo(padLeft, y);
            ctx.lineTo(width - padRight, y);
            ctx.stroke();
            ctx.fillText(`$${val.toFixed(0)}`, padLeft - 6, y + 3);
        }

        ctx.textAlign = 'center';
        const xTicks = Math.min(10, nSteps);
        for (let i = 0; i <= xTicks; i++) {
            const step = Math.round((i / xTicks) * nSteps);
            const x = mapX(step);
            ctx.beginPath();
            ctx.moveTo(x, padTop);
            ctx.lineTo(x, padTop + plotH);
            ctx.stroke();
            ctx.fillText(`${step}`, x, height - 8);
        }

        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(41, 98, 255, 0.05)';
        res.allPaths.forEach(path => {
            ctx.beginPath();
            ctx.moveTo(mapX(0), mapY(path[0]));
            for (let s = 1; s <= nSteps; s++) {
                ctx.lineTo(mapX(s), mapY(path[s]));
            }
            ctx.stroke();
        });

        ctx.fillStyle = 'rgba(41, 98, 255, 0.12)';
        ctx.beginPath();
        ctx.moveTo(mapX(0), mapY(res.p95Curve[0]));
        for (let s = 1; s <= nSteps; s++) ctx.lineTo(mapX(s), mapY(res.p95Curve[s]));
        for (let s = nSteps; s >= 0; s--) ctx.lineTo(mapX(s), mapY(res.p5Curve[s]));
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(41, 98, 255, 0.22)';
        ctx.beginPath();
        ctx.moveTo(mapX(0), mapY(res.p75Curve[0]));
        for (let s = 1; s <= nSteps; s++) ctx.lineTo(mapX(s), mapY(res.p75Curve[s]));
        for (let s = nSteps; s >= 0; s--) ctx.lineTo(mapX(s), mapY(res.p25Curve[s]));
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(padLeft, mapY(res.initialCapital));
        ctx.lineTo(width - padRight, mapY(res.initialCapital));
        ctx.stroke();

        ctx.strokeStyle = '#f23645';
        ctx.beginPath();
        ctx.moveTo(padLeft, mapY(res.ruinCapitalThreshold));
        ctx.lineTo(width - padRight, mapY(res.ruinCapitalThreshold));
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#ffb74d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(mapX(0), mapY(res.p50Curve[0]));
        for (let s = 1; s <= nSteps; s++) {
            ctx.lineTo(mapX(s), mapY(res.p50Curve[s]));
        }
        ctx.stroke();
    }

    // =========================================================================
    // GENERADOR DE TEAR SHEET INSTITUCIONAL AUTÓNOMO (HTML)
    // =========================================================================
    exportarTearSheetHTML() {
        const result = this.lastBacktestResult;
        if (!result || !result.trades || result.trades.length === 0) {
            alert("⚠️ Primero debe ejecutar un backtest para poder exportar un reporte Tear Sheet.");
            return;
        }

        const stratName = result.strategy?.name || "Estrategia Cuantitativa";
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        let html;

        if (typeof window !== 'undefined' && window.BacktestAnalytics && typeof window.BacktestAnalytics.buildTearSheetHTML === 'function') {
            html = window.BacktestAnalytics.buildTearSheetHTML(result, this.executionProps);
        } else {
            const symbol = result.symbol || (result.symbols ? result.symbols.join(', ') : "MULTI");
            const m = result.metrics || {};
            const trades = result.trades || [];
            const initialCap = this.executionProps.initialCapital || 10000;
            let runningCap = initialCap;
            const equityPoints = [{ x: 0, y: initialCap }];
            trades.forEach((t, i) => {
                runningCap += (Number(t.pnl !== undefined ? t.pnl : t.profit) || 0);
                equityPoints.push({ x: i + 1, y: runningCap });
            });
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
                const pnlVal = Number(t.pnl !== undefined ? t.pnl : t.profit) || 0;
                const isLong = (t.type === 'LONG' || t.direction === 'long' || t.direction === 'LONG');
                return `<tr><td>${idx + 1}</td><td>${isLong ? 'LONG' : 'SHORT'}</td><td>${t.symbol || symbol}</td><td>-</td><td>${this.formatPrecio(t.entryPrice)}</td><td>${this.formatPrecio(t.exitPrice)}</td><td>$${pnlVal.toFixed(2)}</td></tr>`;
            }).join('');
            const sharpeV = Number(m.sharpeRatio !== undefined ? m.sharpeRatio : (m.sharpe || 0));
            const sortinoV = Number(m.sortinoRatio !== undefined ? m.sortinoRatio : (m.sortino || 0));
            const maxDDUsd = Number(m.maxDrawdownUSD !== undefined ? m.maxDrawdownUSD : (m.maxDrawdown || 0));
            const winCnt = Number(m.winningTrades !== undefined ? m.winningTrades : (m.winTrades || 0));
            const expV = Number(m.expectancy !== undefined ? m.expectancy : (m.avgTrade || 0));
            html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>QuantVisor Tear Sheet - ${stratName}</title></head><body><h1>${stratName}</h1><p>Sharpe: ${sharpeV.toFixed(2)} Sortino: ${sortinoV.toFixed(2)} MaxDD: $${maxDDUsd.toFixed(2)} Wins: ${winCnt} Expectancy: $${expV.toFixed(2)}</p><svg viewBox="0 0 ${svgWidth} ${svgHeight}"><polyline fill="none" stroke="#2962ff" stroke-width="2" points="${ptsPolyline}"/></svg><table><tbody>${tradesRows}</tbody></table></body></html>`;
        }

        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `TearSheet_${stratName.replace(/\s+/g, '_')}_${timestamp}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // =========================================================================
    // LABORATORIO CUANTITATIVO AVANZADO (PROPUESTA C)
    // =========================================================================
    cambiarVistaQuantLab(viewId) {
        this.activeQuantLabView = viewId;
        if (this.dom.qlabSubtabBtns) {
            this.dom.qlabSubtabBtns.forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-qlab-view') === viewId);
            });
        }
        if (this.dom.qlabPanels) {
            this.dom.qlabPanels.forEach(panel => {
                panel.classList.toggle('active', panel.id === viewId);
            });
        }
        if (viewId === 'qlab-view-compare') {
            setTimeout(() => this.renderizarComparadorSnapshots(), 40);
        }
    }

    poblarControlesQuantLab() {
        const ql = (typeof window !== 'undefined' && window.BacktestQuantLab) ? window.BacktestQuantLab : null;
        if (!ql || !this.dom.qlabParamX || !this.dom.qlabParamY) return;
        const strat = this.getEstrategiaActiva();
        const optParams = ql.getOptimizableParams(strat);
        if (optParams.length === 0) {
            this.dom.qlabParamX.innerHTML = '<option value="">Sin parámetros numéricos</option>';
            this.dom.qlabParamY.innerHTML = '<option value="">Sin parámetros numéricos</option>';
            return;
        }
        const optsHtml = optParams.map(p => `<option value="${p.key}">${this.formatearEtiquetaParametro(p.key)}</option>`).join('');
        this.dom.qlabParamX.innerHTML = optsHtml;
        this.dom.qlabParamY.innerHTML = optsHtml;
        this.dom.qlabParamX.value = optParams[0].key;
        this.dom.qlabParamY.value = optParams[optParams.length > 1 ? 1 : 0].key;
        this.sincronizarRangosParamQuantLab('x');
        this.sincronizarRangosParamQuantLab('y');
    }

    sincronizarRangosParamQuantLab(axis) {
        const ql = (typeof window !== 'undefined' && window.BacktestQuantLab) ? window.BacktestQuantLab : null;
        if (!ql) return;
        const strat = this.getEstrategiaActiva();
        const optParams = ql.getOptimizableParams(strat);
        const sel = axis === 'x' ? this.dom.qlabParamX : this.dom.qlabParamY;
        const minEl = axis === 'x' ? this.dom.qlabXMin : this.dom.qlabYMin;
        const maxEl = axis === 'x' ? this.dom.qlabXMax : this.dom.qlabYMax;
        const stepsEl = axis === 'x' ? this.dom.qlabXSteps : this.dom.qlabYSteps;
        if (!sel || !minEl || !maxEl) return;
        const found = optParams.find(p => p.key === sel.value);
        if (!found) return;
        minEl.value = found.defaultMin;
        maxEl.value = found.defaultMax;
        if (stepsEl && !stepsEl.value) stepsEl.value = found.defaultSteps;
    }

    async obtenerMapaVelasMultiActivo() {
        const strat = this.getEstrategiaActiva();
        let syms = [];
        if (this.dom.btMultiSymbolsInput && this.dom.btMultiSymbolsInput.value.trim()) {
            syms = this.dom.btMultiSymbolsInput.value.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
        }
        if (syms.length === 0 && strat && Array.isArray(strat.symbols) && strat.symbols.length > 0) {
            syms = strat.symbols.slice();
        }
        if (syms.length === 0) syms = (this.multiAssetSymbols || ['BTC-USD', 'ETH-USD', 'XAUUSD']).slice();

        const curTf = (this.dom.selectTf ? this.dom.selectTf.value : null) || window.currentInterval || '1h';
        const existing = this.multiAssetCandlesMap || {};
        const outMap = {};
        for (const sym of syms) {
            if (Array.isArray(existing[sym]) && existing[sym].length >= 30) {
                outMap[sym] = existing[sym];
            } else {
                const raw = await this.obtenerVelasParaSimbolo(sym, curTf);
                const sliced = this.aplicarFiltroRangoCandles(raw);
                if (Array.isArray(sliced) && sliced.length >= 30) {
                    outMap[sym] = sliced;
                }
            }
        }
        return outMap;
    }

    evaluarCarteraMultiActivo(candlesBySym, strat, initCap = 10000, timeWindow = null) {
        const entries = Object.entries(candlesBySym || {}).filter(([, arr]) => Array.isArray(arr) && arr.length >= 20);
        if (entries.length === 0) {
            return this.calcularMetricas([], initCap, initCap, 0, 0);
        }
        const capPerSym = initCap / entries.length;
        const allTrades = [];

        for (const [sym, fullArr] of entries) {
            let sub = fullArr;
            if (timeWindow && Number.isFinite(timeWindow.startTime) && Number.isFinite(timeWindow.endTime)) {
                const byTime = fullArr.filter(c => c.time >= timeWindow.startTime && c.time <= timeWindow.endTime);
                if (byTime.length >= 15) {
                    sub = byTime;
                } else if (Number.isFinite(timeWindow.ratioStart) && Number.isFinite(timeWindow.ratioEnd)) {
                    const i0 = Math.max(0, Math.floor(timeWindow.ratioStart * fullArr.length));
                    const i1 = Math.min(fullArr.length, Math.max(i0 + 10, Math.ceil(timeWindow.ratioEnd * fullArr.length)));
                    sub = fullArr.slice(i0, i1);
                }
            }
            if (!sub || sub.length < 15) continue;
            const sim = this.simularTradesParaVelas(sub, strat, sym, capPerSym);
            if (sim && Array.isArray(sim.trades)) {
                allTrades.push(...sim.trades);
            }
        }

        if (allTrades.length === 0) {
            return this.calcularMetricas([], initCap, initCap, 0, 0);
        }

        allTrades.sort((a, b) => (a.exitTime || 0) - (b.exitTime || 0));
        let bal = initCap;
        let peak = bal;
        let maxDDUSD = 0;
        let maxDDPct = 0;
        for (const tr of allTrades) {
            bal += tr.pnl;
            if (bal > peak) peak = bal;
            const dd = peak - bal;
            const ddPct = peak > 0 ? (dd / peak) * 100 : 0;
            if (dd > maxDDUSD) maxDDUSD = dd;
            if (ddPct > maxDDPct) maxDDPct = ddPct;
        }
        return this.calcularMetricas(allTrades, initCap, bal, maxDDUSD, maxDDPct);
    }

    async ejecutarOptimizacionGrid() {
        const ql = (typeof window !== 'undefined' && window.BacktestQuantLab) ? window.BacktestQuantLab : null;
        const strat = this.getEstrategiaActiva();
        if (!ql || !strat) return;

        let multiMap = null;
        if (this.isMultiAsset) {
            multiMap = await this.obtenerMapaVelasMultiActivo();
        }
        const multiCount = multiMap ? Object.keys(multiMap).length : 0;
        const isMultiPortfolio = !!(this.isMultiAsset && multiCount > 1);

        let candles = isMultiPortfolio
            ? Object.values(multiMap).reduce((a, b) => (b.length > a.length ? b : a), [])
            : ((this.lastBacktestResult && Array.isArray(this.lastBacktestResult.candles) && this.lastBacktestResult.candles.length >= 30)
                ? this.lastBacktestResult.candles : this.currentCandles);
        if (!candles || candles.length < 30) {
            const sym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || 'BTC-USD';
            candles = await this.obtenerVelasParaSimbolo(sym);
        }
        if (!candles || candles.length < 30) {
            alert('⚠️ Se requieren al menos 30 velas cargadas para optimizar parámetros.');
            return;
        }

        const optParams = ql.getOptimizableParams(strat);
        const paramX = (this.dom.qlabParamX && this.dom.qlabParamX.value) || (optParams[0] && optParams[0].key);
        const paramY = (this.dom.qlabParamY && this.dom.qlabParamY.value) || (optParams[1] ? optParams[1].key : paramX);
        if (!paramX || !paramY) return;

        const metaX = optParams.find(p => p.key === paramX) || { defaultMin: 5, defaultMax: 30, isInteger: true };
        const metaY = optParams.find(p => p.key === paramY) || { defaultMin: 20, defaultMax: 60, isInteger: true };
        const xValues = ql.generateParamRange(
            this.dom.qlabXMin ? parseFloat(this.dom.qlabXMin.value) : metaX.defaultMin,
            this.dom.qlabXMax ? parseFloat(this.dom.qlabXMax.value) : metaX.defaultMax,
            this.dom.qlabXSteps ? parseInt(this.dom.qlabXSteps.value, 10) : 5,
            metaX.isInteger
        );
        const yValues = ql.generateParamRange(
            this.dom.qlabYMin ? parseFloat(this.dom.qlabYMin.value) : metaY.defaultMin,
            this.dom.qlabYMax ? parseFloat(this.dom.qlabYMax.value) : metaY.defaultMax,
            this.dom.qlabYSteps ? parseInt(this.dom.qlabYSteps.value, 10) : 5,
            metaY.isInteger
        );
        const metricKey = (this.dom.qlabMetric && this.dom.qlabMetric.value) || 'sharpe';

        const invoke = (window.__TAURI__ && window.__TAURI__.core)
            ? window.__TAURI__.core.invoke
            : (window.__TAURI__ ? window.__TAURI__.invoke : null);
        const rustX = ql.mapJsParamToRustName(paramX);
        const rustY = ql.mapJsParamToRustName(paramY);
        const baseRustCfg = invoke ? this.construirRustConfig(strat, this.executionProps) : null;

        let gridRes = null;
        if (invoke && baseRustCfg && rustX && rustY && !strat.isPine && !isMultiPortfolio) {
            try {
                const rawRustGrid = await invoke('ejecutar_optimizacion_grid', {
                    request: {
                        base_config: baseRustCfg,
                        param_x: { name: rustX, values: xValues },
                        param_y: { name: rustY, values: yValues },
                        metric: metricKey
                    },
                    candles
                });
                if (rawRustGrid && Array.isArray(rawRustGrid.cells)) {
                    gridRes = Object.assign({}, rawRustGrid, {
                        param_x_name: paramX,
                        param_y_name: paramY,
                        engine: 'Rust Nativo'
                    });
                }
            } catch (err) {
                console.warn('Fallback Grid Optimizer JS:', err);
            }
        }

        if (!gridRes) {
            const sym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || 'BTC-USD';
            const initCap = this.executionProps.initialCapital || 10000;
            gridRes = ql.runGridSearchJS(candles, strat, (cSlice, tStrat) => {
                if (isMultiPortfolio) {
                    return this.evaluarCarteraMultiActivo(multiMap, tStrat, initCap);
                }
                const sim = this.simularTradesParaVelas(cSlice, tStrat, sym, initCap);
                return this.calcularMetricas(sim.trades, initCap, sim.finalCapital, sim.maxDrawdownUSD, sim.maxDrawdownPct, sim.equityCurve);
            }, {
                paramXName: paramX,
                paramYName: paramY,
                xValues,
                yValues,
                metric: metricKey
            });
            gridRes.engine = isMultiPortfolio
                ? `Motor JS (Multi-Activo · ${multiCount} activos)`
                : 'Motor JS';
        }

        this.lastGridResult = gridRes;
        this.renderizarHeatmapGrid();
    }

    renderizarHeatmapGrid() {
        const res = this.lastGridResult;
        const container = this.dom.qlabGridHeatmap;
        const banner = this.dom.qlabGridBestBanner;
        if (!res || !container) return;

        if (!res.cells || res.cells.length === 0) {
            if (banner) banner.style.display = 'none';
            container.innerHTML = '<div style="padding:16px; color:var(--text-muted); font-size:12px;">Sin resultados de optimización.</div>';
            return;
        }

        const best = res.best;
        const xLabel = this.formatearEtiquetaParametro(res.param_x_name);
        const yLabel = this.formatearEtiquetaParametro(res.param_y_name);

        if (banner && best) {
            banner.style.display = 'flex';
            banner.innerHTML = `
                <div>
                    <strong>Óptimo (${res.engine || 'JS'}):</strong>
                    ${xLabel}=<strong>${best.x_val}</strong>, ${yLabel}=<strong>${best.y_val}</strong> ·
                    Score ${best.score.toFixed(2)} · Retorno ${best.return_pct >= 0 ? '+' : ''}${best.return_pct.toFixed(2)}% · PF ${best.profit_factor.toFixed(2)} (${best.total_trades} trades)
                </div>
                <button type="button" id="btn-qlab-apply-best" class="bt-btn primary" style="padding:3px 10px; font-size:11px;">Aplicar Óptimo</button>
            `;
            const applyBtn = document.getElementById('btn-qlab-apply-best');
            if (applyBtn) {
                applyBtn.onclick = () => this.aplicarParametrosOptimos(res.param_x_name, best.x_val, res.param_y_name, best.y_val);
            }
        }

        const scores = res.cells.filter(c => c.total_trades > 0).map(c => c.score);
        const maxScore = scores.length ? Math.max(...scores) : 1;
        const minScore = scores.length ? Math.min(...scores) : 0;

        const rows = res.y_values.map((yVal, yi) => {
            const cellsHtml = res.x_values.map((xVal, xi) => {
                const idx = yi * res.x_values.length + xi;
                const c = res.cells[idx];
                if (!c || c.total_trades === 0) {
                    return `<td class="qlab-cell" style="color:#555a66; background:#141824;" title="Combinación inválida o sin trades">—</td>`;
                }
                const isBest = best && c.x_val === best.x_val && c.y_val === best.y_val;
                const intensity = maxScore > minScore ? Math.max(0.12, Math.min(0.45, ((c.score - minScore) / (maxScore - minScore)) * 0.35 + 0.1)) : 0.18;
                const bg = c.return_pct >= 0
                    ? `rgba(8, 153, 129, ${intensity.toFixed(2)})`
                    : `rgba(242, 54, 69, ${intensity.toFixed(2)})`;
                const txtColor = c.return_pct >= 0 ? '#a6f4d8' : '#ffb4bc';
                return `
                    <td class="qlab-cell${isBest ? ' best' : ''}" data-opt-x="${c.x_val}" data-opt-y="${c.y_val}"
                        style="background:${bg}; color:${txtColor};"
                        title="${xLabel}=${c.x_val}, ${yLabel}=${c.y_val} | Ret: ${c.return_pct.toFixed(2)}% | PF: ${c.profit_factor.toFixed(2)} | DD: -${c.max_drawdown_pct.toFixed(2)}% (${c.total_trades} tr)">
                        <div>${c.score.toFixed(2)}</div>
                        <div style="font-size:9px; opacity:0.85;">${c.return_pct >= 0 ? '+' : ''}${c.return_pct.toFixed(1)}%</div>
                    </td>
                `;
            }).join('');
            return `<tr><th>${yLabel}: ${yVal}</th>${cellsHtml}</tr>`;
        }).join('');

        container.innerHTML = `
            <table class="qlab-grid-table">
                <thead><tr><th>${yLabel} \\ ${xLabel}</th>${res.x_values.map(x => `<th>${x}</th>`).join('')}</tr></thead>
                <tbody>${rows}</tbody>
            </table>
        `;

        if (!container._hasGridClickDelegate) {
            container._hasGridClickDelegate = true;
            container.addEventListener('click', (e) => {
                const td = e.target && e.target.closest ? e.target.closest('td.qlab-cell[data-opt-x]') : null;
                if (!td || !this.lastGridResult) return;
                const xv = parseFloat(td.getAttribute('data-opt-x'));
                const yv = parseFloat(td.getAttribute('data-opt-y'));
                if (Number.isFinite(xv) && Number.isFinite(yv)) {
                    this.aplicarParametrosOptimos(this.lastGridResult.param_x_name, xv, this.lastGridResult.param_y_name, yv);
                }
            });
        }
    }

    aplicarParametrosOptimos(paramX, xVal, paramY, yVal) {
        const strat = this.getEstrategiaActiva();
        if (!strat) return;
        if (!strat.params) strat.params = {};
        if (paramX && Number.isFinite(xVal)) strat.params[paramX] = xVal;
        if (paramY && Number.isFinite(yVal)) strat.params[paramY] = yVal;
        this.monteCarloResult = null;
        this.renderizarFormularioPropiedades();
        this.ejecutarBacktest();
    }

    async ejecutarWalkForward() {
        const ql = (typeof window !== 'undefined' && window.BacktestQuantLab) ? window.BacktestQuantLab : null;
        const strat = this.getEstrategiaActiva();
        if (!ql || !strat) return;

        let multiMap = null;
        if (this.isMultiAsset) {
            multiMap = await this.obtenerMapaVelasMultiActivo();
        }
        const multiCount = multiMap ? Object.keys(multiMap).length : 0;
        const isMultiPortfolio = !!(this.isMultiAsset && multiCount > 1);

        let candles = isMultiPortfolio
            ? Object.values(multiMap).reduce((a, b) => (b.length > a.length ? b : a), [])
            : ((this.lastBacktestResult && Array.isArray(this.lastBacktestResult.candles) && this.lastBacktestResult.candles.length >= 60)
                ? this.lastBacktestResult.candles : this.currentCandles);
        if (!candles || candles.length < 60) {
            const sym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || 'BTC-USD';
            candles = await this.obtenerVelasParaSimbolo(sym);
        }
        const sym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || 'BTC-USD';
        const initCap = this.executionProps.initialCapital || 10000;
        const folds = this.dom.qlabWfaFolds ? parseInt(this.dom.qlabWfaFolds.value, 10) : 4;
        const trainPct = this.dom.qlabWfaTrainPct ? parseFloat(this.dom.qlabWfaTrainPct.value) : 70;
        const metricKey = (this.dom.qlabMetric && this.dom.qlabMetric.value) || 'sharpe';

        this.lastWfaResult = ql.runWalkForwardAnalysis(candles, strat, (cSlice, tStrat) => {
            if (isMultiPortfolio && cSlice && cSlice.length > 0) {
                const startT = cSlice[0].time;
                const endT = cSlice[cSlice.length - 1].time;
                const i0 = Math.max(0, candles.findIndex(x => x.time >= startT));
                const ratioStart = candles.length > 0 ? (i0 / candles.length) : 0;
                const ratioEnd = candles.length > 0 ? Math.min(1, (i0 + cSlice.length) / candles.length) : 1;
                return this.evaluarCarteraMultiActivo(multiMap, tStrat, initCap, {
                    startTime: startT,
                    endTime: endT,
                    ratioStart,
                    ratioEnd
                });
            }
            const sim = this.simularTradesParaVelas(cSlice, tStrat, sym, initCap);
            return this.calcularMetricas(sim.trades, initCap, sim.finalCapital, sim.maxDrawdownUSD, sim.maxDrawdownPct, sim.equityCurve);
        }, { folds, trainPct, metric: metricKey });

        if (this.lastWfaResult) {
            this.lastWfaResult.engine = isMultiPortfolio
                ? `Motor JS (Multi-Activo · ${multiCount} activos)`
                : 'Motor JS';
        }
        this.renderizarResultadosWFA();
    }

    renderizarResultadosWFA() {
        const res = this.lastWfaResult;
        const tbody = this.dom.qlabWfaTableBody;
        const sumEl = this.dom.qlabWfaSummary;
        if (!res || !tbody) return;

        if (sumEl) {
            const cls = res.verdict === 'APROBADA' ? 'robusta' : (res.verdict === 'MODERADA' ? 'estable' : (res.verdict === 'SOBREAJUSTADA' ? 'sobreajustada' : 'insuficiente'));
            sumEl.innerHTML = `
                IS Avg: <strong>${res.avgIsReturnPct >= 0 ? '+' : ''}${res.avgIsReturnPct.toFixed(2)}%</strong> ·
                OOS Avg: <strong style="color:${res.avgOosReturnPct >= 0 ? '#089981' : '#f23645'};">${res.avgOosReturnPct >= 0 ? '+' : ''}${res.avgOosReturnPct.toFixed(2)}%</strong> ·
                Eficiencia: <strong>${(res.efficiencyRatio * 100).toFixed(0)}%</strong>
                <span class="bt-oos-verdict ${cls}" style="margin-left:6px;">${res.verdict}</span>
            `;
        }

        if (!res.folds || res.folds.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" style="padding:16px; color:var(--text-muted);">${res.verdictLabel || 'Sin datos suficientes.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = res.folds.map(f => `
            <tr>
                <td style="font-weight:700; color:#fff;">#${f.fold}</td>
                <td>${f.isBars} / ${f.oosBars}</td>
                <td>${f.paramXName || '-'}=${f.bestX}${f.paramYName && f.paramYName !== f.paramXName ? `, ${f.paramYName}=${f.bestY}` : ''}</td>
                <td class="${f.isReturnPct >= 0 ? 'pnl-pos' : 'pnl-neg'}">${f.isReturnPct >= 0 ? '+' : ''}${f.isReturnPct.toFixed(2)}%</td>
                <td>${f.isProfitFactor.toFixed(2)}</td>
                <td>${f.oosTrades}</td>
                <td class="${f.oosReturnPct >= 0 ? 'pnl-pos' : 'pnl-neg'}" style="font-weight:700;">${f.oosReturnPct >= 0 ? '+' : ''}${f.oosReturnPct.toFixed(2)}%</td>
                <td>${f.oosProfitFactor.toFixed(2)}</td>
                <td class="pnl-neg">-${f.oosMaxDDPct.toFixed(2)}%</td>
            </tr>
        `).join('');
    }

    guardarSnapshotActual() {
        const ql = (typeof window !== 'undefined' && window.BacktestQuantLab) ? window.BacktestQuantLab : null;
        if (!ql || !this.lastBacktestResult) {
            alert('⚠️ Ejecuta primero un backtest antes de guardar un snapshot.');
            return null;
        }
        const idx = this.comparisonSnapshots.length + 1;
        const sName = (this.lastBacktestResult.strategy && this.lastBacktestResult.strategy.name) || 'Corrida';
        const snap = ql.createSnapshot(`#${idx} ${sName}`, this.lastBacktestResult, this.executionProps);
        if (this.comparisonSnapshots.length >= 4) {
            this.comparisonSnapshots.shift();
        }
        this.comparisonSnapshots.push(snap);
        if (this.dom.qlabSnapCount) {
            this.dom.qlabSnapCount.textContent = `(${this.comparisonSnapshots.length})`;
        }
        this.renderizarComparadorSnapshots();
        return snap;
    }

    renderizarComparadorSnapshots() {
        const ql = (typeof window !== 'undefined' && window.BacktestQuantLab) ? window.BacktestQuantLab : null;
        if (ql && this.dom.qlabCompareCanvas) {
            ql.renderComparisonChart(this.dom.qlabCompareCanvas, this.comparisonSnapshots);
        }
        const tbody = this.dom.qlabCompareTableBody;
        if (!tbody) return;
        if (this.comparisonSnapshots.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="padding:14px; color:var(--text-muted);">Sin snapshots guardados todavía.</td></tr>';
            return;
        }
        const esc = (v) => (typeof window !== 'undefined' && window.BacktestAnalytics)
            ? window.BacktestAnalytics.escapeHtml(v)
            : String(v || '').replace(/[<>"'&]/g, '');

        tbody.innerHTML = this.comparisonSnapshots.map(s => {
            const m = s.metrics || {};
            const ret = Number(m.returnPct) || 0;
            return `
                <tr>
                    <td style="font-weight:700; color:#fff; text-align:left; padding-left:8px;">${esc(s.label)}</td>
                    <td>${esc(s.symbol)}</td>
                    <td>${m.totalTrades || 0}</td>
                    <td class="${ret >= 0 ? 'pnl-pos' : 'pnl-neg'}" style="font-weight:700;">${ret >= 0 ? '+' : ''}${ret.toFixed(2)}%</td>
                    <td>${(Number(m.profitFactor) || 0).toFixed(2)}</td>
                    <td>${(Number(m.sharpe) || 0).toFixed(2)}</td>
                    <td class="pnl-neg">-${(Number(m.maxDrawdownPct) || 0).toFixed(2)}%</td>
                    <td>
                        <button type="button" class="btn-table-action" data-snap-act="restore" data-snap-id="${esc(s.id)}">Restaurar</button>
                        <button type="button" class="btn-table-action" data-snap-act="delete" data-snap-id="${esc(s.id)}" style="background:#f23645; margin-left:4px;">✕</button>
                    </td>
                </tr>
            `;
        }).join('');

        if (!tbody._hasSnapDelegate) {
            tbody._hasSnapDelegate = true;
            tbody.addEventListener('click', (e) => {
                const btn = e.target && e.target.closest ? e.target.closest('button[data-snap-act]') : null;
                if (!btn) return;
                const act = btn.getAttribute('data-snap-act');
                const id = btn.getAttribute('data-snap-id');
                if (act === 'restore') this.restaurarSnapshot(id);
                else if (act === 'delete') this.eliminarSnapshot(id);
            });
        }
    }

    restaurarSnapshot(snapId) {
        const snap = this.comparisonSnapshots.find(s => s.id === snapId);
        if (!snap) return;
        this.activeStrategyId = snap.strategyId;
        const strat = this.getEstrategiaActiva();
        if (strat) {
            strat.params = JSON.parse(JSON.stringify(snap.params || {}));
        }
        if (this.dom.selectStrategyTester) this.dom.selectStrategyTester.value = snap.strategyId;
        if (this.dom.selectStrategyTop) this.dom.selectStrategyTop.value = snap.strategyId;
        this.renderizarFormularioPropiedades();
        this.poblarControlesQuantLab();
        this.ejecutarBacktest();
    }

    eliminarSnapshot(snapId) {
        this.comparisonSnapshots = this.comparisonSnapshots.filter(s => s.id !== snapId);
        if (this.dom.qlabSnapCount) {
            this.dom.qlabSnapCount.textContent = `(${this.comparisonSnapshots.length})`;
        }
        this.renderizarComparadorSnapshots();
    }

    enviarEstrategiaAMT5() {
        const ql = (typeof window !== 'undefined' && window.BacktestQuantLab) ? window.BacktestQuantLab : null;
        const strat = this.getEstrategiaActiva();
        if (!ql || !strat) return null;

        const sym = (this.dom.selectSymbol ? this.dom.selectSymbol.value : null) || 'BTC-USD';
        const tf = (this.dom.selectTf ? this.dom.selectTf.value : null) || '1h';
        const bot = ql.buildMt5BotPayload(strat, this.lastBacktestResult, this.executionProps, sym, tf);

        if (window.MT5Emulator && window.MT5Emulator.botsCatalog) {
            window.MT5Emulator.botsCatalog[bot.id] = bot;
            if (typeof window.MT5Emulator.guardarBotsCustom === 'function') window.MT5Emulator.guardarBotsCustom();
            if (typeof window.MT5Emulator.poblarSelectores === 'function') window.MT5Emulator.poblarSelectores();
            if (typeof window.MT5Emulator.seleccionarBot === 'function') window.MT5Emulator.seleccionarBot(bot.id);
            if (typeof window.MT5Emulator.renderizarFlotaBots === 'function') window.MT5Emulator.renderizarFlotaBots();
            if (typeof window.MT5Emulator.actualizarBadgeFlota === 'function') window.MT5Emulator.actualizarBadgeFlota();
            if (typeof window.MT5Emulator.logJournal === 'function') {
                window.MT5Emulator.logJournal(`[BacktestPromo] Bot '${bot.name}' promovido desde Strategy Tester (${bot.symbol} · ${bot.timeframe}).`);
            }
        }

        if (typeof window.cambiarModoApp === 'function') {
            window.cambiarModoApp('mt5');
        }
        return bot;
    }
}

// Instanciar globalmente y asociar con el ciclo de vida del DOM
function inicializarStrategyTesterGlobal() {
    if (!window.StrategyTester) {
        window.StrategyTester = new StrategyTester();
        window.strategyTester = window.StrategyTester;
    }
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarStrategyTesterGlobal);
} else {
    inicializarStrategyTesterGlobal();
}
