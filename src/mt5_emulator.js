/**
 * QuantVisor - Virtual MT5 Execution Engine & Prop Firm Live Sandbox
 * Emula el entorno de ejecución, gestión de órdenes y ciclo de vida de bots MQL5 de MetaTrader 5
 * Compatible con Lightweight Charts v4, Yahoo Finance & Bitget Data Feeds
 */

// =========================================================================
// DEFINICIÓN INSTITUCIONAL: QUANT ENGINE PRO PORTFOLIOS (17/10/2026)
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

class MT5VirtualEmulator {
    constructor() {
        this.isRunning = false;
        this.selectedBotId = 'port_v22_2assets';
        this.symbol = 'EURUSD';
        this.timeframe = '15m';
        this.magicNumber = 920000;

        // Prop Firm Challenge Settings (FTMO / Funding Pips Standard)
        this.challengeConfig = {
            tier: 100000,              // $10,000, $25,000, $50,000, $100,000, $200,000
            dailyLossLimitPct: 5.0,    // 5% max daily drawdown
            maxTotalLossPct: 10.0,     // 10% max total trailing drawdown
            profitTargetPct: 8.0,      // 8% target (Fase 1)
            leverage: 100,             // 1:100 leverage
            riskMode: 'PCT',           // 'PCT' (Porcentaje %) o 'LOTS' (Lotes Fijos)
            riskValue: 1.50            // 1.50% de riesgo combinado según especificación institucional
        };

        // Account State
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
            status: 'ACTIVE'           // 'ACTIVE', 'WARNING', 'PASSED', 'VIOLATED'
        };

        // Historial de Equidad para la Curva de Rendimiento
        this.equityHistory = [{
            time: Math.floor(Date.now() / 1000),
            balance: 100000,
            equity: 100000
        }];

        // Order Book & History
        this.openPositions = [];       // Active positions
        this.closedPositions = [];     // Order history
        this.nextTicket = 104201;
        this.journalLogs = [];

        // Control institucional de frecuencia y sobre-operativa (Anti-churning & Cooldown)
        this.lastTradeBarTimes = {};   // Map `${magic}_${symbol}` -> barTime
        this.tradeCooldowns = {};       // Map `${magic}_${symbol}` -> timestamp (ms)

        // Dedicated Chart & Series
        this.chart = null;
        this.candleSeries = null;
        this.priceLines = [];          // Lightweight Charts price lines for open positions
        this.currentCandles = [];
        this.activeTab = 'mt5-tab-positions';

        // Modal Live Chart State (Doble Clic en estrategia o bot)
        this.modalLiveBotId = null;
        this.modalLiveSymbol = null;
        this.modalChart = null;
        this.modalCandleSeries = null;
        this.modalPriceLines = [];

        // 24/7 Daemon Sync, Dual Paper Mode & Multi-Asset Portfolio State
        this.modo247 = false;
        this.runnerMode = 'sandbox'; // 'sandbox' | 'mt5_demo'
        try {
            if (typeof localStorage !== 'undefined') {
                const savedMode = localStorage.getItem('quantvisor_mt5_runner_mode');
                if (savedMode === 'mt5_demo' || savedMode === 'sandbox') {
                    this.runnerMode = savedMode;
                }
            }
        } catch (e) {}
        this.realAccountBlocked = false;
        this.mt5DemoFleet = [];
        this.mt5DemoInfo = null;
        this.mt5DemoPollTimer = null;
        this._mt5DemoSyncInFlight = false;
        this._syntheticWarnedSyms = {};
        this.serverPollTimer = null;
        this.wakeLock = null;
        this.worker = null;
        this.multiAsset = true;
        this.basketSymbols = ['EURUSD', 'XAUUSD'];
        this.assetMatrix = {};
        this.multiAssetCandles = {};

        // Preloaded MT5 Expert Advisors (Bots de la Flota Concurrente - Solo Multi-Activos)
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
                riskMode: 'PCT',
                riskValue: 1.50,
                description: 'Portafolio cuantitativo institucional auditado (17/10): 4 patrones matemáticos (MultiChannel BUY en EURUSD y Regime Trend BUY/SELL en XAUUSD). Sharpe 4.54, Sortino 10.39, Retorno +10.36%, Max DD 1.32%.',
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
                riskMode: 'PCT',
                riskValue: 2.0,
                description: 'Portafolio Multi-Estrategia H1 auditado (XAUUSD Donchian Breakout + BTC-USD Squeeze Expansion). Retorno +73.06%, Sharpe 5.66, Sortino 12.54, Diversificación 1.47x.',
                params: {
                    atrPeriod: 14,
                    timeExitBars: 24,
                    maxConcurrent: 2
                }
            },
            port_v21_btc_quad: {
                id: 'port_v21_btc_quad',
                name: 'QuantEngine Pro V21 — Quad Portfolio (XAUUSD + USTEC + BTCUSD + EURUSD)',
                enabled: false,
                multiAsset: true,
                symbols: ['XAUUSD', 'NASDAQ', 'BTC-USD', 'EURUSD'],
                timeframe: '1h',
                strategyType: 'donchian_breakout',
                magic: 940000,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.05,
                description: 'Portafolio multi-activo de 4 activos no correlacionados para diversificación de riesgo macro.',
                params: {
                    donchianPeriod: 24,
                    atrPeriod: 14,
                    slAtrMult: 1.5,
                    tpAtrMult: 2.5
                }
            },
            multiasset_champion: {
                id: 'multiasset_champion',
                name: 'Mega Alpha Multi-Activo Champion (Crypto + Oro + Forex 24/7)',
                enabled: true,
                multiAsset: true,
                symbols: ['BTC-USD', 'ETH-USD', 'SOL-USD', 'XAUUSD', 'EURUSD'],
                timeframe: '1h',
                strategyType: 'donchian_breakout',
                magic: 8801,
                allocatedCapital: 25000,
                riskMode: 'LOTS',
                riskValue: 0.10,
                description: 'Estrategia cuantitativa institucional que monitorea y opera simultáneamente sobre 5 activos clave 24/7.',
                params: {
                    donchianPeriod: 24,
                    atrPeriod: 14,
                    slAtrMult: 1.5,
                    tpAtrMult: 3.0,
                    useTrailing: true,
                    trailingAtrMult: 1.2
                }
            }
        };

        // Symbol Specs
        this.symbolSpecs = {
            'XAUUSD':   { contractSize: 100, pointVal: 100, spread: 1.2, commPerLot: 5.0, digits: 2 },
            'BTC-USD':  { contractSize: 1,   pointVal: 1,   spread: 4.5, commPerLot: 3.0, digits: 2 },
            'ETH-USD':  { contractSize: 1,   pointVal: 1,   spread: 0.5, commPerLot: 2.0, digits: 2 },
            'SOL-USD':  { contractSize: 1,   pointVal: 1,   spread: 0.1, commPerLot: 1.5, digits: 2 },
            'EURUSD':   { contractSize: 100000, pointVal: 100000, spread: 0.00008, commPerLot: 5.0, digits: 5 },
            'NASDAQ':   { contractSize: 20,  pointVal: 20,  spread: 1.5, commPerLot: 4.0, digits: 2 },
            'SP500':    { contractSize: 50,  pointVal: 50,  spread: 0.4, commPerLot: 4.0, digits: 2 },
            'NVDA':     { contractSize: 100, pointVal: 100, spread: 0.15, commPerLot: 3.0, digits: 2 },
            'AAPL':     { contractSize: 100, pointVal: 100, spread: 0.10, commPerLot: 3.0, digits: 2 },
            'DOGE-USD': { contractSize: 1000, pointVal: 1000, spread: 0.0002, commPerLot: 1.0, digits: 5 }
        };

        this.initDOM();
    }

    puedeOperar(magic, symbol, curBarTime) {
        if (!this.tradeCooldowns) this.tradeCooldowns = {};
        if (!this.lastTradeBarTimes) this.lastTradeBarTimes = {};

        const tradeKey = `${magic}_${symbol}`;
        const now = Date.now();

        // 1. Cooldown de seguridad tras cierre de posición previa (evita re-entrada en el mismo segundo)
        if (this.tradeCooldowns[tradeKey] && now < this.tradeCooldowns[tradeKey]) {
            return false;
        }

        // 2. Filtro estricto institucional de 1 operación por vela (Bar-Close / Bar-Time Filter)
        if (curBarTime && this.lastTradeBarTimes[tradeKey] === curBarTime) {
            return false;
        }

        return true;
    }

    registrarOperacion(magic, symbol, curBarTime) {
        if (!this.lastTradeBarTimes) this.lastTradeBarTimes = {};
        const tradeKey = `${magic}_${symbol}`;
        if (curBarTime) {
            this.lastTradeBarTimes[tradeKey] = curBarTime;
        }
    }

    initDOM() {
        this.dom = {
            workspace: document.getElementById('mt5-runner-workspace'),
            botSelect: document.getElementById('mt5-bot-select'),
            symbolSelect: document.getElementById('mt5-symbol-select'),
            tfSelect: document.getElementById('mt5-tf-select'),
            tierSelect: document.getElementById('mt5-tier-select'),
            riskModeSelect: document.getElementById('mt5-risk-mode'),
            riskInput: document.getElementById('mt5-risk-input'),
            btnToggleRun: document.getElementById('btn-mt5-toggle-run'),
            btnPanicCloseAll: document.getElementById('btn-mt5-panic-close'),
            btnResetChallenge: document.getElementById('btn-mt5-reset-challenge'),
            btnManualBuy: document.getElementById('btn-mt5-manual-buy'),
            btnManualSell: document.getElementById('btn-mt5-manual-sell'),
            btnImportBot: document.getElementById('btn-mt5-import-bot'),
            botFileInput: document.getElementById('mt5-bot-file-input'),
            modalImportBot: document.getElementById('mt5-bot-import-modal'),
            btnCloseImportBot: document.getElementById('btn-close-mt5-import-modal'),
            btnCancelImportBot: document.getElementById('btn-cancel-mt5-import'),
            btnApplyImportBot: document.getElementById('btn-apply-mt5-import'),
            editorImportBot: document.getElementById('mt5-modal-bot-editor'),
            modalBotFileInput: document.getElementById('mt5-modal-bot-file'),
            dropzone: document.getElementById('mt5-dropzone'),
            importStatus: document.getElementById('mt5-import-status'),
            importName: document.getElementById('mt5-import-name'),
            importMagic: document.getElementById('mt5-import-magic'),
            importStrat: document.getElementById('mt5-import-strat'),
            importSymbols: document.getElementById('mt5-import-symbols'),
            importRiskMode: document.getElementById('mt5-import-risk-mode'),
            importRiskVal: document.getElementById('mt5-import-risk-val'),
            importParamsGrid: document.getElementById('mt5-import-params-grid'),
            equityCanvas: document.getElementById('mt5-equity-chart'),
            equitySummary: document.getElementById('mt5-equity-stats-summary'),

            // KPIs
            statTrades: document.getElementById('mt5-stat-trades'),
            statWinrate: document.getElementById('mt5-stat-winrate'),
            statPF: document.getElementById('mt5-stat-pf'),
            statNetPnL: document.getElementById('mt5-stat-netpnl'),
            statMaxDD: document.getElementById('mt5-stat-maxdd'),
            statAvgWin: document.getElementById('mt5-stat-avgwin'),
            statAvgLoss: document.getElementById('mt5-stat-avgloss'),
            statRR: document.getElementById('mt5-stat-rr'),

            chartContainer: document.getElementById('mt5-chart-container'),
            legend: document.getElementById('mt5-chart-legend'),
            
            // Header Badges
            valBalance: document.getElementById('mt5-val-balance'),
            valEquity: document.getElementById('mt5-val-equity'),
            valFreeMargin: document.getElementById('mt5-val-free-margin'),
            valFloatingPnL: document.getElementById('mt5-val-floating-pnl'),
            badgeStatus: document.getElementById('mt5-badge-status'),

            // Prop Firm Compliance Gauges
            gaugeDailyBar: document.getElementById('mt5-gauge-daily-bar'),
            gaugeDailyLbl: document.getElementById('mt5-gauge-daily-lbl'),
            gaugeTotalBar: document.getElementById('mt5-gauge-total-bar'),
            gaugeTotalLbl: document.getElementById('mt5-gauge-total-lbl'),
            gaugeTargetBar: document.getElementById('mt5-gauge-target-bar'),
            gaugeTargetLbl: document.getElementById('mt5-gauge-target-lbl'),

            // Tabs & Tables
            tabBtns: document.querySelectorAll('.mt5-tab-btn'),
            tabPanes: document.querySelectorAll('.mt5-tab-pane'),
            tablePositions: document.getElementById('mt5-positions-body'),
            tableHistory: document.getElementById('mt5-history-body'),
            journalContainer: document.getElementById('mt5-journal-logs'),
            paramsContainer: document.getElementById('mt5-bot-params-grid'),

            // Splitter
            splitter: document.getElementById('mt5-splitter'),
            panel: document.getElementById('mt5-terminal-panel'),

            // 24/7 y Multi-Activo
            btnToggle247: document.getElementById('btn-mt5-toggle-247'),
            btnWakeLock: document.getElementById('btn-mt5-wakelock'),
            badgeMultiAsset: document.getElementById('mt5-multiasset-badge'),
            tableMatrixBody: document.getElementById('mt5-matrix-body'),
            matrixCount: document.getElementById('mt5-matrix-count'),
            btnRefreshMatrix: document.getElementById('btn-mt5-refresh-matrix'),
            btnLoadMultiAssetTemplate: document.getElementById('btn-mt5-load-multiasset-template'),

            // Flota Multi-Bot Concurrente
            badgeFleet: document.getElementById('mt5-fleet-badge'),
            tableFleetBody: document.getElementById('mt5-fleet-body'),
            fleetCount: document.getElementById('mt5-fleet-count'),
            fleetTotalPnL: document.getElementById('mt5-fleet-total-pnl'),
            btnFleetStartAll: document.getElementById('btn-mt5-fleet-start-all'),
            btnFleetPauseAll: document.getElementById('btn-mt5-fleet-pause-all'),
            btnFleetAddBot: document.getElementById('btn-mt5-fleet-add-bot'),
            btnToolbarAddBot: document.getElementById('btn-mt5-toolbar-add-bot'),

            // Modal Gráfico en Vivo (Doble Clic)
            modalBotLiveChart: document.getElementById('mt5-bot-live-chart-modal'),
            modalBotLiveChartTitle: document.getElementById('mt5-modal-bot-title'),
            modalBotLiveChartStatus: document.getElementById('mt5-modal-bot-status'),
            modalBotLiveChartMagic: document.getElementById('mt5-modal-bot-magic'),
            modalBotLiveChartCapital: document.getElementById('mt5-modal-bot-capital'),
            modalBotLiveChartPnL: document.getElementById('mt5-modal-bot-pnl'),
            modalSymbolSelect: document.getElementById('mt5-modal-symbol-select'),
            modalChartContainer: document.getElementById('mt5-modal-chart-container'),
            modalChartLegend: document.getElementById('mt5-modal-chart-legend'),
            modalTradesBody: document.getElementById('mt5-modal-bot-trades-body'),
            modalOrdersCount: document.getElementById('mt5-modal-bot-orders-count'),
            modalHistoryCount: document.getElementById('mt5-modal-bot-history-count'),
            btnCloseModalBotChart: document.getElementById('btn-close-mt5-bot-chart-modal'),
            btnModalChartFit: document.getElementById('btn-mt5-modal-fit'),

            // Modo Paper Dual + Visor Smartphone
            runnerModeSelect: document.getElementById('mt5-runner-mode-select'),
            paperGuardBadge: document.getElementById('mt5-paper-guard-badge'),
            btnMobileViewer: document.getElementById('btn-mt5-mobile-viewer'),
            modalMobileViewer: document.getElementById('modal-mt5-mobile-viewer'),
            btnCloseMobileModal: document.getElementById('btn-close-mt5-mobile-modal'),
            btnCloseMobileFooter: document.getElementById('btn-close-mt5-mobile-footer'),
            inputMobileServerUrl: document.getElementById('input-mt5-mobile-server-url'),
            btnSaveMobileUrl: document.getElementById('btn-save-mt5-mobile-url'),
            btnRefreshMobileInfo: document.getElementById('btn-refresh-mobile-info'),
            mobileAccessStatus: document.getElementById('mt5-mobile-access-status'),
            mobileUrlsList: document.getElementById('mt5-mobile-urls-list'),
            btnCopyMobileUrl: document.getElementById('btn-copy-mobile-url'),
            mobileQrBox: document.getElementById('mt5-mobile-qr-box'),
            mobileQrCanvas: document.getElementById('mt5-mobile-qr-canvas')
        };

        if (this.dom.runnerModeSelect) {
            this.dom.runnerModeSelect.value = this.runnerMode;
        }
        this.cargarBotsCustom();
        this.cargarEstadoPersistente();
        this.initEventos();
        this.initWebWorker();
        this.poblarSelectores();
        this.actualizarBadgeModoPaper();
        this.actualizarUI();
        this.renderizarFormularioParametros();
        this.cargarVelasYActualizar();
        this.precargarVelasMultiActivo(this.basketSymbols || ['EURUSD', 'XAUUSD', 'BTC-USD', 'ETH-USD', 'SOL-USD'], this.timeframe || '15m');
        if (this.runnerMode === 'mt5_demo') {
            this.iniciarPollingMt5Demo();
        }
        this.logJournal(`[OnInit] Emulador Virtual MT5 v2.0 inicializado. Listo para Forward-Testing & Prop Firm Sandbox.`);
    }

    cargarBotsCustom() {
        try {
            if (typeof localStorage !== 'undefined') {
                const raw = localStorage.getItem('quantvisor_custom_mt5_bots');
                if (raw) {
                    const custom = JSON.parse(raw);
                    if (custom && typeof custom === 'object') {
                        Object.values(custom).forEach(bot => {
                            // Excluir IDs de estrategias mono-activo internas del Backtester
                            const monoIds = ['gold_rush', 'btc_vcp', 'sqz_momentum', 'eurusd_vcp', 'cruce_ema'];
                            if (bot && bot.id && !monoIds.includes(bot.id)) {
                                if (!bot.allocatedCapital) bot.allocatedCapital = 25000;
                                this.botsCatalog[bot.id] = bot;
                            }
                        });
                    }
                }
            }
        } catch (e) {
            console.warn('Error cargando bots custom de localStorage:', e);
        }
    }

    guardarBotsCustom() {
        try {
            if (typeof localStorage !== 'undefined') {
                const customBots = {};
                const defaultIds = [
                    'port_v22_2assets',
                    'port_v22_2s',
                    'port_v21_btc_quad',
                    'multiasset_champion'
                ];
                Object.keys(this.botsCatalog).forEach(k => {
                    const bot = this.botsCatalog[k];
                    const isMulti = bot.multiAsset || (Array.isArray(bot.symbols) && bot.symbols.length > 1);
                    if (!defaultIds.includes(k) && isMulti) {
                        customBots[k] = this.botsCatalog[k];
                    }
                });
                localStorage.setItem('quantvisor_custom_mt5_bots', JSON.stringify(customBots));
            }
        } catch (e) {
            console.warn('Error guardando bots custom:', e);
        }
    }

    // =========================================================================
    // PARSER & TRANSPILADOR NATIVO DE BOTS METATRADER 5 (.MQ5 / .EX5 / .JSON)
    // =========================================================================
    extractStringsFromBuffer(buffer) {
        if (!buffer) return [];
        const bytes = new Uint8Array(buffer);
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
            'BTCUSD': 'BTC-USD', 'BTCUSDT': 'BTC-USD', 'BTC-USD': 'BTC-USD', 'BITCOIN': 'BTC-USD',
            'ETHUSD': 'ETH-USD', 'ETHUSDT': 'ETH-USD', 'ETH-USD': 'ETH-USD', 'ETHEREUM': 'ETH-USD',
            'SOLUSD': 'SOL-USD', 'SOLUSDT': 'SOL-USD', 'SOL-USD': 'SOL-USD', 'SOLANA': 'SOL-USD',
            'XRPUSD': 'XRP-USD', 'BNBUSD': 'BNB-USD', 'ADAUSD': 'ADA-USD',
            'EURUSD': 'EURUSD', 'GBPUSD': 'GBPUSD', 'USDJPY': 'USDJPY', 'AUDUSD': 'AUDUSD',
            'USDCAD': 'USDCAD', 'USDCHF': 'USDCHF', 'NZDUSD': 'NZDUSD',
            'EURGBP': 'EURGBP', 'EURJPY': 'EURJPY', 'GBPJPY': 'GBPJPY', 'AUDJPY': 'AUDJPY',
            'NASDAQ': 'NASDAQ', 'US100': 'NASDAQ', 'USTEC': 'NASDAQ', 'NQ': 'NASDAQ', 'NDX': 'NASDAQ',
            'SP500': 'SP500', 'US500': 'SP500', 'ES': 'SP500', 'SPX': 'SP500',
            'US30': 'US30', 'DOW': 'US30', 'DJI': 'US30', 'YM': 'US30',
            'DAX': 'DAX', 'GER40': 'DAX',
            'NVDA': 'NVDA', 'AAPL': 'AAPL', 'TSLA': 'TSLA', 'MSFT': 'MSFT', 'AMZN': 'AMZN', 'GOOGL': 'GOOGL'
        };

        const normalizar = (raw) => {
            if (!raw) return null;
            const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '');
            if (mapaAlias[clean]) return mapaAlias[clean];
            const noGuion = clean.replace('-', '');
            if (mapaAlias[noGuion]) return mapaAlias[noGuion];
            if (/^[A-Z]{6}$/.test(clean)) return clean;
            return null;
        };

        // 1. Extraer de inputs de MQL5 o variables explícitas
        if (typeof fuente === 'string') {
            const regexInputString = /(?:input|sinput)\s+string\s+[a-zA-Z0-9_]*(?:symbol|symbols|pair|pairs|basket|instruments|asset|assets)[a-zA-Z0-9_]*\s*=\s*["']([^"']+)["']/gi;
            let m;
            while ((m = regexInputString.exec(fuente)) !== null) {
                const lista = m[1].split(/[,;\s|]+/);
                lista.forEach(item => {
                    const norm = normalizar(item);
                    if (norm) encontrados.add(norm);
                });
            }

            const regexFuncSymbol = /(?:SymbolInfoDouble|SymbolInfoInteger|SymbolInfoString|iClose|iOpen|iHigh|iLow|iVolume|iTime|iMA|iRSI|iATR|iBands|OrderSend)\s*\(\s*["']([A-Z0-9_\-]+)["']/gi;
            let mf;
            while ((mf = regexFuncSymbol.exec(fuente)) !== null) {
                const norm = normalizar(mf[1]);
                if (norm) encontrados.add(norm);
            }
        }

        // 2. Extraer de array de cadenas (EX5)
        if (Array.isArray(fuente)) {
            fuente.forEach(str => {
                const norm = normalizar(str);
                if (norm) encontrados.add(norm);
                if (str.includes(',') || str.includes(';')) {
                    str.split(/[,;\s]+/).forEach(p => {
                        const n = normalizar(p);
                        if (n) encontrados.add(n);
                    });
                }
            });
        }

        // 3. Extraer de nombre de archivo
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

        // 4. Si el texto completo menciona símbolos conocidos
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
        const primarySymbol = detectedSymbols[0] || this.symbol || 'BTC-USD';
        const symbolsList = detectedSymbols.length > 0 ? detectedSymbols : [primarySymbol];

        const bot = {
            id: 'bot_ex5_' + Date.now(),
            name: cleanName,
            symbol: primarySymbol,
            symbols: symbolsList,
            multiAsset: isMulti,
            timeframe: this.timeframe || '1h',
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
                useTrailing: true,
                trailingAtrMult: 1.2
            }
        };

        // Escanear cadenas en busca de Magic Number, inputs y patrones
        strings.forEach(s => {
            const lower = s.toLowerCase();
            if (lower.includes('magic') && /\d+/.test(s)) {
                const num = parseInt(s.match(/\d+/)[0], 10);
                if (num > 100) bot.magic = num;
            }
            if (s.startsWith('Inp') || s.startsWith('inp')) {
                const paramName = s.replace(/^inp/i, '');
                const cleanKey = paramName.charAt(0).toLowerCase() + paramName.slice(1);
                if (!bot.params[cleanKey]) {
                    if (cleanKey.toLowerCase().includes('period') || cleanKey.toLowerCase().includes('len')) {
                        bot.params[cleanKey] = 20;
                    } else if (cleanKey.toLowerCase().includes('mult') || cleanKey.toLowerCase().includes('ratio')) {
                        bot.params[cleanKey] = 1.5;
                    } else if (cleanKey.toLowerCase().includes('lot')) {
                        bot.params[cleanKey] = 0.10;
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
                bot.strategyType = 'ema_cross';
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
        const primarySymbol = detectedSymbols[0] || this.symbol || 'BTC-USD';
        const symbolsList = detectedSymbols.length > 0 ? detectedSymbols : [primarySymbol];

        const bot = {
            id: 'bot_mql5_' + Date.now(),
            name: cleanName,
            symbol: primarySymbol,
            symbols: symbolsList,
            multiAsset: isMulti,
            timeframe: this.timeframe || '1h',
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
            if (paramKey.startsWith('Inp') && paramKey.length > 3) {
                paramKey = paramKey.charAt(3).toLowerCase() + paramKey.slice(4);
            } else if (paramKey.startsWith('inp') && paramKey.length > 3) {
                paramKey = paramKey.charAt(3).toLowerCase() + paramKey.slice(4);
            }

            bot.params[paramKey] = val;

            const lowerVar = varName.toLowerCase();
            if ((lowerVar.includes('lot') || lowerVar.includes('vol')) && typeof val === 'number') {
                bot.riskMode = 'LOTS';
                bot.riskValue = val;
            } else if (lowerVar.includes('risk') && typeof val === 'number' && val <= 10) {
                bot.riskMode = 'PCT';
                bot.riskValue = val;
            }

            if (typeof val === 'string' && (lowerVar.includes('symbol') || lowerVar.includes('basket'))) {
                const symList = val.split(/[,;\s]+/).map(s => s.trim().toUpperCase()).filter(s => s.length > 2);
                if (symList.length > 1) {
                    bot.symbols = symList;
                    bot.multiAsset = true;
                } else if (symList.length === 1) {
                    bot.symbol = symList[0];
                    bot.symbols = [symList[0]];
                }
            }
        }

        // Detección de estrategia
        const codeLower = code.toLowerCase();
        if (codeLower.includes('donchian') || codeLower.includes('ihighest') || codeLower.includes('ilowest')) {
            bot.strategyType = 'donchian_breakout';
        } else if (codeLower.includes('vcp') || (codeLower.includes('ibands') && codeLower.includes('ema'))) {
            bot.strategyType = 'vcp_squeeze';
        } else if (codeLower.includes('squeeze') || codeLower.includes('keltner')) {
            bot.strategyType = 'sqz_momentum';
        } else if (codeLower.includes('ima') || codeLower.includes('ema') || codeLower.includes('cruce')) {
            bot.strategyType = 'ema_cross';
        } else if (codeLower.includes('irsi') || codeLower.includes('rsi')) {
            bot.strategyType = 'rsi_reversion';
        }

        if (!bot.params.slAtrMult && !bot.params.stopLossPct) bot.params.slAtrMult = 1.5;
        if (!bot.params.tpAtrMult && !bot.params.takeProfitPct) bot.params.tpAtrMult = 3.0;
        if (bot.params.useTrailing === undefined) bot.params.useTrailing = true;
        if (!bot.params.trailingAtrMult) bot.params.trailingAtrMult = 1.2;

        return bot;
    }

    procesarArchivoBot(file) {
        if (!file) return;
        const fname = file.name || '';
        const ext = fname.split('.').pop().toLowerCase();

        if (ext === 'ex5') {
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const bot = this.parseEX5(evt.target.result, fname);
                    this.cargarBotEnFormularioImport(bot, 'EX5');
                } catch (err) {
                    alert('Error analizando archivo .ex5: ' + err.message);
                }
            };
            reader.readAsArrayBuffer(file);
        } else {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const text = evt.target.result || '';
                try {
                    if (ext === 'json' || text.trim().startsWith('{')) {
                        const bot = JSON.parse(text);
                        this.cargarBotEnFormularioImport(bot, 'JSON');
                    } else {
                        const bot = this.parseMQL5(text, fname);
                        this.cargarBotEnFormularioImport(bot, 'MQL5');
                    }
                } catch (err) {
                    alert('Error analizando archivo ' + fname + ': ' + err.message);
                }
            };
            reader.readAsText(file);
        }
    }

    cargarBotEnFormularioImport(bot, tipoOrigen = 'MQL5') {
        this.currentImportBot = bot;
        if (this.dom.importName) this.dom.importName.value = bot.name || 'Mi Bot MT5';
        if (this.dom.importMagic) this.dom.importMagic.value = bot.magic || 8801;
        if (this.dom.importStrat) this.dom.importStrat.value = bot.strategyType || 'donchian_breakout';
        
        const syms = (Array.isArray(bot.symbols) && bot.symbols.length > 0) ? bot.symbols.join(', ') : (bot.symbol || this.symbol || 'BTC-USD');
        if (this.dom.importSymbols) this.dom.importSymbols.value = syms;
        
        if (this.dom.importRiskMode) this.dom.importRiskMode.value = bot.riskMode || 'LOTS';
        if (this.dom.importRiskVal) this.dom.importRiskVal.value = bot.riskValue !== undefined ? bot.riskValue : (bot.riskMode === 'LOTS' ? 0.10 : 1.0);

        this.renderizarImportParamsGrid(bot.params || {});
        if (this.dom.editorImportBot) this.dom.editorImportBot.value = JSON.stringify(bot, null, 2);

        if (this.dom.importStatus) {
            this.dom.importStatus.style.display = 'block';
            if (tipoOrigen === 'MQL5') {
                this.dom.importStatus.style.background = 'rgba(8, 153, 129, 0.15)';
                this.dom.importStatus.style.border = '1px solid #089981';
                this.dom.importStatus.style.color = '#089981';
                this.dom.importStatus.innerHTML = `🟢 <strong>Archivo fuente .mq5 analizado con éxito:</strong> Estrategia <em>${bot.strategyType}</em> detectada con ${Object.keys(bot.params).length} parámetros configurables. Magic Number #${bot.magic}.`;
            } else if (tipoOrigen === 'EX5') {
                this.dom.importStatus.style.background = 'rgba(56, 136, 255, 0.15)';
                this.dom.importStatus.style.border = '1px solid #3888ff';
                this.dom.importStatus.style.color = '#5b8cff';
                this.dom.importStatus.innerHTML = `🔵 <strong>Archivo binario .ex5 analizado:</strong> Metadatos y ${Object.keys(bot.params).length} parámetros extraídos del bytecode. (💡 Para acceder a la lógica fuente completa se recomienda el archivo .mq5 si está disponible).`;
            } else {
                this.dom.importStatus.style.background = 'rgba(255, 152, 0, 0.15)';
                this.dom.importStatus.style.border = '1px solid #ff9800';
                this.dom.importStatus.style.color = '#ff9800';
                this.dom.importStatus.innerHTML = `🟠 <strong>Definición cargada:</strong> Bot listo para instalar en la flota.`;
            }
        }

        if (this.dom.modalImportBot) this.dom.modalImportBot.style.display = 'flex';
    }

    renderizarImportParamsGrid(params) {
        if (!this.dom.importParamsGrid) return;
        const entries = Object.entries(params || {});
        if (entries.length === 0) {
            this.dom.importParamsGrid.innerHTML = `<span style="color:#787b86; font-size:11px; padding:4px;">No se detectaron inputs adicionales. Se aplicarán parámetros cuantitativos predeterminados.</span>`;
            return;
        }
        const esc = (v) => String(v === undefined || v === null ? '' : v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

        this.dom.importParamsGrid.innerHTML = entries.map(([key, val]) => {
            const isBool = typeof val === 'boolean';
            const isString = typeof val === 'string';
            const isFloat = typeof val === 'number' && !Number.isInteger(val);
            const step = isFloat ? '0.1' : '1';
            let inputHtml = '';
            if (isBool) {
                inputHtml = `<input type="checkbox" id="mt5-imp-p-${key}" ${val ? 'checked' : ''} style="cursor:pointer;">`;
            } else if (isString) {
                inputHtml = `<input type="text" id="mt5-imp-p-${key}" value="${esc(val)}" style="width:100%; background:#131722; border:1px solid #2a2e39; color:#fff; font-size:10px; padding:2px 4px; border-radius:2px;">`;
            } else {
                inputHtml = `<input type="number" id="mt5-imp-p-${key}" value="${val}" step="${step}" style="width:100%; background:#131722; border:1px solid #2a2e39; color:#fff; font-size:10px; padding:2px 4px; border-radius:2px;">`;
            }
            return `
                <div style="background:#181b24; padding:4px 6px; border-radius:3px; border:1px solid #2a2e39;">
                    <div style="font-size:10px; color:#5b8cff; font-family:monospace; margin-bottom:2px;" title="${esc(key)}">${esc(key)}:</div>
                    ${inputHtml}
                </div>
            `;
        }).join('');
    }

    importarBotDesdeEditor() {
        try {
            // Si el editor contiene JSON manual válido, parsearlo primero
            let parsedJson = null;
            if (this.dom.editorImportBot && this.dom.editorImportBot.value && typeof this.dom.editorImportBot.value === 'string' && this.dom.editorImportBot.value.trim().startsWith('{')) {
                try {
                    parsedJson = JSON.parse(this.dom.editorImportBot.value.trim());
                } catch (e) {}
            }

            // Determinar ID del bot
            const botId = (parsedJson && parsedJson.id) || (this.currentImportBot && this.currentImportBot.id) || `bot_mql5_${Date.now()}`;

            // Determinar nombre del bot
            let formName = (this.dom.importName && this.dom.importName.value) ? this.dom.importName.value.trim() : '';
            if (formName === '1.0' || formName === 'Mi Bot MT5') formName = '';
            const name = formName || (parsedJson && parsedJson.name) || (this.currentImportBot && this.currentImportBot.name) || 'Mi Bot MT5';

            // Determinar magic number
            let formMagic = (this.dom.importMagic && this.dom.importMagic.value) ? parseInt(this.dom.importMagic.value, 10) : 0;
            if (formMagic === 1) formMagic = 0;
            const magic = formMagic || (parsedJson && parsedJson.magic) || (this.currentImportBot && this.currentImportBot.magic) || Math.floor(1000 + Math.random() * 8999);

            // Determinar estrategia
            let formStrat = (this.dom.importStrat && this.dom.importStrat.value) ? this.dom.importStrat.value.trim() : '';
            if (formStrat === '1.0') formStrat = '';
            const strategyType = formStrat || (parsedJson && parsedJson.strategyType) || (this.currentImportBot && this.currentImportBot.strategyType) || 'donchian_breakout';

            // Determinar símbolos
            let symbolsList = [];
            if (parsedJson) {
                if (Array.isArray(parsedJson.symbols) && parsedJson.symbols.length > 0) symbolsList = parsedJson.symbols;
                else if (parsedJson.symbol) symbolsList = [parsedJson.symbol];
            }
            if (symbolsList.length === 0 && this.dom.importSymbols && this.dom.importSymbols.value) {
                const symVal = this.dom.importSymbols.value.trim();
                if (symVal && symVal !== '1.0') {
                    const parsed = symVal.split(/[,;\s]+/).map(s => s.trim().toUpperCase()).filter(s => s.length >= 2);
                    if (parsed.length > 0) symbolsList = parsed;
                }
            }
            if (symbolsList.length === 0 && this.currentImportBot) {
                if (Array.isArray(this.currentImportBot.symbols) && this.currentImportBot.symbols.length > 0) symbolsList = this.currentImportBot.symbols;
                else if (this.currentImportBot.symbol) symbolsList = [this.currentImportBot.symbol];
            }
            if (symbolsList.length === 0) symbolsList = [this.symbol || 'BTC-USD'];

            // Determinar modo y valor de riesgo
            let formRiskMode = (this.dom.importRiskMode && this.dom.importRiskMode.value) ? this.dom.importRiskMode.value : '';
            if (formRiskMode === '1.0') formRiskMode = '';
            const riskMode = formRiskMode || (parsedJson && parsedJson.riskMode) || (this.currentImportBot && this.currentImportBot.riskMode) || 'LOTS';

            let formRiskVal = (this.dom.importRiskVal && this.dom.importRiskVal.value !== undefined && this.dom.importRiskVal.value !== '')
                ? parseFloat(this.dom.importRiskVal.value)
                : NaN;
            const riskVal = (Number.isFinite(formRiskVal) && formRiskVal > 0)
                ? formRiskVal
                : (parsedJson && parsedJson.riskValue !== undefined
                    ? parsedJson.riskValue
                    : (this.currentImportBot && this.currentImportBot.riskValue !== undefined
                        ? this.currentImportBot.riskValue
                        : (riskMode === 'LOTS' ? 0.10 : 1.0)));

            // Recopilar parámetros: base del bot cargado + grid visual + json manual
            const params = (this.currentImportBot && this.currentImportBot.params) ? { ...this.currentImportBot.params } : {};
            if (this.dom.importParamsGrid) {
                Object.keys(params).forEach(key => {
                    const inp = document.getElementById(`mt5-imp-p-${key}`);
                    if (inp) {
                        if (inp.type === 'checkbox') {
                            params[key] = inp.checked;
                        } else if (inp.type === 'text') {
                            params[key] = String(inp.value || '').trim();
                        } else {
                            const parsedN = parseFloat(inp.value);
                            params[key] = Number.isFinite(parsedN) ? parsedN : 0;
                        }
                    }
                });
            }
            if (parsedJson && parsedJson.params) {
                Object.assign(params, parsedJson.params);
            }

            const timeframe = (parsedJson && parsedJson.timeframe) || (this.currentImportBot && this.currentImportBot.timeframe) || this.timeframe || '1h';
            if (symbolsList.length === 0) symbolsList = [this.symbol || 'BTC-USD'];
            const isMulti = symbolsList.length > 1;

            const bot = {
                id: botId,
                name: name,
                symbol: symbolsList[0] || 'BTC-USD',
                symbols: symbolsList,
                multiAsset: isMulti,
                timeframe: timeframe,
                magic: magic,
                strategyType: strategyType,
                riskMode: riskMode,
                riskValue: riskVal,
                allocatedCapital: (parsedJson && parsedJson.allocatedCapital) || 25000,
                description: (parsedJson && parsedJson.description) || (this.currentImportBot && this.currentImportBot.description) || `Bot MT5 ${name} (${strategyType})`,
                enabled: true,
                params: params
            };

            this.botsCatalog[bot.id] = bot;
            this.guardarBotsCustom();
            this.poblarSelectores();
            this.seleccionarBot(bot.id);
            this.renderizarFlotaBots();
            this.actualizarBadgeFlota();

            if (this.dom.modalImportBot) {
                this.dom.modalImportBot.style.display = 'none';
            }

            // Sincronizar con el daemon 24/7 en segundo plano
            if (typeof fetch !== 'undefined') {
                fetch(this.apiUrl('/api/mt5/daemon_configure'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ bot: bot })
                }).catch(() => {});
            }

            this.logJournal(`[BotImported] Bot '${bot.name}' (Magic #${bot.magic}) importado e instalado exitosamente en la flota.`);
            alert(`¡Bot "${bot.name}" (Magic #${bot.magic}) importado e instalado exitosamente en la flota! Listo para Forward-Testing y ejecución 24/7.`);
        } catch (err) {
            alert('Error al importar bot: ' + err.message);
        }
    }

    cargarEstadoPersistente() {
        try {
            if (typeof localStorage === 'undefined') return;
            const raw = localStorage.getItem('quantvisor_mt5_state');
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (saved && saved.account) {
                this.account = Object.assign(this.account, saved.account);
                if (Array.isArray(saved.openPositions)) this.openPositions = saved.openPositions;
                if (Array.isArray(saved.closedPositions)) this.closedPositions = saved.closedPositions;
                if (Array.isArray(saved.equityHistory) && saved.equityHistory.length > 0) {
                    this.equityHistory = saved.equityHistory;
                }
                if (saved.challengeConfig) {
                    this.challengeConfig = Object.assign(this.challengeConfig, saved.challengeConfig);
                    if (this.dom.riskModeSelect) this.dom.riskModeSelect.value = this.challengeConfig.riskMode || 'PCT';
                    if (this.dom.riskInput) this.dom.riskInput.value = this.challengeConfig.riskValue || 1.0;
                }
                if (saved.symbol) this.symbol = saved.symbol;
                if (saved.timeframe) {
                    this.timeframe = saved.timeframe;
                    if (this.dom.tfSelect) this.dom.tfSelect.value = this.timeframe;
                }
                if (saved.selectedBotId && this.botsCatalog[saved.selectedBotId]) {
                    this.selectedBotId = saved.selectedBotId;
                }
            }
        } catch (e) {
            console.warn('Error cargando estado persistente MT5:', e);
        }
    }

    guardarEstadoPersistente() {
        try {
            if (typeof localStorage === 'undefined') return;
            const state = {
                account: this.account,
                openPositions: this.openPositions,
                closedPositions: this.closedPositions.slice(0, 50),
                equityHistory: this.equityHistory.slice(-500),
                challengeConfig: this.challengeConfig,
                symbol: this.symbol,
                timeframe: this.timeframe,
                selectedBotId: this.selectedBotId
            };
            localStorage.setItem('quantvisor_mt5_state', JSON.stringify(state));
        } catch (e) {}
    }

    initEventos() {
        if (this.dom.botSelect) {
            this.dom.botSelect.addEventListener('change', (e) => {
                this.seleccionarBot(e.target.value);
            });
        }

        if (this.dom.symbolSelect) {
            this.dom.symbolSelect.addEventListener('change', (e) => {
                this.symbol = e.target.value;
                this.currentCandles = [];
                this.cargarVelasYActualizar();
                this.logJournal(`[SymbolChanged] Símbolo activo cambiado a ${this.symbol}.`);
            });
        }

        if (this.dom.tfSelect) {
            this.dom.tfSelect.addEventListener('change', (e) => {
                this.timeframe = e.target.value;
                this.currentCandles = [];
                this.cargarVelasYActualizar();
                this.logJournal(`[TimeframeChanged] Temporalidad cambiada a ${this.timeframe}.`);
            });
        }

        if (this.dom.tierSelect) {
            this.dom.tierSelect.addEventListener('change', (e) => {
                const tierVal = parseFloat(e.target.value) || 100000;
                this.challengeConfig.tier = tierVal;
                this.reiniciarCuenta(tierVal);
            });
        }

        if (this.dom.riskModeSelect) {
            this.dom.riskModeSelect.addEventListener('change', (e) => {
                this.challengeConfig.riskMode = e.target.value;
                if (this.dom.riskInput) {
                    if (this.challengeConfig.riskMode === 'LOTS') {
                        this.dom.riskInput.step = '0.01';
                        this.dom.riskInput.min = '0.01';
                        this.dom.riskInput.value = '0.10';
                        this.challengeConfig.riskValue = 0.10;
                    } else {
                        this.dom.riskInput.step = '0.1';
                        this.dom.riskInput.min = '0.1';
                        this.dom.riskInput.value = '1.0';
                        this.challengeConfig.riskValue = 1.0;
                    }
                }
                this.logJournal(`[RiskMode] Modo de dimensionamiento: ${this.challengeConfig.riskMode === 'LOTS' ? 'Lotes Fijos' : 'Porcentaje de Riesgo (%)'}.`);
            });
        }

        if (this.dom.riskInput) {
            this.dom.riskInput.addEventListener('change', (e) => {
                const isLots = this.challengeConfig.riskMode === 'LOTS';
                const minVal = isLots ? 0.01 : 0.1;
                this.challengeConfig.riskValue = Math.max(minVal, parseFloat(e.target.value) || (isLots ? 0.10 : 1.0));
                this.logJournal(`[RiskUpdate] Valor de riesgo fijado a: ${this.challengeConfig.riskValue}${isLots ? ' Lotes' : '%'}`);
            });
        }

        // Trading Manual Rápido (Discretionary Execution en Prop Sandbox)
        if (this.dom.btnManualBuy) {
            this.dom.btnManualBuy.addEventListener('click', () => {
                this.ejecutarOrdenManual('BUY');
            });
        }
        if (this.dom.btnManualSell) {
            this.dom.btnManualSell.addEventListener('click', () => {
                this.ejecutarOrdenManual('SELL');
            });
        }

        // Modal de Carga de Bots MT5 (.mq5 / .ex5 / .json)
        if (this.dom.btnImportBot && this.dom.modalImportBot) {
            this.dom.btnImportBot.addEventListener('click', () => {
                this.dom.modalImportBot.style.display = 'flex';
            });
        }
        if (this.dom.btnToolbarAddBot && this.dom.modalImportBot) {
            this.dom.btnToolbarAddBot.addEventListener('click', () => {
                this.dom.modalImportBot.style.display = 'flex';
            });
        }
        if (this.dom.btnCloseModalBotChart && this.dom.modalBotLiveChart) {
            this.dom.btnCloseModalBotChart.addEventListener('click', () => {
                this.dom.modalBotLiveChart.style.display = 'none';
            });
        }
        if (this.dom.btnModalChartFit) {
            this.dom.btnModalChartFit.addEventListener('click', () => {
                if (this.modalChart && this.modalChart.timeScale()) {
                    this.modalChart.timeScale().fitContent();
                }
            });
        }
        if (this.dom.modalSymbolSelect) {
            this.dom.modalSymbolSelect.addEventListener('change', (e) => {
                this.cambiarSimboloGraficoModal(e.target.value);
            });
        }

        // Dropzone interactivo
        if (this.dom.dropzone) {
            this.dom.dropzone.addEventListener('click', () => {
                if (this.dom.modalBotFileInput) this.dom.modalBotFileInput.click();
            });
            this.dom.dropzone.addEventListener('dragover', (e) => {
                e.preventDefault();
                this.dom.dropzone.style.borderColor = '#089981';
                this.dom.dropzone.style.background = 'rgba(8, 153, 129, 0.12)';
            });
            this.dom.dropzone.addEventListener('dragleave', () => {
                this.dom.dropzone.style.borderColor = '#2962ff';
                this.dom.dropzone.style.background = 'rgba(41, 98, 255, 0.06)';
            });
            this.dom.dropzone.addEventListener('drop', (e) => {
                e.preventDefault();
                this.dom.dropzone.style.borderColor = '#2962ff';
                this.dom.dropzone.style.background = 'rgba(41, 98, 255, 0.06)';
                const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
                if (file) this.procesarArchivoBot(file);
            });
        }

        if (this.dom.botFileInput) {
            this.dom.botFileInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (file) this.procesarArchivoBot(file);
            });
        }

        if (this.dom.modalBotFileInput) {
            this.dom.modalBotFileInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (file) this.procesarArchivoBot(file);
            });
        }

        if (this.dom.btnCloseImportBot && this.dom.modalImportBot) {
            this.dom.btnCloseImportBot.addEventListener('click', () => {
                this.dom.modalImportBot.style.display = 'none';
            });
        }
        if (this.dom.btnCancelImportBot && this.dom.modalImportBot) {
            this.dom.btnCancelImportBot.addEventListener('click', () => {
                this.dom.modalImportBot.style.display = 'none';
            });
        }

        // Detección automática al escribir o pegar en el editor de código
        if (this.dom.editorImportBot) {
            this.dom.editorImportBot.addEventListener('input', () => {
                const val = this.dom.editorImportBot.value.trim();
                if (val.startsWith('{')) {
                    try {
                        const bot = JSON.parse(val);
                        this.cargarBotEnFormularioImport(bot, 'JSON');
                    } catch (e) {}
                } else if (val.includes('#property') || val.includes('input') || val.includes('OnTick') || val.includes('void')) {
                    const bot = this.parseMQL5(val, 'Pasted_EA.mq5');
                    this.cargarBotEnFormularioImport(bot, 'MQL5');
                }
            });
        }

        if (this.dom.btnApplyImportBot) {
            this.dom.btnApplyImportBot.addEventListener('click', () => {
                this.importarBotDesdeEditor();
            });
        }

        if (this.dom.btnLoadMultiAssetTemplate) {
            this.dom.btnLoadMultiAssetTemplate.addEventListener('click', () => {
                const template = {
                    id: 'mi_bot_multiactivo_247',
                    name: 'Mi Bot Multi-Activo Institucional 24/7',
                    multiAsset: true,
                    symbols: ['BTC-USD', 'ETH-USD', 'SOL-USD', 'XAUUSD', 'EURUSD'],
                    timeframe: '1h',
                    magic: 9922,
                    description: 'Bot multi-activo diseñado para operar 24/7 en simultáneo en 5 activos.',
                    strategyType: 'donchian_breakout',
                    riskMode: 'LOTS',
                    riskValue: 0.10,
                    params: {
                        donchianPeriod: 20,
                        atrPeriod: 14,
                        slAtrMult: 1.5,
                        tpAtrMult: 3.0,
                        useTrailing: true,
                        trailingAtrMult: 1.2
                    }
                };
                this.cargarBotEnFormularioImport(template, 'JSON');
            });
        }

        // Modo Paper Dual, 24/7 Cloud, Visor Móvil y Wake Lock
        if (this.dom.runnerModeSelect) {
            this.dom.runnerModeSelect.addEventListener('change', (e) => {
                this.cambiarRunnerMode(e.target.value);
            });
        }
        if (this.dom.btnMobileViewer) {
            this.dom.btnMobileViewer.addEventListener('click', () => {
                this.abrirModalVisorMovil();
            });
        }
        const closeMobileModal = () => {
            if (this.dom.modalMobileViewer) this.dom.modalMobileViewer.style.display = 'none';
        };
        if (this.dom.btnCloseMobileModal) this.dom.btnCloseMobileModal.addEventListener('click', closeMobileModal);
        if (this.dom.btnCloseMobileFooter) this.dom.btnCloseMobileFooter.addEventListener('click', closeMobileModal);
        if (this.dom.btnSaveMobileUrl) {
            this.dom.btnSaveMobileUrl.addEventListener('click', () => {
                this.guardarUrlServidorMovil();
            });
        }
        if (this.dom.btnRefreshMobileInfo) {
            this.dom.btnRefreshMobileInfo.addEventListener('click', () => {
                this.refrescarInfoVisorMovil();
            });
        }
        if (this.dom.btnCopyMobileUrl) {
            this.dom.btnCopyMobileUrl.addEventListener('click', () => {
                this.copiarEnlaceMovil();
            });
        }
        if (this.dom.btnToggle247) {
            this.dom.btnToggle247.addEventListener('click', () => {
                this.toggleModo247();
            });
        }
        if (this.dom.btnWakeLock) {
            this.dom.btnWakeLock.addEventListener('click', () => {
                this.toggleWakeLock();
            });
        }
        if (this.dom.btnRefreshMatrix) {
            this.dom.btnRefreshMatrix.addEventListener('click', () => {
                this.evaluarLogicaMultiActivo();
                this.renderizarMatrizMultiActivo();
            });
        }

        if (this.dom.btnToggleRun) {
            this.dom.btnToggleRun.addEventListener('click', () => {
                this.toggleEjecucionBot();
            });
        }

        if (this.dom.btnPanicCloseAll) {
            this.dom.btnPanicCloseAll.addEventListener('click', () => {
                if (this.runnerMode === 'mt5_demo' && typeof confirm === 'function') {
                    if (!confirm('¿Cerrar TODAS las posiciones abiertas en tu cuenta MT5 Demo?')) return;
                }
                this.cerrarTodasLasPosiciones('Cierre Manual de Emergencia (Pánico)');
            });
        }

        if (this.dom.btnResetChallenge) {
            this.dom.btnResetChallenge.addEventListener('click', () => {
                if (confirm("¿Estás seguro de reiniciar la cuenta del Challenge de Fondeo a su capital inicial?")) {
                    this.reiniciarCuenta(this.challengeConfig.tier);
                }
            });
        }

        // Controles de Flota Multi-Bot
        if (this.dom.btnFleetStartAll) {
            this.dom.btnFleetStartAll.addEventListener('click', () => {
                this.iniciarTodaLaFlota();
            });
        }
        if (this.dom.btnFleetPauseAll) {
            this.dom.btnFleetPauseAll.addEventListener('click', () => {
                this.pausarTodaLaFlota();
            });
        }
        if (this.dom.btnFleetAddBot) {
            this.dom.btnFleetAddBot.addEventListener('click', () => {
                if (this.dom.modalImportBot) this.dom.modalImportBot.style.display = 'flex';
            });
        }

        // Tabs del Terminal
        if (this.dom.tabBtns) {
            this.dom.tabBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const target = btn.getAttribute('data-tab');
                    this.cambiarPestañaTerminal(target);
                });
            });
        }

        // Splitter interactivo del terminal
        if (this.dom.splitter && this.dom.panel) {
            let isDragging = false;
            let startY = 0;
            let startH = 260;

            this.dom.splitter.addEventListener('mousedown', (e) => {
                isDragging = true;
                startY = e.clientY;
                startH = this.dom.panel.clientHeight;
                document.body.style.cursor = 'row-resize';
                document.body.style.userSelect = 'none';
            });

            window.addEventListener('mousemove', (e) => {
                if (!isDragging) return;
                const delta = startY - e.clientY;
                let newH = startH + delta;
                if (newH < 120) newH = 120;
                if (newH > window.innerHeight * 0.75) newH = window.innerHeight * 0.75;
                this.dom.panel.style.height = `${newH}px`;
                this.resize();
            });

            window.addEventListener('mouseup', () => {
                if (isDragging) {
                    isDragging = false;
                    document.body.style.cursor = '';
                    document.body.style.userSelect = '';
                    this.resize();
                }
            });
        }
    }

    poblarSelectores() {
        if (this.dom.botSelect) {
            this.dom.botSelect.innerHTML = Object.values(this.botsCatalog).map(b => 
                `<option value="${b.id}" ${b.id === this.selectedBotId ? 'selected' : ''}>🤖 ${b.name}</option>`
            ).join('');
        }

        if (this.dom.symbolSelect) {
            const syms = Object.keys(this.symbolSpecs);
            this.dom.symbolSelect.innerHTML = syms.map(s => 
                `<option value="${s}" ${s === this.symbol ? 'selected' : ''}>${s}</option>`
            ).join('');
        }

        if (this.dom.tfSelect) {
            this.dom.tfSelect.value = this.timeframe || '1h';
        }

        if (this.dom.tierSelect) {
            const tiers = [10000, 25000, 50000, 100000, 200000];
            this.dom.tierSelect.innerHTML = tiers.map(t => 
                `<option value="${t}" ${t === this.challengeConfig.tier ? 'selected' : ''}>Cuenta $${t.toLocaleString()} USD</option>`
            ).join('');
        }

        if (this.dom.riskModeSelect) {
            this.dom.riskModeSelect.value = this.challengeConfig.riskMode || 'PCT';
        }

        if (this.dom.riskInput) {
            this.dom.riskInput.value = this.challengeConfig.riskValue || (this.challengeConfig.riskMode === 'LOTS' ? 0.10 : 1.0);
        }
    }

    seleccionarBot(botId) {
        const bot = this.botsCatalog[botId];
        if (!bot) return;
        this.selectedBotId = botId;
        this.symbol = bot.symbol || (Array.isArray(bot.symbols) ? bot.symbols[0] : 'BTC-USD');
        this.timeframe = bot.timeframe || '1h';
        this.magicNumber = bot.magic || 8801;

        this.multiAsset = !!(bot.multiAsset || (Array.isArray(bot.symbols) && bot.symbols.length > 1));
        if (this.multiAsset && Array.isArray(bot.symbols)) {
            this.basketSymbols = bot.symbols;
            if (this.dom.badgeMultiAsset) {
                this.dom.badgeMultiAsset.style.display = 'block';
                this.dom.badgeMultiAsset.innerText = `🌐 Cesta: [${bot.symbols.join(', ')}]`;
            }
        } else {
            if (this.dom.badgeMultiAsset) this.dom.badgeMultiAsset.style.display = 'none';
        }

        if (this.dom.botSelect) this.dom.botSelect.value = botId;
        if (this.dom.symbolSelect) this.dom.symbolSelect.value = this.symbol;
        if (this.dom.tfSelect) this.dom.tfSelect.value = this.timeframe;
        this.renderizarFormularioParametros();
        this.currentCandles = [];
        this.cargarVelasYActualizar();
        if (this.multiAsset) {
            this.precargarVelasMultiActivo(this.basketSymbols, this.timeframe);
            this.renderizarMatrizMultiActivo();
        }
        this.actualizarBotonEjecucion();
        this.actualizarLeyendaOHLC();
        this.logJournal(`[BotSelected] Cargado bot: '${bot.name}' en ${this.symbol} (${this.timeframe}).`);
    }

    renderizarFormularioParametros() {
        const bot = this.botsCatalog[this.selectedBotId];
        if (!bot || !this.dom.paramsContainer) return;
        const esc = (v) => String(v === undefined || v === null ? '' : v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

        let html = '';
        Object.entries(bot.params || {}).forEach(([key, val]) => {
            const isBool = typeof val === 'boolean';
            const isString = typeof val === 'string';
            const isFloat = typeof val === 'number' && !Number.isInteger(val);
            const step = isFloat ? '0.1' : '1';
            let inputHtml = '';
            if (isBool) {
                inputHtml = `<input type="checkbox" id="mt5-p-${key}" ${val ? 'checked' : ''} style="width:18px; height:18px; cursor:pointer;">`;
            } else if (isString) {
                inputHtml = `<input type="text" id="mt5-p-${key}" value="${esc(val)}" style="background:#131722; border:1px solid #2a2e39; color:#fff; padding:4px 8px; border-radius:4px; font-size:11px; width:130px;">`;
            } else {
                inputHtml = `<input type="number" id="mt5-p-${key}" value="${val}" step="${step}" style="background:#131722; border:1px solid #2a2e39; color:#fff; padding:4px 8px; border-radius:4px; font-size:11px; width:110px;">`;
            }

            html += `
                <div class="mt5-param-item">
                    <label>${this.formatearLabel(key)}:</label>
                    ${inputHtml}
                </div>
            `;
        });

        this.dom.paramsContainer.innerHTML = html;

        // Conectar cambios inmediatos
        Object.keys(bot.params || {}).forEach(key => {
            const input = document.getElementById(`mt5-p-${key}`);
            if (input) {
                input.addEventListener('change', (e) => {
                    if (typeof bot.params[key] === 'boolean') {
                        bot.params[key] = e.target.checked;
                    } else if (typeof bot.params[key] === 'string') {
                        bot.params[key] = String(e.target.value || '');
                    } else {
                        const parsed = parseFloat(e.target.value);
                        bot.params[key] = Number.isFinite(parsed) ? parsed : 0;
                    }
                    this.logJournal(`[ParamUpdate] ${key} = ${bot.params[key]}`);
                });
            }
        });
    }

    formatearLabel(key) {
        return key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
    }

    cambiarPestañaTerminal(tabId) {
        this.activeTab = tabId;
        if (this.dom.tabBtns) {
            this.dom.tabBtns.forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
            });
        }
        if (this.dom.tabPanes) {
            this.dom.tabPanes.forEach(pane => {
                pane.classList.toggle('active', pane.id === tabId);
            });
        }
        if (tabId === 'mt5-tab-equity') {
            this.renderizarCurvaEquidad();
        } else if (tabId === 'mt5-tab-stats') {
            this.renderizarEstadisticas();
        } else if (tabId === 'mt5-tab-matrix') {
            this.renderizarMatrizMultiActivo();
        } else if (tabId === 'mt5-tab-fleet') {
            this.renderizarFlotaBots();
        }
    }

    // =========================================================================
    // INICIALIZACIÓN DEL GRÁFICO DEDICADO DE MT5
    // =========================================================================
    garantizarChart() {
        const container = document.getElementById('mt5-chart-container');
        if (!container || !window.LightweightCharts) return;

        if (!this.chart) {
            const w = container.clientWidth > 0 ? container.clientWidth : 800;
            const h = container.clientHeight > 0 ? container.clientHeight : 380;

            this.chart = LightweightCharts.createChart(container, {
                width: w,
                height: h,
                layout: {
                    background: { type: 'solid', color: '#131722' },
                    textColor: '#d1d4dc',
                    fontSize: 11,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif',
                },
                grid: {
                    vertLines: { color: '#1a1e29' },
                    horzLines: { color: '#1a1e29' }
                },
                crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
                rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.1, bottom: 0.2 } },
                timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, rightOffset: 15 }
            });

            this.candleSeries = this.chart.addCandlestickSeries({
                upColor: '#089981',
                downColor: '#f23645',
                borderVisible: false,
                wickUpColor: '#089981',
                wickDownColor: '#f23645'
            });

            this.chart.subscribeCrosshairMove(param => {
                this.actualizarLeyendaOHLC(param);
            });

            if (this._resizeObserver) this._resizeObserver.disconnect();
            this._resizeObserver = new ResizeObserver(() => this.resize());
            this._resizeObserver.observe(container);
        }
    }

    actualizarLeyendaOHLC(param) {
        if (!this.dom.legend) return;
        const curSym = this.symbol;
        const bot = this.botsCatalog[this.selectedBotId];
        const botName = bot?.name || 'MT5 Bot';
        const isBotActive = this.isRunning && bot && (bot.enabled !== false);
        const statusBadge = isBotActive ? `<span style="color:#089981; font-weight:bold;">● RUNNING</span>` : `<span style="color:#787b86;">⏸ PAUSED</span>`;

        if (!param || !param.time || !param.seriesData) {
            this.dom.legend.innerHTML = `<span style="font-weight: bold; color: #fff;">${curSym}</span> <span style="color:#5b8cff;">[${botName}]</span> ${statusBadge}`;
            return;
        }

        const d = param.seriesData.get(this.candleSeries);
        if (d) {
            const diff = d.close - d.open;
            const color = diff >= 0 ? '#089981' : '#f23645';
            this.dom.legend.innerHTML = `<span style="font-weight: bold; color: #fff;">${curSym}</span> <span style="color:#5b8cff;">[${botName}]</span> ${statusBadge} O:<span style="color:${color};">${d.open.toFixed(2)}</span> H:<span style="color:${color};">${d.high.toFixed(2)}</span> L:<span style="color:${color};">${d.low.toFixed(2)}</span> C:<span style="color:${color};">${d.close.toFixed(2)}</span>`;
        }
    }

    resize() {
        const container = document.getElementById('mt5-chart-container');
        if (this.chart && container) {
            const w = container.clientWidth;
            const h = container.clientHeight;
            if (w > 0 && h > 0) this.chart.applyOptions({ width: w, height: h });
        }
        if (this.activeTab === 'mt5-tab-equity') {
            this.renderizarCurvaEquidad();
        }
    }

    async cargarVelasYActualizar() {
        this.garantizarChart();
        let candles = this.currentCandles;

        if (!candles || candles.length < 30) {
            const invoke = (window.__TAURI__ && window.__TAURI__.core) ? window.__TAURI__.core.invoke : (window.__TAURI__ ? window.__TAURI__.invoke : null);
            if (invoke) {
                try {
                    const fetched = await invoke('cargar_historial', { simbolo: this.symbol, intervalo: this.timeframe });
                    if (fetched && fetched.length > 0) candles = fetched;
                } catch (e) {}
            }
            if (!candles || candles.length < 30) {
                candles = typeof window.generarVelasSinteticasGenericas === 'function'
                    ? window.generarVelasSinteticasGenericas(this.symbol, 300)
                    : (window.historialVelas || []);
            }
            if (!candles || candles.length < 30) {
                candles = this.generarVelasFallback(this.symbol, 300);
            }
            this.currentCandles = candles;
        }

        if (this.candleSeries && candles.length > 0) {
            this.candleSeries.setData(candles);
            if (this.chart && this.chart.timeScale()) {
                this.chart.timeScale().fitContent();
            }
        }

        this.actualizarLineasPosiciones();
    }

    setCandles(candles) {
        if (!candles || candles.length === 0) return;
        this.garantizarChart();
        this.currentCandles = candles;
        if (this.candleSeries) {
            this.candleSeries.setData(candles);
            if (this.chart && this.chart.timeScale()) {
                this.chart.timeScale().fitContent();
            }
        }
        this.actualizarLineasPosiciones();
    }

    // =========================================================================
    // SERVICIOS EN SEGUNDO PLANO 24/7 (WEB WORKER & WAKE LOCK & SYNC)
    // =========================================================================
    initWebWorker() {
        if (typeof Worker === 'undefined' || typeof window === 'undefined') {
            return;
        }
        const candidatePaths = ['./mt5_worker.js', 'mt5_worker.js', 'src/mt5_worker.js'];
        for (const workerPath of candidatePaths) {
            try {
                this.worker = new Worker(workerPath);
                this.worker.onmessage = (e) => {
                    const data = e.data || {};
                    if (data.type === 'TICK_HEARTBEAT') {
                        this.onWorkerHeartbeat(data.time);
                    }
                };
                this.logJournal(`[WebWorker] Anti-throttling Web Worker inicializado con éxito (${workerPath}).`);
                break;
            } catch (e) {
                // Probar siguiente ruta
            }
        }
        if (!this.worker) {
            console.warn('No se pudo inicializar Web Worker en ninguna de las rutas candidatas. Se utilizará temporizador local de respaldo.');
        }
    }

    ensureLocalHeartbeat(active, intervalMs = 2500) {
        if (this.localHeartbeatTimer) {
            clearInterval(this.localHeartbeatTimer);
            this.localHeartbeatTimer = null;
        }
        if (active && typeof setInterval !== 'undefined') {
            const safeMs = Math.max(250, Number(intervalMs) || 2500);
            this.localHeartbeatTimer = setInterval(() => {
                if (this.isRunning) {
                    this.onWorkerHeartbeat(Date.now());
                }
            }, safeMs);
        }
    }

    simularTickVela(candles, sym) {
        if (!candles || candles.length === 0) return null;
        const last = candles[candles.length - 1];
        const liveP = (window.QuantVisorLivePrices && window.QuantVisorLivePrices[sym]) || null;
        const spec = this.symbolSpecs[sym] || { digits: 2, spread: 0.5 };
        let newPrice = last.close;

        if (liveP && liveP > 0 && Math.abs(liveP - last.close) / Math.max(1e-8, last.close) < 0.25) {
            newPrice = liveP;
        }

        const updated = {
            ...last,
            symbol: sym,
            high: parseFloat(Math.max(last.high, newPrice).toFixed(spec.digits)),
            low: parseFloat(Math.min(last.low, newPrice).toFixed(spec.digits)),
            close: parseFloat(newPrice.toFixed(spec.digits)),
            volume: last.volume || 100
        };
        candles[candles.length - 1] = updated;
        return updated;
    }

    getPriceDigits(sym) {
        const s = String(sym || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (/^(EURUSD|GBPUSD|AUDUSD|NZDUSD|USDCHF|USDCAD|EURGBP|EURCHF)/.test(s)) return 5;
        if (/JPY/.test(s)) return 3;
        return (this.symbolSpecs[sym] && this.symbolSpecs[sym].digits) || 2;
    }

    getServerApiBaseUrl() {
        if (typeof window !== 'undefined' && window.location) {
            const proto = String(window.location.protocol || '').toLowerCase();
            const host = String(window.location.hostname || '').toLowerCase();
            const hasRealTauri = Boolean(window.__TAURI_INTERNALS__)
                || (Boolean(window.__TAURI__) && !window.__TAURI__.__isWebPolyfill);
            const isTauri = hasRealTauri || host === 'tauri.localhost' || host.endsWith('.tauri.localhost') || proto === 'tauri:' || proto === 'file:';
            if (!isTauri && (proto === 'http:' || proto === 'https:')) {
                return '';
            }
        }
        let configured = 'http://127.0.0.1:3000';
        try {
            if (typeof localStorage !== 'undefined') {
                const stored = localStorage.getItem('quantvisor_mobile_server_url');
                if (stored && stored.trim()) configured = stored.trim();
            }
        } catch (e) {}
        return configured.replace(/\/+$/, '');
    }

    apiUrl(endpoint) {
        const cleanEp = String(endpoint || '').startsWith('/') ? endpoint : `/${endpoint}`;
        return `${this.getServerApiBaseUrl()}${cleanEp}`;
    }

    _avisarVelasSinteticas(sym) {
        if (this._syntheticWarnedSyms && !this._syntheticWarnedSyms[sym]) {
            this._syntheticWarnedSyms[sym] = true;
            this.logJournal(`[AvisoMercado] Sin datos reales para ${sym}; se muestran velas de referencia sin abrir trades automáticos.`);
        }
    }

    actualizarBadgeModoPaper() {
        const el = this.dom && this.dom.paperGuardBadge;
        if (!el) return;
        if (this.realAccountBlocked) {
            el.innerText = '🔒 CUENTA REAL BLOQUEADA — Cambia MT5 a Demo';
            el.style.color = '#f23645';
            el.style.background = 'rgba(242,54,69,0.18)';
            el.style.borderColor = '#f23645';
            return;
        }
        if (this.runnerMode === 'mt5_demo') {
            if (this.mt5DemoInfo && this.mt5DemoInfo.connected) {
                el.innerText = `🔒 MT5 DEMO LIVE (${this.mt5DemoInfo.server || 'DEMO'})`;
                el.style.color = '#089981';
                el.style.background = 'rgba(8,153,129,0.16)';
                el.style.borderColor = 'rgba(8,153,129,0.5)';
            } else {
                el.innerText = '🔒 DEMO GUARD ON (Esperando mt5_bridge)';
                el.style.color = '#f0b90b';
                el.style.background = 'rgba(240,185,11,0.14)';
                el.style.borderColor = 'rgba(240,185,11,0.45)';
            }
            return;
        }
        el.innerText = '🔒 SOLO PAPER / DEMO';
        el.style.color = '#089981';
        el.style.background = 'rgba(8,153,129,0.14)';
        el.style.borderColor = 'rgba(8,153,129,0.45)';
    }

    cambiarRunnerMode(mode) {
        const nextMode = mode === 'mt5_demo' ? 'mt5_demo' : 'sandbox';
        this.runnerMode = nextMode;
        this.realAccountBlocked = false;
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem('quantvisor_mt5_runner_mode', nextMode);
            }
        } catch (e) {}
        if (this.dom.runnerModeSelect) this.dom.runnerModeSelect.value = nextMode;

        if (nextMode === 'mt5_demo') {
            this.logJournal('[Modo] Cambiado a MT5 Demo Live (PC) — lectura directa desde MetaTrader 5 con bloqueo anti-real.');
            this.iniciarPollingMt5Demo();
        } else {
            this.detenerPollingMt5Demo();
            this.mt5DemoInfo = null;
            this.logJournal('[Modo] Cambiado a Sandbox Paper Virtual JS.');
            this.actualizarUI();
        }
        this.actualizarBadgeModoPaper();
        this.actualizarBotonEjecucion();
    }

    iniciarPollingMt5Demo() {
        this.detenerPollingMt5Demo();
        this.sincronizarMt5DemoEnVivo();
        if (typeof setInterval !== 'undefined') {
            this.mt5DemoPollTimer = setInterval(() => {
                if (this.runnerMode === 'mt5_demo') {
                    this.sincronizarMt5DemoEnVivo();
                }
            }, 2000);
        }
    }

    detenerPollingMt5Demo() {
        if (this.mt5DemoPollTimer) {
            clearInterval(this.mt5DemoPollTimer);
            this.mt5DemoPollTimer = null;
        }
    }

    async sincronizarMt5DemoEnVivo() {
        if (typeof fetch === 'undefined' || this._mt5DemoSyncInFlight) return false;
        this._mt5DemoSyncInFlight = true;
        try {
            const resp = await fetch(this.apiUrl('/api/mt5_live/state?days=30'));
            const data = await resp.json().catch(() => ({}));

            if (resp.status === 403 && data && data.real_account_blocked) {
                if (!this.realAccountBlocked) {
                    this.logJournal(`🚨 [DEMO_ONLY GUARD] Cuenta REAL bloqueada (${data.broker || ''} #${data.login || ''}). Cambia MetaTrader 5 a una cuenta DEMO.`);
                }
                this.realAccountBlocked = true;
                this.mt5DemoInfo = { connected: false };
                this.isRunning = false;
                this.actualizarBadgeModoPaper();
                this.actualizarBotonEjecucion();
                return false;
            }

            if (!resp.ok || !data || data.status !== 'connected') {
                this.mt5DemoInfo = { connected: false };
                this.realAccountBlocked = false;
                this.actualizarBadgeModoPaper();
                return false;
            }

            this.realAccountBlocked = false;
            this.mt5DemoInfo = {
                connected: true,
                server: data.server || 'DEMO',
                login: data.login || 0,
                broker: data.broker || ''
            };
            this.isRunning = Boolean(data.trade_allowed);

            if (data.account) {
                this.account = Object.assign(this.account, data.account);
            }
            if (Array.isArray(data.openPositions)) {
                this.openPositions = data.openPositions;
            }
            if (Array.isArray(data.closedPositions)) {
                this.closedPositions = data.closedPositions;
            }
            if (Array.isArray(data.equityHistory) && data.equityHistory.length > 0) {
                this.equityHistory = data.equityHistory;
            }
            this.mt5DemoFleet = Array.isArray(data.fleetByMagic) ? data.fleetByMagic : [];

            this.actualizarBadgeModoPaper();
            this.evaluarReglasPropFirm();
            this.actualizarBotonEjecucion();
            this.actualizarUI();
            this.actualizarLineasPosiciones();
            this.actualizarLeyendaOHLC();
            return true;
        } catch (err) {
            this.mt5DemoInfo = { connected: false };
            this.actualizarBadgeModoPaper();
            return false;
        } finally {
            this._mt5DemoSyncInFlight = false;
        }
    }

    abrirModalVisorMovil() {
        if (this.dom.inputMobileServerUrl) {
            const sameOriginBase = this.getServerApiBaseUrl() === '';
            const defaultOrigin = (sameOriginBase && typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null')
                ? window.location.origin
                : 'http://127.0.0.1:3000';
            let stored = defaultOrigin;
            try {
                if (typeof localStorage !== 'undefined') {
                    const saved = localStorage.getItem('quantvisor_mobile_server_url');
                    if (!sameOriginBase && saved && saved.trim()) stored = saved.trim();
                }
            } catch (e) {}
            this.dom.inputMobileServerUrl.value = stored;
        }
        if (this.dom.modalMobileViewer) {
            this.dom.modalMobileViewer.style.display = 'flex';
        }
        this.refrescarInfoVisorMovil();
    }

    guardarUrlServidorMovil() {
        if (!this.dom.inputMobileServerUrl) return;
        const val = String(this.dom.inputMobileServerUrl.value || 'http://127.0.0.1:3000').trim().replace(/\/+$/, '');
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem('quantvisor_mobile_server_url', val || 'http://127.0.0.1:3000');
            }
        } catch (e) {}
        this.refrescarInfoVisorMovil();
    }

    async refrescarInfoVisorMovil() {
        const statusEl = this.dom && this.dom.mobileAccessStatus;
        const listEl = this.dom && this.dom.mobileUrlsList;
        const qrCanvasEl = this.dom && this.dom.mobileQrCanvas;
        if (!statusEl || !listEl || typeof fetch === 'undefined') return;
        statusEl.innerText = '⏳ Consultando servidor móvil en PC...';
        try {
            const resp = await fetch(this.apiUrl('/api/mobile_access_info'));
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const info = await resp.json();
            const urls = [];
            if (info.tunnelUrl) urls.push({ label: '🌐 Cloudflare HTTPS (1-toque App Android)', url: info.tunnelUrl, primary: true });
            if (Array.isArray(info.lanUrls)) {
                info.lanUrls.forEach((u, i) => urls.push({ label: `📶 Wi-Fi Local${i === 0 ? ' (Recomendada en casa)' : ''}`, url: u, primary: !info.tunnelUrl && i === 0 }));
            }
            const primary = info.primaryUrl || (urls[0] ? urls[0].url : '');
            this._primaryMobileUrl = primary;

            statusEl.innerHTML = `<span style="color:#089981; font-weight:bold;">🟢 Servidor móvil activo en puerto ${info.port}</span> · Auth remota: <strong>${info.authEnabled ? '🔒 Protegida (QV_PASSWORD)' : '⚠️ Solo Wi-Fi local (define QV_PASSWORD para 4G/5G)'}</strong>`;
            if (qrCanvasEl) {
                if (primary) {
                    try {
                        const qrResp = await fetch(this.apiUrl(`/api/qr.svg?url=${encodeURIComponent(primary)}`));
                        const svgText = qrResp.ok ? await qrResp.text() : '';
                        if (svgText && svgText.trim().startsWith('<svg')) {
                            const hintText = (info.installReady || info.tunnelUrl)
                                ? '<span style="color:#089981;">✅ HTTPS listo para instalar como App en Android (1 toque)</span>'
                                : '<span style="color:#f0b90b;">📶 Solo Wi-Fi LAN · Para instalar como App ejecuta <code>instalar_app_celular.bat</code></span>';
                            qrCanvasEl.innerHTML = `
                                <div class="qv-qr-frame" style="width:176px; height:176px; background:#ffffff; padding:6px; border-radius:8px; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 12px rgba(0,0,0,0.4); box-sizing:border-box;">
                                    ${svgText}
                                </div>
                                <div style="font-size:11px; text-align:center; line-height:1.4;">${hintText}</div>
                            `;
                            qrCanvasEl.style.display = 'flex';
                        } else {
                            qrCanvasEl.style.display = 'none';
                            qrCanvasEl.innerHTML = '';
                        }
                    } catch (qrErr) {
                        qrCanvasEl.style.display = 'none';
                        qrCanvasEl.innerHTML = '';
                    }
                } else {
                    qrCanvasEl.style.display = 'none';
                    qrCanvasEl.innerHTML = '';
                }
            }
            listEl.innerHTML = urls.length > 0
                ? urls.map(item => `
                    <div style="background:#131722; border:1px solid ${item.primary ? '#089981' : '#2a2e39'}; border-radius:6px; padding:8px 10px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <div style="min-width:0;">
                            <div style="font-size:10px; color:#787b86; font-weight:600;">${item.label}</div>
                            <code style="font-size:12px; color:#5b8cff; word-break:break-all;">${item.url}</code>
                        </div>
                        <button type="button" class="bt-btn secondary" style="font-size:10px; flex-shrink:0;" onclick="window.MT5Emulator && window.MT5Emulator.copiarEnlaceMovil('${item.url}')">Copiar</button>
                    </div>
                  `).join('')
                : `<div style="font-size:11px; color:#787b86;">No se detectaron IPs LAN. Usa <code>http://IP_DE_TU_PC:${info.port}</code>.</div>`;
        } catch (err) {
            this._primaryMobileUrl = '';
            if (qrCanvasEl) {
                qrCanvasEl.style.display = 'none';
                qrCanvasEl.innerHTML = '';
            }
            statusEl.innerHTML = `<span style="color:#f0b90b; font-weight:bold;">⚠️ No se detectó mobile_server.js activo</span>`;
            listEl.innerHTML = `<div style="font-size:11px; color:#d1d4dc; line-height:1.5; background:#131722; border:1px solid #2a2e39; border-radius:6px; padding:10px;">
                Ejecuta <code>iniciar_paper_movil.bat</code> en tu PC para activar el Puente MT5 Demo + Servidor Móvil PWA y luego pulsa <strong>Actualizar</strong>.
            </div>`;
        }
    }

    copiarEnlaceMovil(customUrl = null) {
        const target = customUrl || this._primaryMobileUrl;
        if (!target) {
            if (typeof alert === 'function') alert('No hay una URL móvil disponible todavía. Pulsa Actualizar tras iniciar iniciar_paper_movil.bat.');
            return;
        }
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(target).catch(() => {});
        }
        if (this.dom && this.dom.btnCopyMobileUrl) {
            const btn = this.dom.btnCopyMobileUrl;
            btn.innerText = '✅ Enlace Copiado';
            setTimeout(() => { btn.innerText = '📋 Copiar Enlace Principal'; }, 1500);
        }
    }

    onWorkerHeartbeat(time) {
        const nowMs = Date.now();
        if (this._lastHeartbeatMs && (nowMs - this._lastHeartbeatMs) < 900) {
            return; // Evitar disparo duplicado entre WebWorker y fallback timer
        }
        this._lastHeartbeatMs = nowMs;

        if (this.runnerMode === 'mt5_demo') {
            this.sincronizarMt5DemoEnVivo();
            return;
        }

        if (this.modo247) {
            this.sincronizarConServidor();
            if (this.serverDisponible) return;
        }

        if (!this.isRunning || this.account.status !== 'ACTIVE') return;

        // Refresco periódico automático de velas de fondo para toda la flota (cada ~30 segundos)
        this.bgCandleSyncCounter = (this.bgCandleSyncCounter || 0) + 1;
        if (this.bgCandleSyncCounter >= 12) { // 12 ticks * 2.5s = 30s
            this.bgCandleSyncCounter = 0;
            this.actualizarVelasFlotaBackground();
        }

        // 1. Asegurar y actualizar la vela en vivo del símbolo principal del gráfico
        if (!this.currentCandles || this.currentCandles.length < 30) {
            this.currentCandles = this.multiAssetCandles[this.symbol] || this.generarVelasFallback(this.symbol, 200);
        }
        const updatedMain = this.simularTickVela(this.currentCandles, this.symbol);
        if (updatedMain && this.candleSeries) {
            try { this.candleSeries.update(updatedMain); } catch (e) {}
        }
        if (updatedMain) {
            this.procesarTicksEnPosiciones(updatedMain);
        }

        // 2. Actualizar ticks y evaluar SL/TP/Trailing en todos los símbolos de la cesta y flota activa
        const allSyms = new Set(this.basketSymbols || []);
        Object.values(this.botsCatalog).forEach(b => {
            if (b && b.enabled !== false) {
                const syms = Array.isArray(b.symbols) && b.symbols.length > 0 ? b.symbols : [b.symbol || 'BTC-USD'];
                syms.forEach(s => { if (s) allSyms.add(s); });
            }
        });
        this.openPositions.forEach(p => { if (p && p.symbol) allSyms.add(p.symbol); });

        allSyms.forEach(sym => {
            if (!this.multiAssetCandles[sym] || this.multiAssetCandles[sym].length < 35) {
                this.multiAssetCandles[sym] = (sym === this.symbol && this.currentCandles && this.currentCandles.length >= 35)
                    ? this.currentCandles.slice()
                    : this.generarVelasFallback(sym, 200);
            }
            const symCandle = (sym === this.symbol && updatedMain)
                ? updatedMain
                : this.simularTickVela(this.multiAssetCandles[sym], sym);
            if (symCandle && sym !== this.symbol) {
                this.procesarTicksEnPosiciones(symCandle);
            }
        });

        // 3. Actualizar matriz multi-activo y evaluar flota activa una sola vez por ciclo
        if (this.multiAsset) {
            this.evaluarLogicaMultiActivo();
        }
        this.evaluarLogicaFlota();

        // 4. Evaluar reglas de cumplimiento Prop Firm y refrescar UI
        this.evaluarReglasPropFirm();
        this.actualizarUI();

        // 5. Si la ventana de gráfico en vivo (modal) está abierta, sincronizar vela y órdenes en tiempo real
        if (this.dom.modalBotLiveChart && this.dom.modalBotLiveChart.style.display !== 'none' && this.modalLiveSymbol) {
            const modalCandles = this.multiAssetCandles[this.modalLiveSymbol];
            if (modalCandles && modalCandles.length > 0 && this.modalCandleSeries) {
                const lastM = modalCandles[modalCandles.length - 1];
                try { this.modalCandleSeries.update(lastM); } catch (e) {}
            }
            this.actualizarGraficoEnVivoModal();
        }
    }

    async toggleWakeLock() {
        if (typeof navigator === 'undefined' || !navigator.wakeLock) {
            if (typeof alert !== 'undefined') alert('Screen Wake Lock API no está soportada en este entorno o navegador.');
            return;
        }

        try {
            if (this.wakeLock) {
                await this.wakeLock.release();
                this.wakeLock = null;
                this.actualizarBotonWakeLock();
                this.logJournal(`[WakeLock] Pantalla activa liberada.`);
            } else {
                this.wakeLock = await navigator.wakeLock.request('screen');
                this.wakeLock.addEventListener('release', () => {
                    this.wakeLock = null;
                    this.actualizarBotonWakeLock();
                });
                this.actualizarBotonWakeLock();
                this.logJournal(`[WakeLock] Pantalla activa (Wake Lock) concedida. Previene la suspensión del sistema.`);
            }
        } catch (err) {
            console.warn('Wake Lock error:', err);
            this.logJournal(`[WakeLock] Error o permiso denegado: ${err.message}`);
        }
    }

    actualizarBotonWakeLock() {
        if (!this.dom.btnWakeLock) return;
        if (this.wakeLock) {
            this.dom.btnWakeLock.innerText = 'Pantalla Activa: ON';
            this.dom.btnWakeLock.style.background = 'rgba(8, 153, 129, 0.2)';
            this.dom.btnWakeLock.style.borderColor = '#089981';
            this.dom.btnWakeLock.style.color = '#089981';
        } else {
            this.dom.btnWakeLock.innerText = 'Pantalla Activa: OFF';
            this.dom.btnWakeLock.style.background = '#1e222d';
            this.dom.btnWakeLock.style.borderColor = '#2a2e39';
            this.dom.btnWakeLock.style.color = '#787b86';
        }
    }

    toggleModo247() {
        this.modo247 = !this.modo247;
        if (this.modo247) {
            if (this.dom.btnToggle247) {
                this.dom.btnToggle247.innerText = '24/7 Cloud: ON';
                this.dom.btnToggle247.title = 'Modo 24/7 Cloud: Activado (Sincronizado con Servidor Cloud)';
                this.dom.btnToggle247.style.background = 'rgba(8, 153, 129, 0.25)';
                this.dom.btnToggle247.style.borderColor = '#089981';
                this.dom.btnToggle247.style.color = '#089981';
            }
            this.logJournal(`[24/7] Modo 24/7 activado. Conectando con servidor y sincronizando estado...`);

            if (this.worker) {
                this.worker.postMessage({ type: 'START', intervalMs: 3000 });
            }

            if (typeof fetch !== 'undefined') {
                fetch(this.apiUrl('/api/mt5/daemon_control'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'START' })
                }).then(() => {
                    this.sincronizarConServidor();
                }).catch(err => {
                    this.logJournal(`[24/7 Warning] Servidor no respondió: ${err.message}. Operando con emulador local.`);
                });
            }

            if (this.serverPollTimer) clearInterval(this.serverPollTimer);
            this.serverPollTimer = setInterval(() => {
                this.sincronizarConServidor();
            }, 3500);

            this.sincronizarConServidor();
        } else {
            if (this.serverPollTimer) {
                clearInterval(this.serverPollTimer);
                this.serverPollTimer = null;
            }
            if (this.dom.btnToggle247) {
                this.dom.btnToggle247.innerText = '24/7 Cloud: OFF';
                this.dom.btnToggle247.title = 'Modo 24/7 Cloud: Desactivado (Ejecución Local)';
                this.dom.btnToggle247.style.background = 'rgba(56, 136, 255, 0.15)';
                this.dom.btnToggle247.style.borderColor = '#3888ff';
                this.dom.btnToggle247.style.color = '#5b8cff';
            }
            this.logJournal(`[24/7] Modo 24/7 desconectado. Ejecución retornada al cliente local.`);
        }
    }

    async sincronizarConServidor() {
        if (typeof fetch === 'undefined') return;
        try {
            const resp = await fetch(this.apiUrl('/api/mt5/daemon_state'));
            if (!resp.ok) {
                this.serverDisponible = false;
                return;
            }
            const data = await resp.json();
            this.serverDisponible = true;
            if (data && data.account) {
                this.account = Object.assign(this.account, data.account);
                if (Array.isArray(data.openPositions)) this.openPositions = data.openPositions;
                if (Array.isArray(data.closedPositions)) this.closedPositions = data.closedPositions;
                if (Array.isArray(data.equityHistory) && data.equityHistory.length > 0) this.equityHistory = data.equityHistory;
                if (data.assetMatrix) this.assetMatrix = data.assetMatrix;
                if (data.challengeConfig) this.challengeConfig = Object.assign(this.challengeConfig, data.challengeConfig);
                if (data.botsCatalog && typeof data.botsCatalog === 'object') {
                    Object.keys(data.botsCatalog).forEach(k => {
                        if (this.botsCatalog[k]) {
                            Object.assign(this.botsCatalog[k], data.botsCatalog[k]);
                        } else {
                            this.botsCatalog[k] = data.botsCatalog[k];
                        }
                    });
                }
                if (typeof data.isRunning === 'boolean') {
                    this.isRunning = data.isRunning;
                    this.actualizarBotonEjecucion();
                }
                this.actualizarUI();
                if (this.activeTab === 'mt5-tab-matrix') {
                    this.renderizarMatrizMultiActivo();
                } else if (this.activeTab === 'mt5-tab-fleet') {
                    this.renderizarFlotaBots();
                }
            }
        } catch (e) {
            this.serverDisponible = false;
        }
    }

    // =========================================================================
    // MOTOR DE EJECUCIÓN MQL5: ON_TICK & FORWARD TESTING EN TIEMPO REAL
    // =========================================================================
    toggleEjecucionBot() {
        if (this.runnerMode === 'mt5_demo') {
            this.logJournal('[MT5 Demo Live] Los EAs corren en terminal64.exe (PC). Sincronizando estado Demo...');
            this.sincronizarMt5DemoEnVivo();
            this.actualizarBotonEjecucion();
            return;
        }
        const bot = this.botsCatalog[this.selectedBotId];
        if (!bot) return;

        // Alternar el estado habilitado del bot seleccionado en la barra superior
        const nuevoEstado = !(bot.enabled !== false);
        bot.enabled = nuevoEstado;
        this.guardarBotsCustom();
        this.actualizarBadgeFlota();
        if (this.activeTab === 'mt5-tab-fleet') this.renderizarFlotaBots();

        if (nuevoEstado) {
            this.isRunning = true;
            if (this.account.status !== 'ACTIVE') {
                this.reiniciarCuenta(this.challengeConfig.tier);
            }
            this.logJournal(`[BotStarted] Bot '${bot.name}' activado para ejecución.`);
            this.cargarVelasYActualizar();
            this.actualizarVelasFlotaBackground().then(() => {
                if (this.isRunning && this.account.status === 'ACTIVE') {
                    if (this.multiAsset) this.evaluarLogicaMultiActivo();
                    this.evaluarLogicaBot();
                    this.evaluarLogicaFlota();
                }
            }).catch(() => {});

            if (this.multiAsset) {
                this.evaluarLogicaMultiActivo();
            }
            this.evaluarLogicaBot();
            this.evaluarLogicaFlota();

            if (this.worker) {
                this.worker.postMessage({ type: 'START', intervalMs: 2500 });
            }
            this.ensureLocalHeartbeat(true, 2500);

            if (this.modo247 && typeof fetch !== 'undefined') {
                fetch(this.apiUrl('/api/mt5/daemon_control'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'START' })
                }).catch(() => {});
            }
        } else {
            this.logJournal(`[BotPaused] Bot '${bot.name}' pausado.`);
            const hayOtrosActivos = Object.values(this.botsCatalog).some(b => b.enabled !== false);
            if (!hayOtrosActivos) {
                this.isRunning = false;
                if (!this.modo247 && this.worker) {
                    this.worker.postMessage({ type: 'STOP' });
                }
                this.ensureLocalHeartbeat(false);
                if (this.modo247 && typeof fetch !== 'undefined') {
                    fetch(this.apiUrl('/api/mt5/daemon_control'), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'PAUSE' })
                    }).catch(() => {});
                }
            }
        }

        this.actualizarBotonEjecucion();
        this.actualizarLeyendaOHLC();
        this.actualizarUI();
    }

    actualizarBotonEjecucion() {
        if (!this.dom.btnToggleRun) return;
        if (this.runnerMode === 'mt5_demo') {
            this.dom.btnToggleRun.innerHTML = '🔄 Sincronizar Demo';
            this.dom.btnToggleRun.classList.add('primary');
            this.dom.btnToggleRun.classList.remove('secondary');
            this.dom.btnToggleRun.style.background = 'rgba(8, 153, 129, 0.22)';
            this.dom.btnToggleRun.style.color = '#089981';
            this.dom.btnToggleRun.style.borderColor = '#089981';
            return;
        }
        const selectedBot = this.botsCatalog[this.selectedBotId];
        const isBotActive = this.isRunning && selectedBot && (selectedBot.enabled !== false);

        if (isBotActive) {
            this.dom.btnToggleRun.innerHTML = 'Pausar Bot';
            this.dom.btnToggleRun.classList.remove('primary');
            this.dom.btnToggleRun.classList.add('secondary');
            this.dom.btnToggleRun.style.background = 'rgba(242,54,69,0.2)';
            this.dom.btnToggleRun.style.color = '#f23645';
            this.dom.btnToggleRun.style.borderColor = '#f23645';
        } else {
            this.dom.btnToggleRun.innerHTML = 'Activar Bot';
            this.dom.btnToggleRun.classList.add('primary');
            this.dom.btnToggleRun.classList.remove('secondary');
            this.dom.btnToggleRun.style.background = '';
            this.dom.btnToggleRun.style.color = '';
            this.dom.btnToggleRun.style.borderColor = '';
        }
    }

    onTick(liveCandle) {
        if (!liveCandle) return;

        // Reset diario de Equidad a las 00:00 GMT (Regla estricta Prop Firm)
        const candleSec = liveCandle.time > 1e11 ? Math.floor(liveCandle.time / 1000) : liveCandle.time;
        const candleDay = Math.floor(candleSec / 86400);
        const lastDay = Math.floor(this.account.lastDayResetTimestamp / 86400);
        if (candleDay > lastDay) {
            this.account.dayStartEquity = this.account.equity;
            this.account.lastDayResetTimestamp = candleSec;
            this.logJournal(`[DailyReset] Medianoche GMT detectada. Equidad base para pérdida diaria: $${this.account.dayStartEquity.toFixed(2)}`);
        }

        // Actualizar precio de mercado de velas en la serie si estamos en este activo
        if (this.candleSeries && this.currentCandles.length > 0) {
            const last = this.currentCandles[this.currentCandles.length - 1];
            if (last && last.time === liveCandle.time) {
                this.currentCandles[this.currentCandles.length - 1] = liveCandle;
                this.candleSeries.update(liveCandle);
            } else if (last && liveCandle.time > last.time) {
                this.currentCandles.push(liveCandle);
                this.candleSeries.update(liveCandle);
            }
        }

        // Mantener actualizado el búfer multi-activo
        const cSym = liveCandle.symbol || this.symbol;
        if (this.multiAssetCandles[cSym] && this.multiAssetCandles[cSym].length > 0) {
            const lastM = this.multiAssetCandles[cSym][this.multiAssetCandles[cSym].length - 1];
            if (lastM && lastM.time === liveCandle.time) {
                this.multiAssetCandles[cSym][this.multiAssetCandles[cSym].length - 1] = liveCandle;
            } else if (lastM && liveCandle.time > lastM.time) {
                this.multiAssetCandles[cSym].push(liveCandle);
                if (this.multiAssetCandles[cSym].length > 500) this.multiAssetCandles[cSym].shift();
            }
        }

        // 1. Evaluar SL / TP y Trailing Stop de posiciones abiertas
        this.procesarTicksEnPosiciones(liveCandle);

        // 2. Si el bot está activo, evaluar señales de entrada/salida
        if (this.isRunning && this.account.status === 'ACTIVE') {
            this.evaluarLogicaBot();
            this.evaluarLogicaFlota();
        }

        // 3. Evaluar reglas de cumplimiento de cuenta fondeada
        this.evaluarReglasPropFirm();

        // 4. Actualizar visuales y terminal
        this.actualizarUI();
    }

    procesarTicksEnPosiciones(candle) {
        const candleSym = candle.symbol || this.symbol;
        const curPrice = candle.close;
        let floatingSum = 0;

        for (let i = this.openPositions.length - 1; i >= 0; i--) {
            const pos = this.openPositions[i];
            
            // En carteras multi-activo, actualizar la posición solo con ticks de su símbolo correspondiente
            if (pos.symbol && pos.symbol !== candleSym) {
                floatingSum += (pos.profit || 0);
                continue;
            }

            const spec = this.symbolSpecs[pos.symbol] || this.symbolSpecs[this.symbol] || { contractSize: 1, pointVal: 1, spread: 1.0, digits: 2 };

            // Cálculo de PnL en vivo con spread simétrico
            const isBuy = pos.type === 'BUY';
            const halfSpread = (spec.spread || 0) * 0.5;
            const markPrice = isBuy ? (curPrice - halfSpread) : (curPrice + halfSpread);
            pos.currentPrice = parseFloat(markPrice.toFixed(spec.digits));
            const priceDiff = isBuy ? (pos.currentPrice - pos.openPrice) : (pos.openPrice - pos.currentPrice);
            pos.profit = (priceDiff * pos.lots * spec.pointVal) - pos.commission;
            pos.profitPct = (pos.profit / this.account.initialBalance) * 100;
            floatingSum += pos.profit;

            // Verificación de Stop Loss (SL) en tiempo real
            // En trading en vivo, el SL se evalúa contra el precio de mercado actual (markPrice)
            // para evitar que el High/Low histórico previo a la apertura de la orden la liquide falsamente
            if (pos.sl > 0) {
                const hitSL = isBuy ? (markPrice <= pos.sl) : (markPrice >= pos.sl);
                if (hitSL) {
                    this.cerrarPosicion(pos.ticket, pos.sl, 'Stop Loss (SL)');
                    continue;
                }
            }

            // Verificación de Take Profit (TP) en tiempo real
            if (pos.tp > 0) {
                const hitTP = isBuy ? (markPrice >= pos.tp) : (markPrice <= pos.tp);
                if (hitTP) {
                    this.cerrarPosicion(pos.ticket, pos.tp, 'Take Profit (TP)');
                    continue;
                }
            }

            // Verificación de Cierre por Horizonte Temporal (Horizon Exit / maxBars)
            if (pos.maxBars && pos.maxBars > 0) {
                const candleSec = candle.time > 1e11 ? Math.floor(candle.time / 1000) : candle.time;
                const openSec = (pos.openCandleTime || pos.time) > 1e11 ? Math.floor((pos.openCandleTime || pos.time) / 1000) : (pos.openCandleTime || pos.time);
                const tfSec = this.timeframe === '15m' ? 900 : (this.timeframe === '1h' ? 3600 : 900);
                const barsElapsed = Math.floor((candleSec - openSec) / tfSec);
                if (barsElapsed >= pos.maxBars) {
                    this.cerrarPosicion(pos.ticket, markPrice, `Horizon Exit (${pos.maxBars} velas sin resolución)`);
                    continue;
                }
            }

            // Trailing Stop dinámico por bot (Magic Number)
            const bot = Object.values(this.botsCatalog).find(b => b.magic === pos.magic) || this.botsCatalog[this.selectedBotId];
            if (bot && bot.params && bot.params.useTrailing && pos.profit > 0) {
                let trailDist = pos.openPrice * 0.015;
                if (bot.params.trailingPct) {
                    trailDist = pos.openPrice * (bot.params.trailingPct / 100);
                } else if (bot.params.trailingAtrMult) {
                    const symCandles = this.multiAssetCandles[pos.symbol] || (this.symbol === pos.symbol ? this.currentCandles : null);
                    const atrVal = this.calcularATR(symCandles, bot.params.atrPeriod || 14);
                    if (Number.isFinite(atrVal) && atrVal > 0) {
                        trailDist = atrVal * bot.params.trailingAtrMult;
                    }
                }
                if (isBuy) {
                    const newSL = pos.currentPrice - trailDist;
                    if (newSL > (pos.sl || 0) && newSL > pos.openPrice) {
                        pos.sl = parseFloat(newSL.toFixed(spec.digits));
                        this.logJournal(`[TrailingStop] Ticket #${pos.ticket} (${bot.name}) SL ajustado a ${pos.sl}`);
                    }
                } else {
                    const newSL = pos.currentPrice + trailDist;
                    if ((pos.sl === 0 || newSL < pos.sl) && newSL < pos.openPrice) {
                        pos.sl = parseFloat(newSL.toFixed(spec.digits));
                        this.logJournal(`[TrailingStop] Ticket #${pos.ticket} (${bot.name}) SL ajustado a ${pos.sl}`);
                    }
                }
            }
        }

        this.account.floatingPnL = floatingSum;
        this.account.equity = this.account.balance + floatingSum;
        this.account.peakEquity = Math.max(this.account.peakEquity, this.account.equity);
        this.account.freeMargin = this.account.equity - this.account.margin;
        this.account.marginLevel = this.account.margin > 0 ? (this.account.equity / this.account.margin) * 100 : 0;

        // Registrar punto en la curva de capital si hay operaciones activas
        if (this.openPositions.length > 0) {
            const lastPoint = this.equityHistory[this.equityHistory.length - 1];
            const nowSec = Math.floor(Date.now() / 1000);
            if (!lastPoint || Math.abs(lastPoint.equity - this.account.equity) >= 1 || (nowSec - lastPoint.time >= 5)) {
                this.equityHistory.push({
                    time: nowSec,
                    balance: this.account.balance,
                    equity: this.account.equity
                });
                if (this.equityHistory.length > 1000) this.equityHistory.shift();
            }
        }
    }

    evaluarLogicaBot() {
        const bot = this.botsCatalog[this.selectedBotId];
        if (!bot || bot.enabled === false) return; // Si el bot está pausado / deshabilitado (OFF), NO opera

        const botMagic = bot.magic || this.magicNumber;
        const isThisBotPos = (p) => bot.id === 'port_v22_2assets' ? (p.magic >= 920000 && p.magic <= 920003) : (p.magic === botMagic);
        const botOpenCount = this.openPositions.filter(isThisBotPos).length;
        const maxConcurrent = (bot && bot.params && bot.params.maxConcurrent) || (bot.multiAsset ? 4 : 2);
        if (botOpenCount >= maxConcurrent || this.openPositions.length >= 12) return;

        const stratType = bot.strategyType || bot.id;

        // 0A. Portafolio Cuantitativo Institucional V22 (M15 - EURUSD & XAUUSD - 4 Patrones)
        if (stratType === 'quant_portfolio_v22' || bot.id === 'port_v22_2assets') {
            QUANT_PORTFOLIO_V22_PATTERNS.forEach((pattern, patIdx) => {
                const sym = pattern.symbol;
                if (this.openPositions.some(p => p.magic === pattern.magic)) return;
                const portOpen = this.openPositions.filter(p => p.magic >= 920000 && p.magic < 920004);
                if (portOpen.length >= (bot.params.maxConcurrent || 4)) return;

                let candles = this.multiAssetCandles[sym] || (this.symbol === sym ? this.currentCandles : null);
                if (!candles || candles.length < 35) {
                    candles = this.generarVelasFallback(sym, 200);
                    this.multiAssetCandles[sym] = candles;
                }
                const curBar = candles[candles.length - 1];
                if (!this.puedeOperar(pattern.magic, sym, curBar.time)) return;

                const scaler = QUANT_PORTFOLIO_V22_SCALERS[sym];
                const matchRes = this.evaluarPatronQuantPortfolio(candles, pattern, scaler);
                if (matchRes && matchRes.match) {
                    if (candles._isSyntheticFallback) {
                        this._avisarVelasSinteticas(sym);
                        return;
                    }
                    const curPrice = candles[candles.length - 1].close;
                    const isBuy = matchRes.direction === 'BUY';
                    const slPrice = isBuy ? (curPrice - matchRes.atr * matchRes.slMult) : (curPrice + matchRes.atr * matchRes.slMult);
                    const tpPrice = isBuy ? (curPrice + matchRes.atr * matchRes.tpMult) : (curPrice - matchRes.atr * matchRes.tpMult);
                    const lots = this.calcularLotajeParaBotYPonderacion(bot, sym, curPrice, slPrice, pattern.weight);
                    const comment = `P#${patIdx + 1} ID:${pattern.id} [${sym}]`;
                    this.orderSend(sym, matchRes.direction, lots, curPrice, slPrice, tpPrice, comment, pattern.magic, bot.name, pattern.max_bars);
                    this.logJournal(`[PORTFOLIO SIGNAL] ${sym} P#${patIdx + 1} (${matchRes.direction}) detectado! Dist: ${matchRes.distance.toFixed(4)} <= ${pattern.tolerance}`);
                }
            });
            return;
        }

        // 0B. Portafolio Multi-Estrategia H1 (XAUUSD + BTC-USD + ETH-USD + SOL-USD)
        if (stratType === 'quant_portfolio_h1' || bot.id === 'port_v22_2s' || bot.id === 'port_v21_btc_quad') {
            const symbols = (Array.isArray(bot.symbols) && bot.symbols.length > 0) ? bot.symbols : ['XAUUSD', 'BTC-USD'];
            symbols.forEach(sym => {
                if (this.openPositions.some(p => p.symbol === sym && p.magic === bot.magic)) return;
                let candles = this.multiAssetCandles[sym] || (this.symbol === sym ? this.currentCandles : null);
                if (!candles || candles.length < 30) {
                    candles = this.generarVelasFallback(sym, 200);
                    this.multiAssetCandles[sym] = candles;
                }

                const curBar = candles[candles.length - 1];
                const lastBar = candles[candles.length - 2];
                if (!this.puedeOperar(bot.magic, sym, curBar.time)) return;
                const curPrice = curBar.close;
                const atr = this.calcularATR(candles, 14);
                let signal = null, slPrice = 0, tpPrice = 0;

                const lookback = candles.slice(-25, -1);
                const shortLookback = candles.slice(-7, -1);
                if (lookback.length >= 24 && shortLookback.length >= 6) {
                    const maxH = Math.max(...lookback.map(c => c.high));
                    const minL = Math.min(...lookback.map(c => c.low));
                    const shortMaxH = Math.max(...shortLookback.map(c => c.high));
                    const shortMinL = Math.min(...shortLookback.map(c => c.low));
                    const emaFast = this.calcularEMA(candles, 21);

                    if (sym === 'XAUUSD') {
                        if ((curBar.high >= maxH || (curBar.close >= shortMaxH && curPrice > emaFast)) && curBar.close > lastBar.close) {
                            signal = 'BUY';
                            slPrice = curPrice - (atr * 1.5);
                            tpPrice = curPrice + (atr * 3.0);
                        } else if ((curBar.low <= minL || (curBar.close <= shortMinL && curPrice < emaFast)) && curBar.close < lastBar.close) {
                            signal = 'SELL';
                            slPrice = curPrice + (atr * 1.5);
                            tpPrice = curPrice - (atr * 3.0);
                        }
                    } else {
                        const emaVal = this.calcularEMA(candles, 50);
                        if (curPrice > emaVal && (curBar.high >= maxH || (curBar.close >= shortMaxH && curBar.close > lastBar.close))) {
                            signal = 'BUY';
                            slPrice = curPrice - (atr * 1.25);
                            tpPrice = curPrice + (atr * 3.2);
                        } else if (curPrice < emaVal && (curBar.low <= minL || (curBar.close <= shortMinL && curBar.close < lastBar.close))) {
                            signal = 'SELL';
                            slPrice = curPrice + (atr * 1.25);
                            tpPrice = curPrice - (atr * 3.2);
                        }
                    }
                }

                if (signal) {
                    if (candles._isSyntheticFallback) {
                        this._avisarVelasSinteticas(sym);
                        return;
                    }
                    const curBarTime = curBar.time;
                    if (!this.puedeOperar(bot.magic, sym, curBarTime)) return;
                    const weight = 1 / Math.max(1, symbols.length);
                    const lots = this.calcularLotajeParaBotYPonderacion(bot, sym, curPrice, slPrice, weight);
                    const ticket = this.orderSend(sym, signal, lots, curPrice, slPrice, tpPrice, `[H1 Alpha] ${sym}`, bot.magic, bot.name, 24);
                    if (ticket) {
                        this.registrarOperacion(bot.magic, sym, curBarTime);
                    }
                }
            });
            return;
        }

        let candles = this.currentCandles;
        if (!candles || candles.length < 30) {
            candles = this.multiAssetCandles[this.symbol] || this.generarVelasFallback(this.symbol, 200);
            this.currentCandles = candles;
        }

        if (this.openPositions.some(p => p.symbol === this.symbol && p.magic === botMagic)) return;

        const lastBar = candles[candles.length - 2];
        const curBar = candles[candles.length - 1];
        const curPrice = curBar.close;

        let signal = null; // 'BUY' o 'SELL'
        let slPrice = 0;
        let tpPrice = 0;

        // 1. Donchian Breakout (Gold Rush, EURUSD VCP o Custom)
        if (stratType === 'donchian_breakout' || bot.id === 'gold_rush' || bot.id === 'eurusd_vcp') {
            const period = bot.params.donchianPeriod || (bot.id === 'eurusd_vcp' ? 10 : 51);
            const lookback = candles.slice(-period - 1, -1);
            const fastLookback = candles.slice(-Math.min(period, 8) - 1, -1);
            if (lookback.length >= Math.min(period, 10) && fastLookback.length >= 5) {
                const maxHigh = Math.max(...lookback.map(c => c.high));
                const minLow = Math.min(...lookback.map(c => c.low));
                const fastHigh = Math.max(...fastLookback.map(c => c.high));
                const fastLow = Math.min(...fastLookback.map(c => c.low));
                const emaTrend = this.calcularEMA(candles, 21);
                const atr = this.calcularATR(candles, bot.params.atrPeriod || 14);
                const slMult = bot.params.slAtrMult || 1.5;
                const tpMult = bot.params.tpAtrMult || 3.0;

                if ((curBar.high >= maxHigh || (curBar.close >= fastHigh && curPrice > emaTrend)) && curBar.close > lastBar.close) {
                    signal = 'BUY';
                    slPrice = curPrice - (atr * slMult);
                    tpPrice = curPrice + (atr * tpMult);
                } else if ((curBar.low <= minLow || (curBar.close <= fastLow && curPrice < emaTrend)) && curBar.close < lastBar.close) {
                    signal = 'SELL';
                    slPrice = curPrice + (atr * slMult);
                    tpPrice = curPrice - (atr * tpMult);
                }
            }
        }

        // 2. Bitcoin VCP Breakout & Expansion (BTC-USD o VCP Squeeze)
        else if (stratType === 'vcp_squeeze' || bot.id === 'btc_vcp') {
            const emaPeriod = bot.params.emaPeriod || 200;
            const emaVal = this.calcularEMA(candles, Math.min(emaPeriod, candles.length - 5));
            const atr = this.calcularATR(candles, bot.params.atrPeriod || 14);
            const period = bot.params.donchianPeriod || 24;
            const lookback = candles.slice(-period - 1, -1);
            const fastLookback = candles.slice(-8, -1);

            if (lookback.length >= Math.min(period, 10) && fastLookback.length >= 5) {
                const maxH = Math.max(...lookback.map(c => c.high));
                const minL = Math.min(...lookback.map(c => c.low));
                const fastH = Math.max(...fastLookback.map(c => c.high));
                const fastL = Math.min(...fastLookback.map(c => c.low));
                const slMult = bot.params.slAtrMult || 1.25;
                const tpMult = bot.params.tpAtrMult || 3.2;

                if (curPrice > emaVal && (curBar.high >= maxH || (curBar.close >= fastH && curBar.close > lastBar.close))) {
                    signal = 'BUY';
                    slPrice = curPrice - (atr * slMult);
                    tpPrice = curPrice + (atr * tpMult);
                } else if (curPrice < emaVal && (curBar.low <= minL || (curBar.close <= fastL && curBar.close < lastBar.close))) {
                    signal = 'SELL';
                    slPrice = curPrice + (atr * slMult);
                    tpPrice = curPrice - (atr * tpMult);
                }
            }
        }

        // 3. Cruce EMA Tendencial
        else if (stratType === 'ema_cross' || bot.id === 'cruce_ema') {
            const fastP = bot.params.fastPeriod || 20;
            const slowP = bot.params.slowPeriod || 50;
            const emaFastPrev = this.calcularEMAPrecisa(candles.slice(0, -1), fastP);
            const emaSlowPrev = this.calcularEMAPrecisa(candles.slice(0, -1), slowP);
            const emaFastCur = this.calcularEMAPrecisa(candles, fastP);
            const emaSlowCur = this.calcularEMAPrecisa(candles, slowP);
            const atr = this.calcularATR(candles, bot.params.atrPeriod || 14);
            const slMult = bot.params.slAtrMult || 2.0;
            const tpMult = bot.params.tpAtrMult || 4.0;

            if ((emaFastPrev <= emaSlowPrev && emaFastCur > emaSlowCur) || (emaFastCur > emaSlowCur && curBar.close > lastBar.high && curBar.close > emaFastCur)) {
                signal = 'BUY';
                slPrice = curPrice - (atr * slMult);
                tpPrice = curPrice + (atr * tpMult);
            } else if ((emaFastPrev >= emaSlowPrev && emaFastCur < emaSlowCur) || (emaFastCur < emaSlowCur && curBar.close < lastBar.low && curBar.close < emaFastCur)) {
                signal = 'SELL';
                slPrice = curPrice + (atr * slMult);
                tpPrice = curPrice - (atr * tpMult);
            }
        }

        // 4. Squeeze Momentum Breakout
        else if (stratType === 'sqz_momentum' || bot.id === 'sqz_momentum') {
            const len = bot.params.bbLength || 20;
            const atr = this.calcularATR(candles, 14);
            const ema = this.calcularEMA(candles, len);
            const slPct = (bot.params.slPct || 2.0) / 100;
            const tpPct = (bot.params.tpPct || 4.5) / 100;

            if ((curBar.close > lastBar.high || (curBar.high >= lastBar.high && curBar.close > lastBar.close)) && curBar.close > ema) {
                signal = 'BUY';
                slPrice = curPrice * (1 - slPct);
                tpPrice = curPrice * (1 + tpPct);
            } else if ((curBar.close < lastBar.low || (curBar.low <= lastBar.low && curBar.close < lastBar.close)) && curBar.close < ema) {
                signal = 'SELL';
                slPrice = curPrice * (1 + slPct);
                tpPrice = curPrice * (1 - tpPct);
            }
        }

        // 5. Fallback genérico para bot personalizado
        else {
            const atr = this.calcularATR(candles, 14);
            const period = bot.params.donchianPeriod || bot.params.period || 20;
            const lookback = candles.slice(-period - 1, -1);
            const fastLookback = candles.slice(-8, -1);
            if (lookback.length >= Math.min(period, 10) && fastLookback.length >= 5) {
                const maxHigh = Math.max(...lookback.map(c => c.high));
                const minLow = Math.min(...lookback.map(c => c.low));
                const fastH = Math.max(...fastLookback.map(c => c.high));
                const fastL = Math.min(...fastLookback.map(c => c.low));
                if (curBar.close > maxHigh || (curBar.close >= fastH && curBar.close > lastBar.close)) {
                    signal = 'BUY';
                    slPrice = curPrice - (atr * 1.5);
                    tpPrice = curPrice + (atr * 3.0);
                } else if (curBar.close < minLow || (curBar.close <= fastL && curBar.close < lastBar.close)) {
                    signal = 'SELL';
                    slPrice = curPrice + (atr * 1.5);
                    tpPrice = curPrice - (atr * 3.0);
                }
            }
        }

        // Si hay señal válida, ejecutar OrderSend virtual de MT5 respetando el filtro de vela, velas reales y cooldown
        if (signal) {
            if (candles._isSyntheticFallback) {
                this._avisarVelasSinteticas(this.symbol);
                return;
            }
            if (this.puedeOperar(botMagic, this.symbol, curBar.time)) {
                const lots = this.calcularLotajeSeguro(curPrice, slPrice);
                this.orderSend(this.symbol, signal, lots, curPrice, slPrice, tpPrice, `[${bot.name || bot.id}] Signal`, botMagic, bot.name);
            }
        }
    }

    calcularLotajeSeguro(entryPrice, slPrice) {
        if (this.account.balance <= 0 || this.account.equity <= 0) return 0;
        const spec = this.symbolSpecs[this.symbol] || { contractSize: 1, pointVal: 1, digits: 2 };

        if (this.challengeConfig.riskMode === 'LOTS') {
            const fixedLots = Math.max(0.01, parseFloat(this.challengeConfig.riskValue) || 0.10);
            return Math.min(50.0, Math.round(fixedLots * 100) / 100);
        }

        // Modo Porcentaje (%)
        const riskUSD = (this.challengeConfig.riskValue / 100) * this.account.balance;
        const slDist = Math.abs(entryPrice - slPrice);

        if (slDist <= 0) return 0.10;

        let lots = riskUSD / (slDist * spec.pointVal);
        lots = Math.max(0.01, Math.min(20.0, Math.round(lots * 100) / 100));
        return lots;
    }

    ejecutarOrdenManual(tipo) {
        if (this.runnerMode === 'mt5_demo' || (this.modo247 && typeof fetch !== 'undefined')) {
            return this.ejecutarOrdenManualEnSimbolo(this.symbol, tipo);
        }
        if (this.account.status === 'VIOLATED') {
            alert("No es posible operar: La cuenta ha sido reprobada por exceder los límites de riesgo del Prop Firm.");
            return;
        }

        const candles = this.currentCandles;
        if (!candles || candles.length === 0) {
            alert("No hay datos de velas cargados en el gráfico para ejecutar la orden.");
            return;
        }

        const curPrice = candles[candles.length - 1].close;
        const atr = this.calcularATR(candles, 14);
        const isBuy = tipo === 'BUY';
        const slPrice = isBuy ? (curPrice - (atr * 1.5)) : (curPrice + (atr * 1.5));
        const tpPrice = isBuy ? (curPrice + (atr * 3.0)) : (curPrice - (atr * 3.0));

        const lots = this.calcularLotajeSeguro(curPrice, slPrice);
        const ticket = this.orderSend(this.symbol, tipo, lots, curPrice, slPrice, tpPrice, 'Manual Discretionary');
        if (ticket) {
            this.logJournal(`[ManualTrade] Orden #${ticket} ${tipo} ${lots} lotes abierta manualmente en ${this.symbol}.`);
        }
    }

    calcularLotajeSeguroParaSimbolo(symbol, entryPrice, slPrice) {
        if (this.account.balance <= 0 || this.account.equity <= 0) return 0;
        const spec = this.symbolSpecs[symbol] || { contractSize: 1, pointVal: 1, digits: 2 };

        if (this.challengeConfig.riskMode === 'LOTS') {
            const fixedLots = Math.max(0.01, parseFloat(this.challengeConfig.riskValue) || 0.10);
            return Math.min(50.0, Math.round(fixedLots * 100) / 100);
        }

        const count = (this.basketSymbols && this.basketSymbols.length > 0) ? this.basketSymbols.length : 1;
        const riskPct = (this.challengeConfig.riskValue || 1.0) / count;
        const riskUSD = (riskPct / 100) * this.account.balance;
        const slDist = Math.abs(entryPrice - slPrice);

        if (slDist <= 0) return 0.10;

        let lots = riskUSD / (slDist * spec.pointVal);
        lots = Math.max(0.01, Math.min(20.0, Math.round(lots * 100) / 100));
        return lots;
    }

    evaluarLogicaMultiActivo() {
        const bot = this.botsCatalog[this.selectedBotId];
        const symbols = this.basketSymbols || ['BTC-USD', 'ETH-USD', 'SOL-USD', 'XAUUSD', 'EURUSD'];
        
        symbols.forEach(sym => {
            let candles = this.multiAssetCandles[sym];
            if (!candles || candles.length < 30) {
                candles = this.generarVelasFallback(sym, 100);
                this.multiAssetCandles[sym] = candles;
            } else {
                const last = candles[candles.length - 1];
                const liveP = (window.QuantVisorLivePrices && window.QuantVisorLivePrices[sym]) || null;
                if (liveP && liveP > 0) {
                    const spec = this.symbolSpecs[sym] || { digits: 2 };
                    last.close = parseFloat(liveP.toFixed(spec.digits));
                    last.high = Math.max(last.high, last.close);
                    last.low = Math.min(last.low, last.close);
                }
            }

            const curBar = candles[candles.length - 1];
            const lastBar = candles[candles.length - 2];
            const curPrice = curBar.close;
            const atr = this.calcularATR(candles, 14);

            const period = (bot && bot.params && bot.params.donchianPeriod) ? bot.params.donchianPeriod : 20;
            const lookback = candles.slice(-period - 1, -1);
            let signal = 'NEUTRAL';
            let slPrice = 0;
            let tpPrice = 0;

            if (bot && (bot.strategyType === 'quant_portfolio_v22' || bot.id === 'port_v22_2assets')) {
                const patternsForSym = QUANT_PORTFOLIO_V22_PATTERNS.filter(p => p.symbol === sym);
                for (const pat of patternsForSym) {
                    const scaler = QUANT_PORTFOLIO_V22_SCALERS[sym];
                    const matchRes = this.evaluarPatronQuantPortfolio(candles, pat, scaler);
                    if (matchRes && matchRes.match) {
                        signal = `${matchRes.direction} (P#${pat.id})`;
                        break;
                    }
                }
            } else if (lookback.length >= period) {
                const maxHigh = Math.max(...lookback.map(c => c.high));
                const minLow = Math.min(...lookback.map(c => c.low));
                const slAtrMult = (bot && bot.params && bot.params.slAtrMult) || 1.5;
                const tpAtrMult = (bot && bot.params && bot.params.tpAtrMult) || 3.0;

                if (curBar.high >= maxHigh && curBar.close > lastBar.close) {
                    signal = 'BUY';
                    slPrice = curPrice - (atr * slAtrMult);
                    tpPrice = curPrice + (atr * tpAtrMult);
                } else if (curBar.low <= minLow && curBar.close < lastBar.close) {
                    signal = 'SELL';
                    slPrice = curPrice + (atr * slAtrMult);
                    tpPrice = curPrice - (atr * tpAtrMult);
                }
            }

            const openPosForSym = this.openPositions.filter(p => p.symbol === sym);
            const openOrdersCount = openPosForSym.length;
            const floatingPnL = openPosForSym.reduce((acc, p) => acc + (p.profit || 0), 0);

            this.assetMatrix[sym] = {
                symbol: sym,
                price: curPrice,
                atr: atr,
                signal: signal,
                openOrdersCount: openOrdersCount,
                floatingPnL: floatingPnL,
                lastUpdate: Date.now()
            };

            // Ejecutar orden si el bot genérico está corriendo en local sobre velas reales (no en 24/7 cloud ni velas sintéticas)
            if (this.isRunning && this.account.status === 'ACTIVE' && !this.modo247 && this.runnerMode !== 'mt5_demo' && !candles._isSyntheticFallback && bot && bot.strategyType !== 'quant_portfolio_v22' && bot.strategyType !== 'quant_portfolio_h1') {
                const botMagic = bot.magic || 8801;
                const canTrade = this.puedeOperar(botMagic, sym, curBar.time);
                if (canTrade && openOrdersCount === 0 && this.openPositions.length < 5 && signal !== 'NEUTRAL') {
                    const lots = this.calcularLotajeSeguroParaSimbolo(sym, curPrice, slPrice);
                    this.orderSend(sym, signal, lots, curPrice, slPrice, tpPrice, `[MultiAsset ${sym}] Signal`, botMagic, bot.name);
                }
            } else if (candles._isSyntheticFallback && this.isRunning && signal !== 'NEUTRAL') {
                this._avisarVelasSinteticas(sym);
            }
        });

        if (this.dom && this.dom.matrixCount) {
            this.dom.matrixCount.innerText = `${symbols.length} activos`;
        }

        if (this.activeTab === 'mt5-tab-matrix') {
            this.renderizarMatrizMultiActivo();
        }
    }

    async ejecutarOrdenManualEnSimbolo(sym, tipo) {
        if (this.runnerMode === 'mt5_demo' && typeof fetch !== 'undefined') {
            if (this.realAccountBlocked) {
                if (typeof alert !== 'undefined') alert('🔒 Bloqueado: MetaTrader 5 está en cuenta REAL. Cambia a cuenta DEMO.');
                return;
            }
            try {
                const lots = this.challengeConfig.riskMode === 'LOTS'
                    ? Math.max(0.01, parseFloat(this.challengeConfig.riskValue) || 0.01)
                    : 0.01;
                const resp = await fetch(this.apiUrl('/api/mt5_live/manual_order'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        symbol: sym,
                        type: tipo,
                        lots: lots,
                        magic: this.magicNumber || 8801,
                        comment: 'QuantVisor Demo'
                    })
                });
                const resData = await resp.json().catch(() => ({}));
                if (resp.ok && resData.success) {
                    this.logJournal(`[MT5 Demo Manual] Orden #${resData.ticket} ${tipo} ${lots} lotes en ${resData.symbol || sym}.`);
                    await this.sincronizarMt5DemoEnVivo();
                } else {
                    if (typeof alert !== 'undefined') alert(`⚠️ MT5 Demo rechazó la orden: ${resData.message || resData.comment || resData.error || resp.status}`);
                }
            } catch (err) {
                if (typeof alert !== 'undefined') alert(`Error comunicando con MT5 Demo Bridge: ${err.message}`);
            }
            return;
        }

        if (this.account.status === 'VIOLATED') {
            if (typeof alert !== 'undefined') alert("No es posible operar: La cuenta ha sido reprobada por exceder los límites de riesgo del Prop Firm.");
            return;
        }

        if (this.modo247 && typeof fetch !== 'undefined') {
            try {
                const curPrice = this.assetMatrix[sym]?.price || (this.multiAssetCandles[sym]?.slice(-1)[0]?.close || (this.currentCandles?.slice(-1)[0]?.close || 100));
                const atr = this.assetMatrix[sym]?.atr || 10;
                const isBuy = tipo === 'BUY';
                const sl = isBuy ? (curPrice - atr * 1.5) : (curPrice + atr * 1.5);
                const tp = isBuy ? (curPrice + atr * 3.0) : (curPrice - atr * 3.0);
                const lots = this.calcularLotajeSeguroParaSimbolo(sym, curPrice, sl);

                const resp = await fetch(this.apiUrl('/api/mt5/manual_order'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        symbol: sym,
                        type: tipo,
                        lots: lots,
                        price: curPrice,
                        sl: sl,
                        tp: tp
                    })
                });
                const resData = await resp.json();
                if (resData.success) {
                    this.logJournal(`[24/7 ManualTrade] Orden #${resData.ticket} ${tipo} ${lots} lotes enviada al daemon para ${sym}.`);
                    this.sincronizarConServidor();
                } else {
                    if (typeof alert !== 'undefined') alert(`Error abriendo orden: ${resData.error}`);
                }
            } catch (err) {
                if (typeof alert !== 'undefined') alert(`Error comunicando con servidor 24/7: ${err.message}`);
            }
            return;
        }

        // Operativa local
        let candles = this.multiAssetCandles[sym] || (this.symbol === sym ? this.currentCandles : null);
        if (!candles || candles.length === 0) {
            candles = this.generarVelasFallback(sym, 100);
            this.multiAssetCandles[sym] = candles;
        }

        const curPrice = candles[candles.length - 1].close;
        const atr = this.calcularATR(candles, 14);
        const isBuy = tipo === 'BUY';
        const slPrice = isBuy ? (curPrice - (atr * 1.5)) : (curPrice + (atr * 1.5));
        const tpPrice = isBuy ? (curPrice + (atr * 3.0)) : (curPrice - (atr * 3.0));

        const lots = this.calcularLotajeSeguroParaSimbolo(sym, curPrice, slPrice);
        const ticket = this.orderSend(sym, tipo, lots, curPrice, slPrice, tpPrice, `Manual Matrix ${sym}`);
        if (ticket) {
            this.logJournal(`[ManualTrade] Orden #${ticket} ${tipo} ${lots} lotes abierta manualmente en ${sym}.`);
            this.evaluarLogicaMultiActivo();
        }
    }

    // =========================================================================
    // MQL5 API VIRTUAL: OrderSend, PositionClose, OrderModify
    // =========================================================================
    orderSend(symbol, type, lots, price, sl, tp, comment = '', magic = null, botName = null, maxBars = 0) {
        const spec = this.symbolSpecs[symbol] || { contractSize: 1, pointVal: 1, spread: 1.0, digits: 2 };
        const isBuy = type === 'BUY';
        const spreadOffset = isBuy ? (spec.spread * 0.5) : (-spec.spread * 0.5);
        const execPrice = parseFloat((price + spreadOffset).toFixed(spec.digits));

        // Guardia direccional: SL y TP deben estar del lado correcto de la entrada
        const slBad = sl > 0 && (isBuy ? sl >= execPrice : sl <= execPrice);
        const tpBad = tp > 0 && (isBuy ? tp <= execPrice : tp >= execPrice);
        if (slBad || tpBad || !Number.isFinite(execPrice) || !(lots > 0)) {
            this.logJournal(`[OrderSend REJECTED] Niveles inválidos para ${type} ${symbol} @ ${execPrice} | SL: ${sl} TP: ${tp} | Lotes: ${lots}`);
            return null;
        }

        // Margen requerido: (Lotes * ContractSize * Precio) / Leverage
        const requiredMargin = (lots * spec.contractSize * execPrice) / this.challengeConfig.leverage;

        if (requiredMargin > this.account.freeMargin) {
            this.logJournal(`[OrderSend REJECTED] Margen insuficiente. Requerido: $${requiredMargin.toFixed(2)}, Libre: $${this.account.freeMargin.toFixed(2)}`);
            return null;
        }

        const ticket = this.nextTicket++;
        const commission = lots * (spec.commPerLot || 5.0);
        const effectiveMagic = magic !== null && magic !== undefined ? magic : (this.magicNumber || 8801);
        const effectiveBotName = botName || this.botsCatalog[this.selectedBotId]?.name || 'EA Bot';

        const position = {
            ticket: ticket,
            time: Math.floor(Date.now() / 1000),
            openCandleTime: Math.floor(Date.now() / 1000),
            symbol: symbol,
            type: type,
            lots: lots,
            openPrice: execPrice,
            currentPrice: execPrice,
            sl: parseFloat((sl || 0).toFixed(spec.digits)),
            tp: parseFloat((tp || 0).toFixed(spec.digits)),
            profit: -commission,
            commission: commission,
            swap: 0,
            comment: comment,
            magic: effectiveMagic,
            botName: effectiveBotName,
            maxBars: maxBars || 0
        };

        this.openPositions.push(position);
        this.account.margin += requiredMargin;
        this.account.freeMargin = this.account.equity - this.account.margin;

        // Registrar tiempo de barra para evitar re-entradas en la misma vela (1 operación por barra)
        const symCandles = this.multiAssetCandles[symbol] || (this.symbol === symbol ? this.currentCandles : null);
        const lastCandle = (symCandles && symCandles.length > 0) ? symCandles[symCandles.length - 1] : null;
        if (lastCandle && lastCandle.time) {
            this.registrarOperacion(effectiveMagic, symbol, lastCandle.time);
        }

        this.logJournal(`[OrderSend SUCCESS] Ticket #${ticket} [Magic #${effectiveMagic} | ${effectiveBotName}] ${type} ${lots.toFixed(2)} lots ${symbol} @ ${execPrice.toFixed(spec.digits)} | SL: ${position.sl} TP: ${position.tp}`);
        
        this.actualizarLineasPosiciones();
        this.actualizarUI();
        return ticket;
    }

    cerrarPosicion(ticket, closePrice, exitReason = 'Manual') {
        if (this.runnerMode === 'mt5_demo' && typeof fetch !== 'undefined') {
            if (this.realAccountBlocked) {
                if (typeof alert !== 'undefined') alert('🔒 Bloqueado: MetaTrader 5 está conectado a una cuenta REAL.');
                return false;
            }
            fetch(this.apiUrl('/api/mt5_live/close_position'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ticket: Number(ticket) })
            }).then(async (resp) => {
                const res = await resp.json().catch(() => ({}));
                if (resp.ok && res.success) {
                    this.logJournal(`[MT5 Demo Close] Ticket #${ticket} cerrado correctamente.`);
                } else {
                    this.logJournal(`[MT5 Demo Close Error] Ticket #${ticket}: ${res.message || res.comment || res.error || resp.status}`);
                }
                this.sincronizarMt5DemoEnVivo();
            }).catch((err) => {
                this.logJournal(`[MT5 Demo Close Error] Ticket #${ticket}: ${err.message}`);
            });
            return true;
        }

        const idx = this.openPositions.findIndex(p => p.ticket === ticket);
        if (idx === -1) return false;

        const pos = this.openPositions[idx];
        const spec = this.symbolSpecs[pos.symbol] || { contractSize: 1, pointVal: 1, digits: 2 };
        const isBuy = pos.type === 'BUY';
        const finalPrice = closePrice || pos.currentPrice;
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
            magic: pos.magic || 8801,
            botName: pos.botName || 'EA Bot'
        };

        this.closedPositions.unshift(closedRecord);
        this.openPositions.splice(idx, 1);

        // Activar Cooldown tras cierre para enfriar el activo y evitar sobre-operativa inmediata
        if (!this.tradeCooldowns) this.tradeCooldowns = {};
        const tradeKey = `${pos.magic}_${pos.symbol}`;
        const isSL = exitReason && (exitReason.includes('Stop Loss') || exitReason.includes('SL'));
        // 90s tras Stop Loss (enfriamiento anti-venganza), 30s tras Take Profit / Cierre regular
        this.tradeCooldowns[tradeKey] = Date.now() + (isSL ? 90000 : 30000);

        // Liberar margen y actualizar balance
        const freedMargin = (pos.lots * spec.contractSize * pos.openPrice) / this.challengeConfig.leverage;
        this.account.balance += netProfit;
        this.account.margin = Math.max(0, this.account.margin - freedMargin);
        this.account.equity = this.account.balance + this.openPositions.reduce((acc, p) => acc + p.profit, 0);
        this.account.freeMargin = this.account.equity - this.account.margin;

        // Registrar punto en la curva de capital y guardar estado
        this.equityHistory.push({
            time: Math.floor(Date.now() / 1000),
            balance: this.account.balance,
            equity: this.account.equity
        });
        if (this.equityHistory.length > 1000) this.equityHistory.shift();
        this.guardarEstadoPersistente();

        this.logJournal(`[OrderClose] Ticket #${ticket} cerrado a ${finalPrice.toFixed(this.getPriceDigits(pos.symbol))} | PnL: ${netProfit >= 0 ? '+' : ''}$${netProfit.toFixed(2)} [${exitReason}]`);

        this.actualizarLineasPosiciones();
        this.actualizarUI();

        if (this.modo247 && typeof fetch !== 'undefined') {
            fetch(this.apiUrl('/api/mt5/close_order'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ticket: Number(ticket) })
            }).then(() => {
                this.sincronizarConServidor();
            }).catch(() => {});
        }
        return true;
    }

    cerrarTodasLasPosiciones(motivo = 'Pánico') {
        if (this.runnerMode === 'mt5_demo' && typeof fetch !== 'undefined') {
            if (this.realAccountBlocked) {
                if (typeof alert !== 'undefined') alert('🔒 Bloqueado: MetaTrader 5 está conectado a una cuenta REAL.');
                return;
            }
            fetch(this.apiUrl('/api/mt5_live/panic_close'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason: motivo })
            }).then(async (resp) => {
                const res = await resp.json().catch(() => ({}));
                this.logJournal(`[MT5 Demo Panic] Cierre masivo ejecutado: ${res.closed || 0} cerradas, ${res.failed || 0} fallidas.`);
                this.sincronizarMt5DemoEnVivo();
            }).catch((err) => {
                this.logJournal(`[MT5 Demo Panic Error] ${err.message}`);
            });
            return;
        }

        const copy = [...this.openPositions];
        const prevModo = this.modo247;
        // Evitar N llamadas individuales cuando 24/7 Cloud está activo; se envía un único PANIC atómico
        if (prevModo) this.modo247 = false;
        copy.forEach(pos => {
            this.cerrarPosicion(pos.ticket, pos.currentPrice, motivo);
        });
        if (prevModo) this.modo247 = true;

        this.logJournal(`[PanicClose] Todas las posiciones han sido cerradas. Motivo: ${motivo}`);
        if (this.modo247 && typeof fetch !== 'undefined') {
            fetch(this.apiUrl('/api/mt5/daemon_control'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'PANIC' })
            }).then(() => {
                this.sincronizarConServidor();
            }).catch(() => {});
        }
    }

    actualizarLineasPosiciones() {
        if (!this.candleSeries) return;

        // Limpiar líneas anteriores
        this.priceLines.forEach(l => {
            try { this.candleSeries.removePriceLine(l); } catch (e) {}
        });
        this.priceLines = [];

        // Dibujar líneas para cada posición abierta del símbolo activo
        this.openPositions
            .filter(pos => !pos.symbol || pos.symbol === this.symbol)
            .forEach(pos => {
            const isBuy = pos.type === 'BUY';
            const color = isBuy ? '#089981' : '#f23645';

            // 1. Línea de Entrada
            const entryLine = this.candleSeries.createPriceLine({
                price: pos.openPrice,
                color: color,
                lineWidth: 1,
                lineStyle: LightweightCharts.LineStyle.Solid,
                axisLabelVisible: true,
                title: `${pos.type} #${pos.ticket} (${pos.lots} lots)`
            });
            this.priceLines.push(entryLine);

            // 2. Línea de Stop Loss
            if (pos.sl > 0) {
                const slLine = this.candleSeries.createPriceLine({
                    price: pos.sl,
                    color: '#f23645',
                    lineWidth: 1,
                    lineStyle: LightweightCharts.LineStyle.Dashed,
                    axisLabelVisible: true,
                    title: `SL #${pos.ticket}`
                });
                this.priceLines.push(slLine);
            }

            // 3. Línea de Take Profit
            if (pos.tp > 0) {
                const tpLine = this.candleSeries.createPriceLine({
                    price: pos.tp,
                    color: '#089981',
                    lineWidth: 1,
                    lineStyle: LightweightCharts.LineStyle.Dashed,
                    axisLabelVisible: true,
                    title: `TP #${pos.ticket}`
                });
                this.priceLines.push(tpLine);
            }
        });
    }

    // =========================================================================
    // PROP FIRM COMPLIANCE GUARDIAN (FTMO / FUNDING PIPS RULES)
    // =========================================================================
    evaluarReglasPropFirm() {
        // VIOLATED es terminal: solo un reinicio explícito del challenge lo revierte
        if (this.account.status === 'VIOLATED') return;

        const initial = this.account.initialBalance;
        const dayStart = this.account.dayStartEquity;
        const currentEquity = this.account.equity;

        // 1. Pérdida Diaria Máxima
        const dailyLossUSD = Math.max(0, dayStart - currentEquity);
        const dailyLossPct = dayStart > 0 ? (dailyLossUSD / dayStart) * 100 : 0;
        const maxDailyUSD = (this.challengeConfig.dailyLossLimitPct / 100) * (dayStart > 0 ? dayStart : 1);

        // 2. Pérdida Total Máxima
        const totalLossUSD = Math.max(0, initial - currentEquity);
        const totalLossPct = initial > 0 ? (totalLossUSD / initial) * 100 : 0;
        const maxTotalUSD = (this.challengeConfig.maxTotalLossPct / 100) * (initial > 0 ? initial : 1);

        // 3. Profit Target
        const profitUSD = Math.max(0, currentEquity - initial);
        const profitPct = initial > 0 ? (profitUSD / initial) * 100 : 0;
        const targetUSD = (this.challengeConfig.profitTargetPct / 100) * (initial > 0 ? initial : 1);

        // Evaluar violaciones o aprobaciones
        if (dailyLossPct >= this.challengeConfig.dailyLossLimitPct) {
            this.account.status = 'VIOLATED';
            this.isRunning = false;
            this.cerrarTodasLasPosiciones(`Prop Firm Rule: Pérdida Diaria Superada (${this.challengeConfig.dailyLossLimitPct}%)`);
            this.logJournal(`🚨 [ACCOUNT VIOLATED] Has alcanzado el límite de pérdida diaria (${dailyLossPct.toFixed(2)}% >= ${this.challengeConfig.dailyLossLimitPct}%). Challenge Fallido.`);
        } else if (totalLossPct >= this.challengeConfig.maxTotalLossPct) {
            this.account.status = 'VIOLATED';
            this.isRunning = false;
            this.cerrarTodasLasPosiciones(`Prop Firm Rule: Max Drawdown Total Superado (${this.challengeConfig.maxTotalLossPct}%)`);
            this.logJournal(`🚨 [ACCOUNT VIOLATED] Has alcanzado el Drawdown Máximo Total (${totalLossPct.toFixed(2)}% >= ${this.challengeConfig.maxTotalLossPct}%). Challenge Fallido.`);
        } else if (this.account.status === 'PASSED') {
            // Objetivo ya alcanzado: se mantiene PASSED
        } else if (profitPct >= this.challengeConfig.profitTargetPct) {
            this.account.status = 'PASSED';
            this.logJournal(`🏆 [CHALLENGE PASSED!] ¡Felicidades! Has alcanzado el objetivo de ganancia del ${profitPct.toFixed(2)}%. Fase 1 Aprobada.`);
        } else if (dailyLossPct >= 3.8 || totalLossPct >= 8.0) {
            this.account.status = 'WARNING';
        } else {
            this.account.status = 'ACTIVE';
        }

        // Actualizar Medidores Visuales
        if (this.dom.gaugeDailyBar) {
            const pctFill = Math.min(100, (dailyLossUSD / maxDailyUSD) * 100);
            this.dom.gaugeDailyBar.style.width = `${pctFill}%`;
            this.dom.gaugeDailyBar.style.backgroundColor = pctFill > 80 ? '#f23645' : (pctFill > 50 ? '#ff9800' : '#089981');
        }
        if (this.dom.gaugeDailyLbl) {
            this.dom.gaugeDailyLbl.innerText = `-$${dailyLossUSD.toFixed(0)} / -$${maxDailyUSD.toFixed(0)} (${dailyLossPct.toFixed(1)}% / 5%)`;
        }

        if (this.dom.gaugeTotalBar) {
            const pctFill = Math.min(100, (totalLossUSD / maxTotalUSD) * 100);
            this.dom.gaugeTotalBar.style.width = `${pctFill}%`;
            this.dom.gaugeTotalBar.style.backgroundColor = pctFill > 80 ? '#f23645' : (pctFill > 50 ? '#ff9800' : '#089981');
        }
        if (this.dom.gaugeTotalLbl) {
            this.dom.gaugeTotalLbl.innerText = `-$${totalLossUSD.toFixed(0)} / -$${maxTotalUSD.toFixed(0)} (${totalLossPct.toFixed(1)}% / 10%)`;
        }

        if (this.dom.gaugeTargetBar) {
            const pctFill = Math.min(100, (profitUSD / targetUSD) * 100);
            this.dom.gaugeTargetBar.style.width = `${pctFill}%`;
        }
        if (this.dom.gaugeTargetLbl) {
            this.dom.gaugeTargetLbl.innerText = `+$${profitUSD.toFixed(0)} / +$${targetUSD.toFixed(0)} (${profitPct.toFixed(1)}% / 8%)`;
        }
    }

    reiniciarCuenta(monto = 100000) {
        this.openPositions = [];
        this.closedPositions = [];
        this.account.initialBalance = monto;
        this.account.balance = monto;
        this.account.equity = monto;
        this.account.margin = 0;
        this.account.freeMargin = monto;
        this.account.marginLevel = 0;
        this.account.dayStartEquity = monto;
        this.account.peakEquity = monto;
        this.account.floatingPnL = 0;
        this.account.status = 'ACTIVE';
        this.isRunning = false;

        this.equityHistory = [{
            time: Math.floor(Date.now() / 1000),
            balance: monto,
            equity: monto
        }];

        if (this.dom.btnToggleRun) {
            this.dom.btnToggleRun.innerHTML = 'Iniciar Bot en Vivo';
            this.dom.btnToggleRun.classList.add('primary');
            this.dom.btnToggleRun.classList.remove('secondary');
        }

        this.guardarEstadoPersistente();
        this.logJournal(`[ChallengeReset] Cuenta reiniciada con capital de $${monto.toLocaleString()} USD.`);
        this.actualizarLineasPosiciones();
        this.evaluarReglasPropFirm();
        this.actualizarUI();

        if (this.runnerMode !== 'mt5_demo' && this.modo247 && typeof fetch !== 'undefined') {
            fetch(this.apiUrl('/api/mt5/daemon_control'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'RESET', tier: monto })
            }).then(() => {
                this.sincronizarConServidor();
            }).catch(() => {});
        }
    }

    // =========================================================================
    // ACTUALIZACIÓN DE INTERFAZ & TABLAS DE MT5
    // =========================================================================
    actualizarUI() {
        const acc = this.account;
        if (this.dom.valBalance) this.dom.valBalance.innerText = `$${acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (this.dom.valEquity) this.dom.valEquity.innerText = `$${acc.equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (this.dom.valFreeMargin) this.dom.valFreeMargin.innerText = `$${acc.freeMargin.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        
        if (this.dom.valFloatingPnL) {
            const pnl = acc.floatingPnL;
            this.dom.valFloatingPnL.innerText = `${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}`;
            this.dom.valFloatingPnL.className = `mt5-stat-val ${pnl >= 0 ? 'pnl-pos' : 'pnl-neg'}`;
        }

        if (this.dom.badgeStatus) {
            if (acc.status === 'ACTIVE') {
                this.dom.badgeStatus.innerText = '🟢 ACTIVA';
                this.dom.badgeStatus.title = 'Cuenta activa cumpliendo reglas';
                this.dom.badgeStatus.className = 'mt5-badge-status status-active';
            } else if (acc.status === 'WARNING') {
                this.dom.badgeStatus.innerText = '⚠️ ALERTA';
                this.dom.badgeStatus.title = 'Alerta de riesgo en reglas de fondeo';
                this.dom.badgeStatus.className = 'mt5-badge-status status-warning';
            } else if (acc.status === 'PASSED') {
                this.dom.badgeStatus.innerText = '🏆 APROBADA';
                this.dom.badgeStatus.title = 'Challenge aprobado';
                this.dom.badgeStatus.className = 'mt5-badge-status status-passed';
            } else if (acc.status === 'VIOLATED') {
                this.dom.badgeStatus.innerText = '❌ REPROBADA';
                this.dom.badgeStatus.title = 'Regla violada - cuenta reprobada';
                this.dom.badgeStatus.className = 'mt5-badge-status status-violated';
            }
        }

        this.renderizarTablaPosiciones();
        this.renderizarTablaHistorial();
        this.renderizarFlotaBots();
        this.actualizarBadgeFlota();
        if (this.activeTab === 'mt5-tab-equity') {
            this.renderizarCurvaEquidad();
        } else if (this.activeTab === 'mt5-tab-stats') {
            this.renderizarEstadisticas();
        } else if (this.activeTab === 'mt5-tab-matrix') {
            this.renderizarMatrizMultiActivo();
        }
    }

    renderizarCurvaEquidad() {
        const canvas = this.dom.equityCanvas;
        if (!canvas) return;
        const parent = canvas.parentElement;
        if (!parent) return;

        const w = parent.clientWidth || 600;
        const h = parent.clientHeight || 200;
        if (w <= 0 || h <= 0) return;

        const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.scale(dpr, dpr);

        // Fondo oscuro institucional
        ctx.fillStyle = '#131722';
        ctx.fillRect(0, 0, w, h);

        const history = this.equityHistory;
        if (!history || history.length === 0) return;

        // Calcular min y max para escala vertical
        let minVal = Infinity;
        let maxVal = -Infinity;
        history.forEach(p => {
            if (p.balance < minVal) minVal = p.balance;
            if (p.equity < minVal) minVal = p.equity;
            if (p.balance > maxVal) maxVal = p.balance;
            if (p.equity > maxVal) maxVal = p.equity;
        });

        const initBal = this.account.initialBalance;
        minVal = Math.min(minVal, initBal * 0.96);
        maxVal = Math.max(maxVal, initBal * 1.04);

        const padTop = 18;
        const padBottom = 22;
        const padLeft = 10;
        const padRight = 65;
        const chartW = Math.max(10, w - padLeft - padRight);
        const chartH = Math.max(10, h - padTop - padBottom);
        const valRange = (maxVal - minVal) || 1;

        // Cuadrícula y etiquetas
        ctx.strokeStyle = '#1e222d';
        ctx.lineWidth = 1;
        ctx.fillStyle = '#787b86';
        ctx.font = '10px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif';
        ctx.textAlign = 'left';

        const steps = 4;
        for (let i = 0; i <= steps; i++) {
            const y = padTop + (chartH / steps) * i;
            const val = maxVal - (valRange / steps) * i;
            ctx.beginPath();
            ctx.moveTo(padLeft, y);
            ctx.lineTo(w - padRight, y);
            ctx.stroke();

            ctx.fillText(`$${val.toLocaleString('en-US', { maximumFractionDigits: 0 })}`, w - padRight + 5, y + 3);
        }

        // Línea base del balance inicial (dashed)
        const yInit = padTop + ((maxVal - initBal) / valRange) * chartH;
        ctx.strokeStyle = '#2a2e39';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(padLeft, yInit);
        ctx.lineTo(w - padRight, yInit);
        ctx.stroke();
        ctx.setLineDash([]);

        const getX = (idx) => padLeft + (idx / Math.max(1, history.length - 1)) * chartW;
        const getY = (val) => padTop + ((maxVal - val) / valRange) * chartH;

        // 1. Trazar Curva de Equidad (Verde esmeralda)
        ctx.strokeStyle = '#089981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        history.forEach((pt, idx) => {
            const x = getX(idx);
            const y = getY(pt.equity);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // 2. Trazar Curva de Balance (Azul acento)
        ctx.strokeStyle = '#3888ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        history.forEach((pt, idx) => {
            const x = getX(idx);
            const y = getY(pt.balance);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Actualizar Resumen de Estadísticas en el encabezado del tab
        if (this.dom.equitySummary) {
            const retPct = ((this.account.equity - initBal) / initBal) * 100;
            const pnlSign = retPct >= 0 ? '+' : '';
            this.dom.equitySummary.innerHTML = `
                Balance: <strong style="color:#3888ff;">$${this.account.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> &nbsp;|&nbsp; 
                Equity: <strong style="color:#089981;">$${this.account.equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> &nbsp;|&nbsp; 
                Retorno: <strong style="color:${retPct >= 0 ? '#089981' : '#f23645'};">${pnlSign}${retPct.toFixed(2)}%</strong>
            `;
        }
    }

    renderizarEstadisticas() {
        const totalTrades = this.closedPositions.length;
        let wins = 0;
        let losses = 0;
        let grossProfit = 0;
        let grossLoss = 0;

        this.closedPositions.forEach(p => {
            if (p.profit > 0) {
                wins++;
                grossProfit += p.profit;
            } else if (p.profit < 0) {
                losses++;
                grossLoss += Math.abs(p.profit);
            }
        });

        const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
        const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss) : (grossProfit > 0 ? 99.99 : 0);
        const netPnL = this.account.balance - this.account.initialBalance;
        const avgWin = wins > 0 ? grossProfit / wins : 0;
        const avgLoss = losses > 0 ? grossLoss / losses : 0;
        const ratioRR = avgLoss > 0 ? avgWin / avgLoss : (avgWin > 0 ? 99.99 : 0);

        let peak = this.account.initialBalance;
        let maxDDPct = 0;
        if (this.equityHistory && this.equityHistory.length > 0) {
            this.equityHistory.forEach(h => {
                if (h.equity > peak) peak = h.equity;
                const dd = peak > 0 ? ((peak - h.equity) / peak) * 100 : 0;
                if (dd > maxDDPct) maxDDPct = dd;
            });
        }

        if (this.dom.statTrades) this.dom.statTrades.innerText = totalTrades;
        if (this.dom.statWinrate) this.dom.statWinrate.innerText = `${winRate.toFixed(1)}%`;
        if (this.dom.statPF) this.dom.statPF.innerText = profitFactor >= 99 ? '∞' : profitFactor.toFixed(2);
        if (this.dom.statNetPnL) {
            this.dom.statNetPnL.innerText = `${netPnL >= 0 ? '+' : ''}$${netPnL.toFixed(2)}`;
            this.dom.statNetPnL.className = `mt5-kpi-val ${netPnL >= 0 ? 'pnl-pos' : 'pnl-neg'}`;
        }
        if (this.dom.statMaxDD) this.dom.statMaxDD.innerText = `${maxDDPct.toFixed(1)}%`;
        if (this.dom.statAvgWin) this.dom.statAvgWin.innerText = `+$${avgWin.toFixed(2)}`;
        if (this.dom.statAvgLoss) this.dom.statAvgLoss.innerText = `-$${avgLoss.toFixed(2)}`;
        if (this.dom.statRR) this.dom.statRR.innerText = `1 : ${ratioRR.toFixed(2)}`;
    }

    renderizarTablaPosiciones() {
        if (!this.dom.tablePositions) return;
        if (this.openPositions.length === 0) {
            this.dom.tablePositions.innerHTML = `
                <tr><td colspan="13" style="text-align:center; padding:24px; color:#787b86;">
                    Sin órdenes abiertas en el mercado. ${this.runnerMode === 'mt5_demo' ? 'Esperando operaciones de tus bots en MetaTrader 5 Demo...' : (this.isRunning ? 'Bot en espera de señal...' : 'Pulse "Iniciar Bot en Vivo" para comenzar.')}
                </td></tr>
            `;
            return;
        }

        this.dom.tablePositions.innerHTML = this.openPositions.map(p => {
            const isBuy = p.type === 'BUY';
            const pnlCls = p.profit >= 0 ? 'pnl-pos' : 'pnl-neg';
            const digits = this.getPriceDigits(p.symbol);
            const botLabel = p.botName ? `<span style="font-weight:bold; color:#5b8cff;">${p.botName}</span><br><span style="font-size:10px; color:#787b86;">Magic: #${p.magic || '--'}</span>` : `<span style="color:#787b86;">Magic #${p.magic || '--'}</span>`;
            return `
                <tr ondblclick="window.MT5Emulator.abrirGraficoEnVivoBotPorMagic(${p.magic || 8801}, '${p.symbol}')" style="cursor:pointer;" title="Doble clic para abrir Gráfico en Vivo de esta operación">
                    <td data-label="Ticket" style="font-family:monospace; font-weight:bold;">#${p.ticket}</td>
                    <td data-label="Hora" style="color:#787b86;">${new Date(p.time * 1000).toLocaleTimeString()}</td>
                    <td data-label="Bot / Magic" style="font-size:11px; line-height:1.2;">${botLabel}</td>
                    <td data-label="Tipo"><span class="mt5-tag ${isBuy ? 'buy' : 'sell'}">${p.type}</span></td>
                    <td data-label="Lotes" style="font-weight:bold;">${p.lots.toFixed(2)}</td>
                    <td data-label="Símbolo" style="font-weight:bold;">${p.symbol}</td>
                    <td data-label="Apertura">${Number(p.openPrice || 0).toFixed(digits)}</td>
                    <td data-label="S / L" style="color:#f23645;">${p.sl > 0 ? Number(p.sl).toFixed(digits) : '--'}</td>
                    <td data-label="T / P" style="color:#089981;">${p.tp > 0 ? Number(p.tp).toFixed(digits) : '--'}</td>
                    <td data-label="Actual">${Number(p.currentPrice || 0).toFixed(digits)}</td>
                    <td data-label="Comisión" style="color:#787b86;">-$${Math.abs(p.commission || 0).toFixed(2)}</td>
                    <td data-label="PnL" class="${pnlCls}" style="font-weight:bold;">${p.profit >= 0 ? '+' : ''}$${p.profit.toFixed(2)}</td>
                    <td data-label="Acción">
                        <button class="mt5-btn-close" onclick="window.MT5Emulator.cerrarPosicion(${p.ticket}, null, 'Cierre Manual')">Cerrar</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderizarTablaHistorial() {
        if (!this.dom.tableHistory) return;
        if (this.closedPositions.length === 0) {
            this.dom.tableHistory.innerHTML = `
                <tr><td colspan="11" style="text-align:center; padding:24px; color:#787b86;">
                    Sin historial de operaciones en esta sesión.
                </td></tr>
            `;
            return;
        }

        this.dom.tableHistory.innerHTML = this.closedPositions.map(p => {
            const isBuy = p.type === 'BUY';
            const pnlCls = p.profit >= 0 ? 'pnl-pos' : 'pnl-neg';
            const digits = this.getPriceDigits(p.symbol);
            const botLabel = p.botName ? `<span style="font-weight:bold; color:#5b8cff;">${p.botName}</span><br><span style="font-size:10px; color:#787b86;">Magic: #${p.magic || '--'}</span>` : `<span style="color:#787b86;">Magic #${p.magic || '--'}</span>`;
            return `
                <tr>
                    <td data-label="Ticket" style="font-family:monospace;">#${p.ticket}</td>
                    <td data-label="Cierre" style="color:#787b86;">${new Date(p.closeTime * 1000).toLocaleTimeString()}</td>
                    <td data-label="Bot / Magic" style="font-size:11px; line-height:1.2;">${botLabel}</td>
                    <td data-label="Tipo"><span class="mt5-tag ${isBuy ? 'buy' : 'sell'}">${p.type}</span></td>
                    <td data-label="Lotes">${p.lots.toFixed(2)}</td>
                    <td data-label="Símbolo">${p.symbol}</td>
                    <td data-label="Entrada">${Number(p.openPrice || 0).toFixed(digits)}</td>
                    <td data-label="Salida">${Number(p.closePrice || 0).toFixed(digits)}</td>
                    <td data-label="Comisión" style="color:#787b86;">-$${Math.abs(p.commission || 0).toFixed(2)}</td>
                    <td data-label="PnL Neto" class="${pnlCls}" style="font-weight:bold;">${p.profit >= 0 ? '+' : ''}$${p.profit.toFixed(2)}</td>
                    <td data-label="Motivo" style="color:#787b86; font-size:10px;">${p.reason}</td>
                </tr>
            `;
        }).join('');
    }

    renderizarMatrizMultiActivo() {
        if (!this.dom.tableMatrixBody) return;
        const symbols = this.basketSymbols || ['BTC-USD', 'ETH-USD', 'SOL-USD', 'XAUUSD', 'EURUSD'];
        
        if (this.dom.matrixCount) {
            this.dom.matrixCount.innerText = `${symbols.length} activos`;
        }

        if (symbols.length === 0) {
            this.dom.tableMatrixBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:24px; color:#787b86;">No hay activos configurados en la cesta.</td></tr>`;
            return;
        }

        this.dom.tableMatrixBody.innerHTML = symbols.map(sym => {
            const data = this.assetMatrix[sym] || {};
            const spec = this.symbolSpecs[sym] || { digits: 2 };
            const price = data.price !== undefined ? data.price : (this.multiAssetCandles[sym]?.slice(-1)[0]?.close || 0);
            const atr = data.atr !== undefined ? data.atr : 0;
            const signal = data.signal || 'ESPERA';
            const openOrders = data.openOrdersCount !== undefined ? data.openOrdersCount : this.openPositions.filter(p => p.symbol === sym).length;
            const pnl = data.floatingPnL !== undefined ? data.floatingPnL : this.openPositions.filter(p => p.symbol === sym).reduce((acc, p) => acc + (p.profit || 0), 0);
            const timeStr = data.lastUpdate ? new Date(data.lastUpdate).toLocaleTimeString() : '--:--:--';

            let sigBadge = `<span class="mt5-tag" style="background: rgba(120, 123, 134, 0.2); color:#787b86;">⏸ ESPERA</span>`;
            if (signal === 'BUY') sigBadge = `<span class="mt5-tag buy">▲ BUY</span>`;
            else if (signal === 'SELL') sigBadge = `<span class="mt5-tag sell">▼ SELL</span>`;

            const pnlCls = pnl > 0 ? 'pnl-pos' : (pnl < 0 ? 'pnl-neg' : '');
            const pnlStr = pnl !== 0 ? `${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}` : '$0.00';

            return `
                <tr>
                    <td style="font-weight:bold; color:#fff;">
                        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${openOrders > 0 ? '#089981' : '#3888ff'}; margin-right:6px;"></span>
                        ${sym}
                    </td>
                    <td style="font-family:monospace; font-weight:bold;">$${price.toFixed(spec.digits)}</td>
                    <td style="color:#787b86;">${atr.toFixed(spec.digits)}</td>
                    <td>${sigBadge}</td>
                    <td style="font-weight:bold; text-align:center;">${openOrders > 0 ? `<strong style="color:#3888ff;">${openOrders}</strong>` : '0'}</td>
                    <td class="${pnlCls}" style="font-weight:bold;">${pnlStr}</td>
                    <td style="color:#787b86; font-size:11px;">${timeStr}</td>
                    <td>
                        <div style="display:flex; gap:4px;">
                            <button class="mt5-btn-close" style="background:#1e222d; color:#5b8cff; border:1px solid #2a2e39;" onclick="window.MT5Emulator.cambiarSimboloActivo('${sym}')" title="Ver gráfico de ${sym}">Gráfico</button>
                            <button class="mt5-btn-close" style="background:rgba(8, 153, 129, 0.2); color:#089981; border:1px solid #089981; padding:2px 6px;" onclick="window.MT5Emulator.ejecutarOrdenManualEnSimbolo('${sym}', 'BUY')" title="Comprar ${sym}">+B</button>
                            <button class="mt5-btn-close" style="background:rgba(242, 54, 69, 0.2); color:#f23645; border:1px solid #f23645; padding:2px 6px;" onclick="window.MT5Emulator.ejecutarOrdenManualEnSimbolo('${sym}', 'SELL')" title="Vender ${sym}">-S</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    cambiarSimboloActivo(sym) {
        if (!sym) return;
        this.symbol = sym;
        if (this.dom.symbolSelect) this.dom.symbolSelect.value = sym;
        this.currentCandles = [];
        this.cargarVelasYActualizar();
        this.logJournal(`[SymbolSelect] Vista principal de gráfico cambiada a ${sym}.`);
    }

    // =========================================================================
    // FLOTA MULTI-BOT CONCURRENTE (MULTI-EA FLEET MANAGEMENT)
    // =========================================================================
    actualizarBadgeFlota() {
        const bots = Object.values(this.botsCatalog);
        const activeCount = bots.filter(b => b.enabled !== false).length;
        const totalFloatingPnL = this.openPositions.reduce((acc, p) => acc + (p.profit || 0), 0);

        if (this.dom.badgeFleet) {
            this.dom.badgeFleet.innerText = `🤖 Flota: ${activeCount}/${bots.length} Bots Activos`;
            this.dom.badgeFleet.style.color = activeCount > 0 ? '#3888ff' : '#787b86';
        }
        if (this.dom.fleetCount) {
            this.dom.fleetCount.innerText = `${activeCount} de ${bots.length} bots activos`;
        }
        if (this.dom.fleetTotalPnL) {
            this.dom.fleetTotalPnL.innerText = `${totalFloatingPnL >= 0 ? '+' : ''}$${totalFloatingPnL.toFixed(2)}`;
            this.dom.fleetTotalPnL.style.color = totalFloatingPnL >= 0 ? '#089981' : '#f23645';
        }
    }

    renderizarFlotaBots() {
        if (!this.dom.tableFleetBody) return;
        this.actualizarBadgeFlota();

        if (this.runnerMode === 'mt5_demo') {
            const demoFleet = Array.isArray(this.mt5DemoFleet) ? this.mt5DemoFleet : [];
            if (demoFleet.length === 0) {
                this.dom.tableFleetBody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:24px; color:#787b86;">🏛️ Sin operaciones registradas todavía en MT5 Demo. Inicia tus EAs en terminal64.exe (cuenta Demo) para verlos agrupados aquí por Magic Number.</td></tr>`;
                return;
            }
            if (this.dom.fleetCount) {
                this.dom.fleetCount.innerText = `${demoFleet.length} EAs / Magic en MT5 Demo`;
            }
            this.dom.tableFleetBody.innerHTML = demoFleet.map(item => {
                const symBadges = (item.symbols || []).map(s => `<span class="mt5-tag" style="background:rgba(41,98,255,0.15); color:#5b8cff; font-size:10px; margin-right:2px;">${s}</span>`).join(' ');
                const pnlCls = item.floatingPnL > 0 ? 'pnl-pos' : (item.floatingPnL < 0 ? 'pnl-neg' : '');
                const realCls = item.realizedPnL > 0 ? 'pnl-pos' : (item.realizedPnL < 0 ? 'pnl-neg' : '');
                return `
                    <tr>
                        <td data-label="Estado"><span class="mt5-tag buy">🏛️ MT5 DEMO</span></td>
                        <td data-label="Bot / Estrategia"><div style="font-weight:bold; color:#fff;">${item.botName}</div></td>
                        <td data-label="Magic #" style="font-family:monospace; font-weight:bold; color:#5b8cff;">#${item.magic}</td>
                        <td data-label="Activos">${symBadges || '--'}</td>
                        <td data-label="Capital">Cuenta Demo</td>
                        <td data-label="Lotes">${Number(item.totalLots || 0).toFixed(2)} Lt</td>
                        <td data-label="Órdenes">${item.openOrders || 0}</td>
                        <td data-label="PnL Flotante" class="${pnlCls}" style="font-weight:bold;">${item.floatingPnL >= 0 ? '+' : ''}$${Number(item.floatingPnL || 0).toFixed(2)}</td>
                        <td data-label="Historial">Trades: <strong>${item.closedTrades || 0}</strong> | WR: <strong>${Number(item.winRate || 0).toFixed(1)}%</strong> | <span class="${realCls}"><strong>${item.realizedPnL >= 0 ? '+' : ''}$${Number(item.realizedPnL || 0).toFixed(2)}</strong></span></td>
                        <td data-label="Control">En ejecución en MT5 PC</td>
                    </tr>
                `;
            }).join('');
            return;
        }

        const bots = Object.values(this.botsCatalog);

        if (bots.length === 0) {
            this.dom.tableFleetBody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:24px; color:#787b86;">No hay bots registrados en la flota.</td></tr>`;
            return;
        }

        this.dom.tableFleetBody.innerHTML = bots.map(bot => {
            const isEnabled = bot.enabled !== false;
            const magic = bot.magic || 8801;
            const isBotMagic = (m) => bot.id === 'port_v22_2assets' ? (m >= 920000 && m <= 920003) : (m === magic);
            const openOrders = this.openPositions.filter(p => isBotMagic(p.magic));
            const closedOrders = this.closedPositions.filter(p => isBotMagic(p.magic));
            
            const openCount = openOrders.length;
            const floatingPnL = openOrders.reduce((acc, p) => acc + (p.profit || 0), 0);
            
            let wins = 0;
            let netPnL = 0;
            closedOrders.forEach(p => {
                netPnL += p.profit;
                if (p.profit > 0) wins++;
            });
            const tradesCount = closedOrders.length;
            const winRate = tradesCount > 0 ? ((wins / tradesCount) * 100).toFixed(1) : '0.0';

            const syms = Array.isArray(bot.symbols) && bot.symbols.length > 0 ? bot.symbols : [bot.symbol || 'BTC-USD'];
            const symBadges = syms.map(s => `<span class="mt5-tag" style="background:rgba(41,98,255,0.15); color:#5b8cff; font-size:10px; margin-right:2px;">${s}</span>`).join(' ');

            const pnlCls = floatingPnL > 0 ? 'pnl-pos' : (floatingPnL < 0 ? 'pnl-neg' : '');
            const pnlStr = floatingPnL !== 0 ? `${floatingPnL >= 0 ? '+' : ''}$${floatingPnL.toFixed(2)}` : '$0.00';
            const netPnLCls = netPnL > 0 ? 'pnl-pos' : (netPnL < 0 ? 'pnl-neg' : '');
            const netPnLStr = `${netPnL >= 0 ? '+' : ''}$${netPnL.toFixed(2)}`;

            const riskMode = bot.riskMode || 'LOTS';
            const riskValue = bot.riskValue !== undefined ? bot.riskValue : (riskMode === 'LOTS' ? 0.10 : 1.0);
            const allocatedCap = bot.allocatedCapital !== undefined ? bot.allocatedCapital : 25000;

            const statusBadge = isEnabled
                ? `<span class="mt5-tag buy" style="cursor:pointer;" onclick="event.stopPropagation(); window.MT5Emulator.toggleBotEnFlota('${bot.id}', false)">🟢 ON</span>`
                : `<span class="mt5-tag" style="background:#2a2e39; color:#787b86; cursor:pointer;" onclick="event.stopPropagation(); window.MT5Emulator.toggleBotEnFlota('${bot.id}', true)">⏸ OFF</span>`;

            return `
                <tr ondblclick="window.MT5Emulator.abrirGraficoEnVivoBot('${bot.id}')" title="Doble clic para abrir Gráfico en Vivo de esta estrategia" style="cursor:pointer; background: ${isEnabled ? 'transparent' : 'rgba(255,255,255,0.01)'}; opacity: ${isEnabled ? '1' : '0.75'};">
                    <td data-label="Estado">${statusBadge}</td>
                    <td data-label="Bot / Estrategia">
                        <div style="font-weight:bold; color:#fff;">${bot.name}</div>
                        <div style="font-size:11px; color:#787b86;">${bot.description ? bot.description.slice(0, 75) + '...' : (bot.strategyType || 'MQL5 EA')}</div>
                    </td>
                    <td data-label="Magic #" style="font-family:monospace; font-weight:bold; color:#5b8cff;">#${magic}</td>
                    <td data-label="Activos">${symBadges}</td>
                    <td data-label="Capital">
                        <div style="display:flex; align-items:center; gap:2px;" onclick="event.stopPropagation()">
                            <span style="color:#787b86; font-size:10px;">$</span>
                            <input type="number" value="${allocatedCap}" step="1000" min="100"
                                onchange="window.MT5Emulator.cambiarCapitalAsignadoBot('${bot.id}', this.value)"
                                style="background:#131722; border:1px solid #2a2e39; color:#089981; font-weight:bold; font-size:11px; width:75px; padding:2px 4px; border-radius:3px; text-align:right;" title="Capital asignado a este bot">
                        </div>
                    </td>
                    <td data-label="Riesgo">
                        <div style="display:flex; align-items:center; gap:4px;" onclick="event.stopPropagation()">
                            <select onchange="window.MT5Emulator.cambiarModoRiesgoBot('${bot.id}', this.value)" style="background:#131722; border:1px solid #2a2e39; color:#fff; font-size:10px; padding:2px 4px; border-radius:3px;">
                                <option value="LOTS" ${riskMode === 'LOTS' ? 'selected' : ''}>Lotes Fijos</option>
                                <option value="PCT" ${riskMode === 'PCT' ? 'selected' : ''}>% Riesgo</option>
                            </select>
                            <input type="number" value="${riskValue}" step="${riskMode === 'LOTS' ? '0.01' : '0.1'}" min="${riskMode === 'LOTS' ? '0.01' : '0.1'}"
                                onchange="window.MT5Emulator.cambiarValorRiesgoBot('${bot.id}', this.value)"
                                style="background:#131722; border:1px solid #2a2e39; color:#fff; font-size:11px; width:52px; padding:2px 4px; border-radius:3px; text-align:right;">
                            <span style="font-size:10px; color:#787b86;">${riskMode === 'LOTS' ? 'Lt' : '%'}</span>
                        </div>
                    </td>
                    <td data-label="Órdenes" style="font-weight:bold; text-align:center;">
                        ${openCount > 0 ? `<strong style="color:#3888ff;">${openCount}</strong>` : '<span style="color:#787b86;">0</span>'}
                    </td>
                    <td data-label="PnL Flotante" class="${pnlCls}" style="font-weight:bold;">${pnlStr}</td>
                    <td data-label="Historial" style="font-size:11px;">
                        <span>Trades: <strong>${tradesCount}</strong></span> | 
                        <span>WR: <strong>${winRate}%</strong></span> | 
                        <span class="${netPnLCls}">PnL: <strong>${netPnLStr}</strong></span>
                    </td>
                    <td data-label="Acción">
                        <div style="display:flex; gap:4px;" onclick="event.stopPropagation()">
                            <button class="mt5-btn-close" style="background:${isEnabled ? 'rgba(242,54,69,0.2)' : 'rgba(8,153,129,0.2)'}; color:${isEnabled ? '#f23645' : '#089981'}; border:1px solid ${isEnabled ? '#f23645' : '#089981'}; padding:3px 8px;"
                                onclick="window.MT5Emulator.toggleBotEnFlota('${bot.id}', ${!isEnabled})">
                                ${isEnabled ? 'Pausar' : 'Activar'}
                            </button>
                            <button class="mt5-btn-close" style="background:#1e222d; color:#5b8cff; border:1px solid #2a2e39; padding:3px 6px;"
                                onclick="window.MT5Emulator.abrirGraficoEnVivoBot('${bot.id}')" title="Abrir gráfico en vivo de esta estrategia">
                                📈 Gráfico
                            </button>
                            <button class="mt5-btn-close" style="background:rgba(242,54,69,0.15); color:#f23645; border:1px solid #f23645; padding:3px 6px;"
                                onclick="window.MT5Emulator.eliminarBot('${bot.id}')" title="Eliminar bot de la flota">
                                🗑️
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async toggleBotEnFlota(botId, enable) {
        if (!this.botsCatalog[botId]) return;
        this.botsCatalog[botId].enabled = !!enable;
        this.guardarBotsCustom();
        this.actualizarBadgeFlota();

        if (enable && !this.isRunning) {
            if (this.account.status !== 'ACTIVE') {
                this.reiniciarCuenta(this.challengeConfig.tier);
            }
            this.isRunning = true;
            if (this.worker) {
                this.worker.postMessage({ type: 'START', intervalMs: 2500 });
            }
            this.ensureLocalHeartbeat(true, 2500);
        } else if (!enable) {
            const hayActivos = Object.values(this.botsCatalog).some(b => b.enabled !== false);
            if (!hayActivos) {
                this.isRunning = false;
                this.ensureLocalHeartbeat(false);
                if (this.worker) this.worker.postMessage({ type: 'STOP' });
            }
        }

        this.actualizarBotonEjecucion();
        this.actualizarLeyendaOHLC();

        if (this.activeTab === 'mt5-tab-fleet') this.renderizarFlotaBots();

        this.logJournal(`[FleetToggle] Bot '${this.botsCatalog[botId].name}' ${enable ? 'ACTIVADO 🟢' : 'PAUSADO ⏸'}.`);

        if (enable && this.isRunning) {
            this.actualizarVelasFlotaBackground().then(() => {
                if (this.isRunning && this.account.status === 'ACTIVE') {
                    this.evaluarLogicaFlota();
                }
            }).catch(() => {});
            this.evaluarLogicaFlota();
        }

        if (typeof fetch !== 'undefined') {
            try {
                await fetch(this.apiUrl('/api/mt5/fleet_toggle_bot'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        botId: botId,
                        enabled: !!enable,
                        riskMode: this.botsCatalog[botId].riskMode,
                        riskValue: this.botsCatalog[botId].riskValue
                    })
                });
            } catch (e) {}
        }
    }

    async iniciarTodaLaFlota() {
        if (this.account.status !== 'ACTIVE') {
            this.reiniciarCuenta(this.challengeConfig.tier);
        }
        Object.values(this.botsCatalog).forEach(b => {
            b.enabled = true;
        });
        this.guardarBotsCustom();
        this.isRunning = true;
        this.actualizarBotonEjecucion();
        this.actualizarBadgeFlota();
        if (this.activeTab === 'mt5-tab-fleet') this.renderizarFlotaBots();

        this.cargarVelasYActualizar();
        this.actualizarVelasFlotaBackground().then(() => {
            if (this.isRunning && this.account.status === 'ACTIVE') {
                if (this.multiAsset) this.evaluarLogicaMultiActivo();
                this.evaluarLogicaBot();
                this.evaluarLogicaFlota();
            }
        }).catch(() => {});

        if (this.multiAsset) {
            this.evaluarLogicaMultiActivo();
        }
        this.evaluarLogicaBot();
        this.evaluarLogicaFlota();

        if (this.worker) {
            this.worker.postMessage({ type: 'START', intervalMs: 2500 });
        }
        this.ensureLocalHeartbeat(true, 2500);

        this.logJournal(`[FleetControl] Toda la flota (${Object.keys(this.botsCatalog).length} bots) ha sido iniciada.`);
        this.actualizarUI();

        if (typeof fetch !== 'undefined') {
            try {
                await fetch(this.apiUrl('/api/mt5/fleet_control'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'START_ALL' })
                });
            } catch (e) {}
        }
    }

    async pausarTodaLaFlota() {
        Object.values(this.botsCatalog).forEach(b => {
            b.enabled = false;
        });
        this.isRunning = false;
        this.actualizarBotonEjecucion();
        if (!this.modo247 && this.worker) {
            this.worker.postMessage({ type: 'STOP' });
        }
        this.ensureLocalHeartbeat(false);
        this.guardarBotsCustom();
        this.actualizarBadgeFlota();
        if (this.activeTab === 'mt5-tab-fleet') this.renderizarFlotaBots();

        this.logJournal(`[FleetControl] Toda la flota de bots ha sido pausada.`);
        this.actualizarUI();

        if (typeof fetch !== 'undefined') {
            try {
                await fetch(this.apiUrl('/api/mt5/fleet_control'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'PAUSE_ALL' })
                });
            } catch (e) {}
        }
    }

    async cambiarModoRiesgoBot(botId, mode) {
        if (!this.botsCatalog[botId]) return;
        this.botsCatalog[botId].riskMode = mode;
        if (mode === 'LOTS' && (!this.botsCatalog[botId].riskValue || this.botsCatalog[botId].riskValue > 5)) {
            this.botsCatalog[botId].riskValue = 0.10;
        } else if (mode === 'PCT' && (!this.botsCatalog[botId].riskValue || this.botsCatalog[botId].riskValue < 0.1)) {
            this.botsCatalog[botId].riskValue = 1.0;
        }
        this.guardarBotsCustom();
        if (this.activeTab === 'mt5-tab-fleet') this.renderizarFlotaBots();

        if (typeof fetch !== 'undefined') {
            try {
                await fetch(this.apiUrl('/api/mt5/fleet_toggle_bot'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        botId: botId,
                        enabled: this.botsCatalog[botId].enabled !== false,
                        riskMode: mode,
                        riskValue: this.botsCatalog[botId].riskValue
                    })
                });
            } catch (e) {}
        }
    }

    async cambiarValorRiesgoBot(botId, val) {
        if (!this.botsCatalog[botId]) return;
        const num = parseFloat(val);
        if (isNaN(num) || num <= 0) return;
        this.botsCatalog[botId].riskValue = num;
        this.guardarBotsCustom();

        if (typeof fetch !== 'undefined') {
            try {
                await fetch(this.apiUrl('/api/mt5/fleet_toggle_bot'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        botId: botId,
                        enabled: this.botsCatalog[botId].enabled !== false,
                        riskMode: this.botsCatalog[botId].riskMode || 'LOTS',
                        riskValue: num
                    })
                });
            } catch (e) {}
        }
    }

    async cambiarCapitalAsignadoBot(botId, val) {
        if (!this.botsCatalog[botId]) return;
        const num = parseFloat(val);
        if (isNaN(num) || num <= 0) return;
        this.botsCatalog[botId].allocatedCapital = num;
        this.guardarBotsCustom();
        this.guardarEstadoPersistente();
        this.actualizarBadgeFlota();
        this.logJournal(`[CapitalAllocation] Capital asignado a '${this.botsCatalog[botId].name}': $${num.toLocaleString()} USD.`);
        if (this.modalLiveBotId === botId && this.dom.modalBotLiveChartCapital) {
            this.dom.modalBotLiveChartCapital.innerText = `Capital: $${num.toLocaleString()}`;
        }
    }

    async eliminarBot(botId) {
        const bot = this.botsCatalog[botId];
        if (!bot) return;

        const isBotMagic = (m) => bot.id === 'port_v22_2assets' ? (m >= 920000 && m <= 920003) : (m === (bot.magic || 8801));
        const openOrders = this.openPositions.filter(p => isBotMagic(p.magic));
        if (openOrders.length > 0) {
            const ok = confirm(`El bot '${bot.name}' tiene ${openOrders.length} operación(es) abierta(s).\n¿Deseas cerrar las operaciones de mercado y eliminar la estrategia permanentemente?`);
            if (!ok) return;
            openOrders.forEach(pos => {
                this.cerrarPosicion(pos.ticket, null, 'Eliminación manual de bot');
            });
        } else {
            const ok = confirm(`¿Estás seguro de que deseas eliminar permanentemente la estrategia '${bot.name}' de la flota?`);
            if (!ok) return;
        }

        // Si el modal de este bot está abierto, cerrarlo
        if (this.modalLiveBotId === botId && this.dom.modalBotLiveChart) {
            this.dom.modalBotLiveChart.style.display = 'none';
        }

        delete this.botsCatalog[botId];
        this.guardarBotsCustom();
        this.guardarEstadoPersistente();

        const remainingBots = Object.keys(this.botsCatalog);
        if (this.selectedBotId === botId && remainingBots.length > 0) {
            this.seleccionarBot(remainingBots[0]);
        }

        this.poblarSelectores();
        this.renderizarFlotaBots();
        this.actualizarUI();
        this.logJournal(`[BotDeleted] Estrategia '${bot.name}' (Magic #${bot.magic}) eliminada manualmente de la flota.`);

        if (this.modo247 && typeof fetch !== 'undefined') {
            try {
                await fetch(this.apiUrl('/api/mt5/delete_bot'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ botId: botId, closePositions: true })
                });
            } catch (e) {}
        }
    }

    abrirGraficoEnVivoBotPorMagic(magic, targetSymbol = null) {
        const bot = Object.values(this.botsCatalog).find(b => {
            if (b.id === 'port_v22_2assets') return magic >= 920000 && magic <= 920003;
            return b.magic === magic;
        });
        if (bot) {
            this.abrirGraficoEnVivoBot(bot.id, targetSymbol);
        }
    }

    async abrirGraficoEnVivoBot(botId, targetSymbol = null) {
        const bot = this.botsCatalog[botId];
        if (!bot || !this.dom.modalBotLiveChart) return;

        this.modalLiveBotId = botId;
        const syms = Array.isArray(bot.symbols) && bot.symbols.length > 0 ? bot.symbols : [bot.symbol || 'BTC-USD'];
        this.modalLiveSymbol = (targetSymbol && syms.includes(targetSymbol)) ? targetSymbol : syms[0];

        // 1. Cabecera del modal
        if (this.dom.modalBotLiveChartTitle) this.dom.modalBotLiveChartTitle.innerText = bot.name;
        if (this.dom.modalBotLiveChartMagic) this.dom.modalBotLiveChartMagic.innerText = `Magic #${bot.magic || 8801}`;
        if (this.dom.modalBotLiveChartCapital) this.dom.modalBotLiveChartCapital.innerText = `Capital: $${(bot.allocatedCapital || 25000).toLocaleString()}`;
        if (this.dom.modalBotLiveChartStatus) {
            const isRun = this.isRunning && (bot.enabled !== false);
            this.dom.modalBotLiveChartStatus.className = `mt5-tag ${isRun ? 'buy' : ''}`;
            this.dom.modalBotLiveChartStatus.innerText = isRun ? '🟢 LIVE' : '⏸ PAUSED';
        }

        // 2. Poblar selector de símbolos de la cesta del bot
        if (this.dom.modalSymbolSelect) {
            this.dom.modalSymbolSelect.innerHTML = syms.map(s => 
                `<option value="${s}" ${s === this.modalLiveSymbol ? 'selected' : ''}>${s}</option>`
            ).join('');
        }

        // 3. Mostrar modal
        this.dom.modalBotLiveChart.style.display = 'flex';

        // 4. Inicializar LightweightCharts en el modal si no existe
        if (!this.modalChart && this.dom.modalChartContainer && window.LightweightCharts) {
            const w = this.dom.modalChartContainer.clientWidth || 980;
            const h = this.dom.modalChartContainer.clientHeight || 380;
            this.modalChart = LightweightCharts.createChart(this.dom.modalChartContainer, {
                width: w,
                height: h,
                layout: {
                    background: { type: 'solid', color: '#131722' },
                    textColor: '#d1d4dc',
                    fontSize: 11,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif'
                },
                grid: {
                    vertLines: { color: '#1a1e29' },
                    horzLines: { color: '#1a1e29' }
                },
                crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
                rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.1, bottom: 0.2 } },
                timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, rightOffset: 15 }
            });

            this.modalCandleSeries = this.modalChart.addCandlestickSeries({
                upColor: '#089981',
                downColor: '#f23645',
                borderVisible: false,
                wickUpColor: '#089981',
                wickDownColor: '#f23645'
            });

            this.modalChart.subscribeCrosshairMove(param => {
                this.actualizarLeyendaModalOHLC(param);
            });
        }

        // 5. Cargar velas del símbolo seleccionado
        await this.cargarVelasModal(this.modalLiveSymbol);

        // 6. Actualizar órdenes, líneas y marcadores
        this.actualizarGraficoEnVivoModal();

        // 7. Auto-ajustar tras mostrar el modal
        setTimeout(() => {
            if (this.modalChart && this.dom.modalChartContainer) {
                const cw = this.dom.modalChartContainer.clientWidth;
                const ch = this.dom.modalChartContainer.clientHeight;
                if (cw > 0 && ch > 0) this.modalChart.applyOptions({ width: cw, height: ch });
                if (this.modalChart.timeScale()) this.modalChart.timeScale().fitContent();
            }
        }, 60);
    }

    async cargarVelasModal(sym) {
        let candles = this.multiAssetCandles[sym] || (this.symbol === sym ? this.currentCandles : null);
        if (!candles || candles.length < 30) {
            const invoke = (window.__TAURI__ && window.__TAURI__.core) ? window.__TAURI__.core.invoke : (window.__TAURI__ ? window.__TAURI__.invoke : null);
            if (invoke) {
                try {
                    const fetched = await invoke('cargar_historial', { simbolo: sym, intervalo: this.timeframe || '15m' });
                    if (fetched && fetched.length > 0) candles = fetched;
                } catch (e) {}
            }
            if (!candles || candles.length < 30) {
                candles = typeof window.generarVelasSinteticasGenericas === 'function'
                    ? window.generarVelasSinteticasGenericas(sym, 250)
                    : this.generarVelasFallback(sym, 250);
            }
            this.multiAssetCandles[sym] = candles;
        }

        if (this.modalCandleSeries && candles && candles.length > 0) {
            this.modalCandleSeries.setData(candles);
            if (this.modalChart && this.modalChart.timeScale()) {
                this.modalChart.timeScale().fitContent();
            }
        }
    }

    cambiarSimboloGraficoModal(sym) {
        if (!sym) return;
        this.modalLiveSymbol = sym;
        this.cargarVelasModal(sym).then(() => {
            this.actualizarGraficoEnVivoModal();
        });
    }

    actualizarLeyendaModalOHLC(param) {
        if (!this.dom.modalChartLegend) return;
        const bot = this.botsCatalog[this.modalLiveBotId];
        const botName = bot?.name || 'Bot MT5';
        const curSym = this.modalLiveSymbol || 'SYM';

        if (!param || !param.time || !param.seriesData) {
            this.dom.modalChartLegend.innerHTML = `<span style="font-weight:bold; color:#fff;">${curSym}</span> <span style="color:#5b8cff;">[${botName}]</span> <span style="color:#089981;">● EN VIVO</span>`;
            return;
        }

        const d = param.seriesData.get(this.modalCandleSeries);
        if (d) {
            const diff = d.close - d.open;
            const color = diff >= 0 ? '#089981' : '#f23645';
            this.dom.modalChartLegend.innerHTML = `<span style="font-weight:bold; color:#fff;">${curSym}</span> <span style="color:#5b8cff;">[${botName}]</span> O:<span style="color:${color};">${d.open.toFixed(2)}</span> H:<span style="color:${color};">${d.high.toFixed(2)}</span> L:<span style="color:${color};">${d.low.toFixed(2)}</span> C:<span style="color:${color};">${d.close.toFixed(2)}</span>`;
        }
    }

    actualizarGraficoEnVivoModal() {
        if (!this.modalLiveBotId || !this.dom.modalBotLiveChart || this.dom.modalBotLiveChart.style.display === 'none') return;
        const bot = this.botsCatalog[this.modalLiveBotId];
        if (!bot) return;

        const isBotMagic = (m) => bot.id === 'port_v22_2assets' ? (m >= 920000 && m <= 920003) : (m === (bot.magic || 8801));
        const botOpen = this.openPositions.filter(p => isBotMagic(p.magic));
        const botClosed = this.closedPositions.filter(p => isBotMagic(p.magic));

        const floatPnL = botOpen.reduce((acc, p) => acc + (p.profit || 0), 0);
        if (this.dom.modalBotLiveChartPnL) {
            this.dom.modalBotLiveChartPnL.innerText = `PnL: ${floatPnL >= 0 ? '+' : ''}$${floatPnL.toFixed(2)}`;
            this.dom.modalBotLiveChartPnL.style.background = floatPnL >= 0 ? 'rgba(8,153,129,0.15)' : 'rgba(242,54,69,0.15)';
            this.dom.modalBotLiveChartPnL.style.color = floatPnL >= 0 ? '#089981' : '#f23645';
        }

        if (this.dom.modalOrdersCount) this.dom.modalOrdersCount.innerText = botOpen.length;
        if (this.dom.modalHistoryCount) this.dom.modalHistoryCount.innerText = botClosed.length;

        // Actualizar líneas en el gráfico para el símbolo activo del modal
        if (this.modalCandleSeries) {
            // Limpiar líneas previas
            this.modalPriceLines.forEach(l => {
                try { this.modalCandleSeries.removePriceLine(l); } catch (e) {}
            });
            this.modalPriceLines = [];

            botOpen.filter(p => p.symbol === this.modalLiveSymbol).forEach(pos => {
                const isBuy = pos.type === 'BUY';
                const entryLine = this.modalCandleSeries.createPriceLine({
                    price: pos.openPrice,
                    color: isBuy ? '#2962ff' : '#ff9800',
                    lineWidth: 1,
                    lineStyle: LightweightCharts.LineStyle.Solid,
                    axisLabelVisible: true,
                    title: `${pos.type} #${pos.ticket} (${pos.lots} lots)`
                });
                this.modalPriceLines.push(entryLine);

                if (pos.sl > 0) {
                    const slLine = this.modalCandleSeries.createPriceLine({
                        price: pos.sl,
                        color: '#f23645',
                        lineWidth: 1,
                        lineStyle: LightweightCharts.LineStyle.Dashed,
                        axisLabelVisible: true,
                        title: `SL #${pos.ticket}`
                    });
                    this.modalPriceLines.push(slLine);
                }

                if (pos.tp > 0) {
                    const tpLine = this.modalCandleSeries.createPriceLine({
                        price: pos.tp,
                        color: '#089981',
                        lineWidth: 1,
                        lineStyle: LightweightCharts.LineStyle.Dashed,
                        axisLabelVisible: true,
                        title: `TP #${pos.ticket}`
                    });
                    this.modalPriceLines.push(tpLine);
                }
            });

            // Actualizar Marcadores de Operaciones Ejecutadas (Historial)
            const markers = [];
            botClosed.filter(p => p.symbol === this.modalLiveSymbol && p.closeTime).forEach(p => {
                markers.push({
                    time: p.closeTime,
                    position: p.profit >= 0 ? 'aboveBar' : 'belowBar',
                    color: p.profit >= 0 ? '#089981' : '#f23645',
                    shape: p.type === 'BUY' ? 'arrowUp' : 'arrowDown',
                    text: `${p.type} ${p.profit >= 0 ? '+' : ''}$${p.profit.toFixed(1)}`
                });
            });
            markers.sort((a, b) => a.time - b.time);
            if (typeof this.modalCandleSeries.setMarkers === 'function') {
                this.modalCandleSeries.setMarkers(markers);
            }
        }

        // Renderizar tabla inferior de órdenes del bot
        if (this.dom.modalTradesBody) {
            const allBotTrades = [
                ...botOpen.map(p => ({ ...p, status: 'OPEN', curOrExit: p.currentPrice, netProfit: p.profit })),
                ...botClosed.map(p => ({ ...p, status: 'CLOSED', curOrExit: p.closePrice, netProfit: p.profit }))
            ];

            if (allBotTrades.length === 0) {
                this.dom.modalTradesBody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:12px; color:#787b86;">Sin operaciones registradas para este bot.</td></tr>`;
            } else {
                this.dom.modalTradesBody.innerHTML = allBotTrades.map(p => {
                    const isOpen = p.status === 'OPEN';
                    const isBuy = p.type === 'BUY';
                    const pnlCls = p.netProfit >= 0 ? 'pnl-pos' : 'pnl-neg';
                    const statusTag = isOpen 
                        ? `<span class="mt5-tag buy" style="font-size:9px;">ABIERTA</span>` 
                        : `<span class="mt5-tag" style="background:#2a2e39; color:#787b86; font-size:9px;">CERRADA</span>`;

                    return `
                        <tr>
                            <td style="font-family:monospace; font-weight:bold;">#${p.ticket}</td>
                            <td>${statusTag}</td>
                            <td><span class="mt5-tag ${isBuy ? 'buy' : 'sell'}">${p.type}</span></td>
                            <td style="font-weight:bold;">${p.symbol}</td>
                            <td>${p.lots.toFixed(2)}</td>
                            <td>${p.openPrice.toFixed(2)}</td>
                            <td style="color:#f23645;">${p.sl > 0 ? p.sl.toFixed(2) : '--'}</td>
                            <td style="color:#089981;">${p.tp > 0 ? p.tp.toFixed(2) : '--'}</td>
                            <td style="font-family:monospace;">${p.curOrExit ? p.curOrExit.toFixed(2) : '--'}</td>
                            <td class="${pnlCls}" style="font-weight:bold;">${p.netProfit >= 0 ? '+' : ''}$${p.netProfit.toFixed(2)}</td>
                        </tr>
                    `;
                }).join('');
            }
        }
    }

    calcularLotajeParaBot(bot, sym, entryPrice, slPrice) {
        const spec = this.symbolSpecs[sym] || { contractSize: 1, pointVal: 1, digits: 2 };
        const riskMode = bot.riskMode || this.challengeConfig.riskMode || 'LOTS';
        const riskValue = bot.riskValue !== undefined ? bot.riskValue : (this.challengeConfig.riskValue || 0.10);

        if (riskMode === 'LOTS') {
            const fixedLots = Math.max(0.01, parseFloat(riskValue) || 0.10);
            return Math.min(20.0, Math.round(fixedLots * 100) / 100);
        }

        const symCount = (Array.isArray(bot.symbols) && bot.symbols.length > 0) ? bot.symbols.length : 1;
        const riskPct = (parseFloat(riskValue) || 1.0) / symCount;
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

    evaluarLogicaFlota() {
        if (!this.isRunning || this.account.status !== 'ACTIVE' || (this.modo247 && this.serverDisponible)) return;

        const activeBots = Object.values(this.botsCatalog).filter(b => b.enabled !== false);
        if (activeBots.length === 0) return;

        // Límite de órdenes concurrentes en cartera
        if (this.openPositions.length >= 12) return;

        activeBots.forEach(bot => {
            const stratType = bot.strategyType || bot.id || 'donchian_breakout';

            // Portafolio Cuantitativo V22 (EURUSD + XAUUSD - 4 Patrones)
            if (stratType === 'quant_portfolio_v22' || bot.id === 'port_v22_2assets') {
                QUANT_PORTFOLIO_V22_PATTERNS.forEach((pattern, patIdx) => {
                    const sym = pattern.symbol;
                    if (this.openPositions.some(p => p.magic === pattern.magic)) return;
                    const portOpen = this.openPositions.filter(p => p.magic >= 920000 && p.magic < 920004);
                    if (portOpen.length >= (bot.params.maxConcurrent || 4)) return;

                    let candles = this.multiAssetCandles[sym] || (this.symbol === sym ? this.currentCandles : null);
                    if (!candles || candles.length < 35) {
                        candles = this.generarVelasFallback(sym, 200);
                        this.multiAssetCandles[sym] = candles;
                    }

                    const curBar = candles[candles.length - 1];
                    if (!this.puedeOperar(pattern.magic, sym, curBar.time)) return;

                    const scaler = QUANT_PORTFOLIO_V22_SCALERS[sym];
                    const matchRes = this.evaluarPatronQuantPortfolio(candles, pattern, scaler);
                    if (matchRes && matchRes.match) {
                        if (candles._isSyntheticFallback) {
                            this._avisarVelasSinteticas(sym);
                            return;
                        }
                        const curPrice = candles[candles.length - 1].close;
                        const isBuy = matchRes.direction === 'BUY';
                        const slPrice = isBuy ? (curPrice - matchRes.atr * matchRes.slMult) : (curPrice + matchRes.atr * matchRes.slMult);
                        const tpPrice = isBuy ? (curPrice + matchRes.atr * matchRes.tpMult) : (curPrice - matchRes.atr * matchRes.tpMult);
                        const lots = this.calcularLotajeParaBotYPonderacion(bot, sym, curPrice, slPrice, pattern.weight);
                        const comment = `P#${patIdx + 1} ID:${pattern.id} [${sym}]`;
                        this.orderSend(sym, matchRes.direction, lots, curPrice, slPrice, tpPrice, comment, pattern.magic, bot.name, pattern.max_bars);
                        this.logJournal(`[PORTFOLIO TRADE] ${matchRes.direction} ${pattern.symbol} P#${patIdx + 1} (Magic #${pattern.magic}) | Lotes: ${lots.toFixed(2)} | Dist: ${matchRes.distance.toFixed(4)} <= ${pattern.tolerance}`);
                    }
                });
                return;
            }

            // Portafolio Multi-Estrategia H1 (XAUUSD + BTC-USD + ETH-USD + SOL-USD)
            if (stratType === 'quant_portfolio_h1' || bot.id === 'port_v22_2s' || bot.id === 'port_v21_btc_quad') {
                const symbols = (Array.isArray(bot.symbols) && bot.symbols.length > 0) ? bot.symbols : ['XAUUSD', 'BTC-USD'];
                symbols.forEach(sym => {
                    if (this.openPositions.some(p => p.symbol === sym && p.magic === bot.magic)) return;
                    let candles = this.multiAssetCandles[sym] || (this.symbol === sym ? this.currentCandles : null);
                    if (!candles || candles.length < 30) {
                        candles = this.generarVelasFallback(sym, 200);
                        this.multiAssetCandles[sym] = candles;
                    }

                    const curBar = candles[candles.length - 1];
                    const signalBar = candles[candles.length - 2];
                    const prevBar = candles[candles.length - 3];
                    if (!signalBar || !prevBar) return;
                    const curPrice = curBar.close;
                    const closedCandles = candles.slice(0, -1);
                    const atr = this.calcularATR(closedCandles, 14);
                    let signal = null, slPrice = 0, tpPrice = 0;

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

                    if (signal) {
                        if (candles._isSyntheticFallback) {
                            this._avisarVelasSinteticas(sym);
                            return;
                        }
                        const sigBarTime = signalBar.time;
                        if (!this.puedeOperar(bot.magic, sym, sigBarTime)) return;
                        const weight = 1 / Math.max(1, symbols.length);
                        const lots = this.calcularLotajeParaBotYPonderacion(bot, sym, curPrice, slPrice, weight);
                        const ticket = this.orderSend(sym, signal, lots, curPrice, slPrice, tpPrice, `[H1 Alpha] ${sym}`, bot.magic, bot.name, 24);
                        if (ticket) {
                            this.registrarOperacion(bot.magic, sym, sigBarTime);
                        }
                    }
                });
                return;
            }

            const symbols = Array.isArray(bot.symbols) && bot.symbols.length > 0 ? bot.symbols : [bot.symbol || 'BTC-USD'];
            symbols.forEach(sym => {
                // Verificar si ya tiene orden abierta en este activo para este bot
                const openForBotSym = this.openPositions.filter(p => p.symbol === sym && p.magic === bot.magic);
                if (openForBotSym.length >= (bot.maxOpenPerAsset || 1)) return;

                let candles = this.multiAssetCandles[sym] || (this.symbol === sym ? this.currentCandles : null);
                if (!candles || candles.length < 25) {
                    candles = this.generarVelasFallback(sym, 200);
                    this.multiAssetCandles[sym] = candles;
                }

                const curBar = candles[candles.length - 1];
                const signalBar = candles[candles.length - 2];
                const prevBar = candles[candles.length - 3];
                if (!signalBar || !prevBar) return;
                if (!this.puedeOperar(bot.magic, sym, signalBar.time)) return;
                const curPrice = curBar.close;
                const closedCandles = candles.slice(0, -1);
                const atr = this.calcularATR(closedCandles, (bot.params && bot.params.atrPeriod) || 14);

                let signal = null;
                let slPrice = 0;
                let tpPrice = 0;

                const stratType = bot.strategyType || bot.id || 'donchian_breakout';

                if (stratType === 'donchian_breakout' || stratType === 'multiasset_champion' || stratType === 'gold_rush' || stratType === 'eurusd_vcp') {
                    const period = (bot.params && bot.params.donchianPeriod) || 20;
                    const lookback = candles.slice(-period - 2, -2);
                    if (lookback.length >= Math.min(period, 10)) {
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
                } else if (stratType === 'vcp_squeeze' || stratType === 'btc_vcp') {
                    const emaPeriod = (bot.params && bot.params.emaPeriod) || 200;
                    const emaVal = this.calcularEMA(closedCandles, Math.min(emaPeriod, closedCandles.length - 5));
                    const period = (bot.params && bot.params.donchianPeriod) || 20;
                    const lookback = candles.slice(-period - 2, -2);
                    if (lookback.length >= Math.min(period, 10)) {
                        const maxH = Math.max(...lookback.map(c => c.high));
                        const minL = Math.min(...lookback.map(c => c.low));
                        const slMult = (bot.params && bot.params.slAtrMult) || 1.25;
                        const tpMult = (bot.params && bot.params.tpAtrMult) || 3.2;

                        if (signalBar.close > emaVal && signalBar.high >= maxH && signalBar.close > prevBar.close) {
                            signal = 'BUY';
                            slPrice = curPrice - (atr * slMult);
                            tpPrice = curPrice + (atr * tpMult);
                        } else if (signalBar.close < emaVal && signalBar.low <= minL && signalBar.close < prevBar.close) {
                            signal = 'SELL';
                            slPrice = curPrice + (atr * slMult);
                            tpPrice = curPrice - (atr * tpMult);
                        }
                    }
                } else if (stratType === 'sqz_momentum') {
                    const slPct = ((bot.params && bot.params.slPct) || 2.0) / 100;
                    const tpPct = ((bot.params && bot.params.tpPct) || 4.5) / 100;
                    const lookback = candles.slice(-22, -2);
                    if (lookback.length >= 10) {
                        const maxHigh = Math.max(...lookback.map(c => c.high));
                        const minLow = Math.min(...lookback.map(c => c.low));
                        if (signalBar.close > maxHigh && signalBar.close > prevBar.close) {
                            signal = 'BUY';
                            slPrice = curPrice * (1 - slPct);
                            tpPrice = curPrice * (1 + tpPct);
                        } else if (signalBar.close < minLow && signalBar.close < prevBar.close) {
                            signal = 'SELL';
                            slPrice = curPrice * (1 + slPct);
                            tpPrice = curPrice * (1 - tpPct);
                        }
                    }
                } else if (stratType === 'ema_cross' || stratType === 'cruce_ema') {
                    const fast = (bot.params && bot.params.fastPeriod) || 20;
                    const slow = (bot.params && bot.params.slowPeriod) || 50;
                    const emaFastCur = this.calcularEMA(closedCandles, fast);
                    const emaSlowCur = this.calcularEMA(closedCandles, slow);
                    const prevSlice = closedCandles.slice(0, -1);
                    const emaFastPrev = this.calcularEMA(prevSlice, fast);
                    const emaSlowPrev = this.calcularEMA(prevSlice, slow);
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
                } else if (stratType === 'rsi_reversion' || stratType === 'rsi') {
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

                if (signal) {
                    if (candles._isSyntheticFallback) {
                        this._avisarVelasSinteticas(sym);
                        return;
                    }
                    if (this.puedeOperar(bot.magic, sym, signalBar.time)) {
                        const lots = this.calcularLotajeParaBot(bot, sym, curPrice, slPrice);
                        const ticket = this.orderSend(sym, signal, lots, curPrice, slPrice, tpPrice, `[${bot.name}] Signal`, bot.magic, bot.name);
                        if (ticket) {
                            this.registrarOperacion(bot.magic, sym, signalBar.time);
                        }
                    }
                }
            });
        });
    }

    logJournal(msg) {
        const timeStr = new Date().toLocaleTimeString();
        this.journalLogs.unshift({ time: timeStr, msg });
        if (this.journalLogs.length > 200) this.journalLogs.pop();

        if (this.dom.journalContainer) {
            this.dom.journalContainer.innerHTML = this.journalLogs.map(l => 
                `<div class="mt5-journal-entry"><span class="mt5-log-time">${l.time}</span> <span class="mt5-log-msg">${l.msg}</span></div>`
            ).join('');
        }
    }

    // =========================================================================
    // MATEMÁTICAS CUANTITATIVAS AUXILIARES
    // =========================================================================
    calcularATR(candles, period = 14) {
        if (!candles || candles.length < period + 1) return 10.0;
        let sum = 0;
        for (let i = candles.length - period; i < candles.length; i++) {
            const c = candles[i];
            const prev = candles[i - 1];
            const tr = Math.max(c.high - c.low, Math.abs(c.high - prev.close), Math.abs(c.low - prev.close));
            sum += tr;
        }
        return sum / period;
    }

    calcularEMA(candles, period = 200) {
        if (!candles || candles.length < period) return candles[candles.length - 1]?.close || 1;
        const k = 2 / (period + 1);
        let ema = candles[0].close;
        for (let i = 1; i < candles.length; i++) {
            ema = (candles[i].close * k) + (ema * (1 - k));
        }
        return ema;
    }

    calcularEMAPrecisa(candles, period) {
        return this.calcularEMA(candles, period);
    }

    calcularRSI(candles, period = 14) {
        if (!candles || candles.length < period + 1) return 50.0;
        let avgGain = 0, avgLoss = 0;
        for (let i = 1; i <= period; i++) {
            const diff = candles[i].close - candles[i - 1].close;
            if (diff >= 0) avgGain += diff;
            else avgLoss += Math.abs(diff);
        }
        avgGain /= period;
        avgLoss /= period;
        for (let i = period + 1; i < candles.length; i++) {
            const diff = candles[i].close - candles[i - 1].close;
            avgGain = ((avgGain * (period - 1)) + (diff > 0 ? diff : 0)) / period;
            avgLoss = ((avgLoss * (period - 1)) + (diff < 0 ? Math.abs(diff) : 0)) / period;
        }
        if (avgLoss <= 1e-12) return 100.0;
        return 100.0 - (100.0 / (1.0 + (avgGain / avgLoss)));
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

        // 1. Extraer velas cerradas previas (1..w)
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

        // 2. Construir vector de características (42 dimensiones)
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

        // 3. Distancia Euclidiana contra el Centroide del patrón
        const offset = pattern.centroid_offset;
        let sqSum = 0;
        for (let k = 0; k < 42; k++) {
            const diff = vec[k] - QUANT_PORTFOLIO_V22_CENTROIDS[offset + k];
            sqSum += diff * diff;
        }
        const distance = Math.sqrt(sqSum);

        // 4. Evaluación estricta contra el radio de tolerancia auditado
        if (distance <= pattern.tolerance) {
            return {
                match: true,
                distance: distance,
                direction: pattern.direction === 1 ? 'BUY' : 'SELL',
                tpMult: pattern.tp_multiplier,
                slMult: pattern.sl_multiplier,
                maxBars: pattern.max_bars || 12,
                atr: atr,
                weight: pattern.weight || 0.25
            };
        }

        return null;
    }

    calcularLotajeParaBotYPonderacion(bot, sym, entryPrice, slPrice, weight = 1.0) {
        const spec = this.symbolSpecs[sym] || { contractSize: 1, pointVal: 1, digits: 2 };
        const riskMode = bot.riskMode || this.challengeConfig.riskMode || 'LOTS';
        const riskValue = bot.riskValue !== undefined ? bot.riskValue : (this.challengeConfig.riskValue || 0.10);

        if (riskMode === 'LOTS') {
            const baseLots = Math.max(0.01, parseFloat(riskValue) || 0.10);
            const weightedLots = baseLots * weight;
            return Math.max(0.01, Math.min(20.0, Math.round(weightedLots * 100) / 100));
        }

        // Modo Porcentaje (%)
        const riskPct = (parseFloat(riskValue) || 1.5) * weight;
        const botCapital = (bot.allocatedCapital && bot.allocatedCapital > 0)
            ? bot.allocatedCapital
            : (this.account.balance / Math.max(1, Object.keys(this.botsCatalog).length));
        const riskUSD = (riskPct / 100) * botCapital;
        const slDist = Math.abs(entryPrice - slPrice);
        if (slDist <= 0) return 0.01;

        let lots = riskUSD / (slDist * spec.pointVal);
        lots = Math.max(0.01, Math.min(20.0, Math.round(lots * 100) / 100));
        return lots;
    }

    async precargarVelasMultiActivo(symbols, timeframe = '15m') {
        if (!Array.isArray(symbols)) return;
        for (const sym of symbols) {
            if (!this.multiAssetCandles[sym] || this.multiAssetCandles[sym].length < 30) {
                // 1. Intentar vía Tauri invoke primero (rápido y nativo en Desktop)
                try {
                    const invoke = (window.__TAURI__ && window.__TAURI__.core) ? window.__TAURI__.core.invoke : (window.__TAURI__ ? window.__TAURI__.invoke : null);
                    if (invoke) {
                        const data = await invoke('cargar_historial', { simbolo: sym, intervalo: timeframe });
                        if (Array.isArray(data) && data.length > 20) {
                            this.multiAssetCandles[sym] = data;
                            continue;
                        }
                    }
                } catch (e) {}

                // 2. Fallback HTTP Bridge
                try {
                    const { httpUrl } = (typeof getMt5BridgeConfig === 'function') ? getMt5BridgeConfig() : { httpUrl: 'http://127.0.0.1:8765' };
                    const res = await fetch(`${httpUrl}/api/history?symbol=${encodeURIComponent(sym)}&interval=${encodeURIComponent(timeframe)}&count=200`);
                    if (res.ok) {
                        const data = await res.json();
                        if (Array.isArray(data) && data.length > 20) {
                            this.multiAssetCandles[sym] = data;
                            console.log(`[QuantVisor Fleet] Velas precargadas para ${sym} (${timeframe}): ${data.length} velas.`);
                            continue;
                        }
                    }
                } catch (e) {}

                // 3. Fallback sintético garantizado
                if (!this.multiAssetCandles[sym] || this.multiAssetCandles[sym].length < 30) {
                    this.multiAssetCandles[sym] = this.generarVelasFallback(sym, 200);
                }
            }
        }
    }

    async actualizarVelasFlotaBackground() {
        if (this.isSyncingBackgroundCandles) return;
        this.isSyncingBackgroundCandles = true;

        try {
            const activeBots = Object.values(this.botsCatalog).filter(b => b.enabled !== false);
            if (activeBots.length === 0) return;

            const invoke = (window.__TAURI__ && window.__TAURI__.core) ? window.__TAURI__.core.invoke : (window.__TAURI__ ? window.__TAURI__.invoke : null);
            const { httpUrl } = (typeof getMt5BridgeConfig === 'function') 
                ? getMt5BridgeConfig() 
                : { httpUrl: 'http://127.0.0.1:8765' };

            // Recolectar pares únicos de (simbolo, timeframe) para todos los bots activos
            const targets = new Map();
            activeBots.forEach(bot => {
                const tf = bot.timeframe || '15m';
                const syms = Array.isArray(bot.symbols) && bot.symbols.length > 0 ? bot.symbols : [bot.symbol || 'EURUSD'];
                syms.forEach(sym => {
                    targets.set(`${sym}_${tf}`, { sym, tf });
                });
            });

            for (const [key, { sym, tf }] of targets) {
                let loaded = false;

                // 1. Intentar Tauri invoke('cargar_historial')
                if (invoke) {
                    try {
                        const data = await invoke('cargar_historial', { simbolo: sym, intervalo: tf });
                        if (Array.isArray(data) && data.length > 20) {
                            this.multiAssetCandles[sym] = data;
                            loaded = true;
                        }
                    } catch (e) {}
                }

                // 2. Intentar HTTP Bridge si no cargó por Tauri
                if (!loaded) {
                    try {
                        const res = await fetch(`${httpUrl}/api/history?symbol=${encodeURIComponent(sym)}&interval=${encodeURIComponent(tf)}&count=150`);
                        if (res.ok) {
                            const data = await res.json();
                            if (Array.isArray(data) && data.length > 20) {
                                this.multiAssetCandles[sym] = data;
                                loaded = true;
                            }
                        }
                    } catch (e) {}
                }

                // 3. Garantizar siempre velas válidas en memoria para que ningún bot quede sin datos
                if (!this.multiAssetCandles[sym] || this.multiAssetCandles[sym].length < 35) {
                    this.multiAssetCandles[sym] = this.generarVelasFallback(sym, 200);
                }

                if (this.multiAssetCandles[sym] && this.multiAssetCandles[sym].length > 0) {
                    const latestPrice = this.multiAssetCandles[sym][this.multiAssetCandles[sym].length - 1].close;
                    if (this.assetMatrix[sym]) {
                        this.assetMatrix[sym].price = latestPrice;
                        this.assetMatrix[sym].lastUpdate = Date.now();
                    }
                }
            }
        } catch (err) {
            console.warn('[QuantVisor Fleet] Error en background candle sync:', err);
        } finally {
            this.isSyncingBackgroundCandles = false;
        }
    }

    generarVelasFallback(sym = 'BTC-USD', count = 300) {
        let basePrice = 100;
        const s = (sym || '').toUpperCase();
        if (s.includes('BTC')) basePrice = 83000;
        else if (s.includes('ETH')) basePrice = 3500;
        else if (s.includes('SOL')) basePrice = 180;
        else if (s.includes('XAU') || s.includes('GOLD')) basePrice = 2650;
        else if (s.includes('EUR')) basePrice = 1.085;
        else if (s.includes('NASDAQ') || s.includes('QQQ')) basePrice = 20500;
        else if (s.includes('SP500') || s.includes('SPY')) basePrice = 5800;

        let now = Math.floor(Date.now() / 1000) - count * 3600;
        const candles = [];
        let price = basePrice;
        for (let i = 0; i < count; i++) {
            const delta = (Math.random() - 0.49) * (basePrice * 0.006);
            const open = price;
            const close = open + delta;
            const high = Math.max(open, close) + Math.random() * (basePrice * 0.003);
            const low = Math.min(open, close) - Math.random() * (basePrice * 0.003);
            const volume = Math.floor(Math.random() * 400) + 50;
            const digits = s.includes('EUR') ? 5 : 2;
            candles.push({
                time: now + (i * 3600),
                open: parseFloat(open.toFixed(digits)),
                high: parseFloat(high.toFixed(digits)),
                low: parseFloat(low.toFixed(digits)),
                close: parseFloat(close.toFixed(digits)),
                volume: volume
            });
            price = close;
        }
        candles._isSyntheticFallback = true;
        return candles;
    }
}

// Instanciar globalmente
function inicializarMT5EmulatorGlobal() {
    if (!window.MT5Emulator) {
        window.MT5Emulator = new MT5VirtualEmulator();
        window.mt5Emulator = window.MT5Emulator;
    }
    if (window.StrategyTester && typeof window.StrategyTester.poblarSelectoresEstrategia === 'function') {
        window.StrategyTester.poblarSelectoresEstrategia();
    }
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarMT5EmulatorGlobal);
} else {
    inicializarMT5EmulatorGlobal();
}
