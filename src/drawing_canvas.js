/**
 * Motor de Dibujo Vectorial Completo estilo TradingView (Versión 7)
 * Sincroniza un Canvas HTML5 2D transparente sobre Lightweight Charts
 * Incluye selección interactiva, edición por arrastre de anclas/dibujos, borrado individual,
 * modal editable de parámetros y ETIQUETAS FLOTANTES INTERACTIVAS EN EL GRÁFICO (Stop, PyG/Cantidad, Target).
 */

function formatPrice(price) {
    if (price === undefined || price === null || isNaN(price)) return '0.00';
    const absP = Math.abs(price);
    if (absP === 0) return '0.00';
    if (absP < 0.0001) return price.toFixed(8);
    if (absP < 0.01) return price.toFixed(6);
    if (absP < 1) return price.toFixed(4);
    return price.toFixed(2);
}

window.DrawingEngine = class DrawingEngine {
    constructor(containerId, chart, mainSeries) {
        this.container = document.getElementById(containerId);
        this.chart = chart;
        this.mainSeries = mainSeries;
        this.candles = [];
        
        this.canvas = document.createElement('canvas');
        this.canvas.style.position = 'absolute';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.zIndex = '25';
        this.canvas.style.pointerEvents = 'none';
        if (this.container) this.container.appendChild(this.canvas);

        // Contenedor HTML para etiquetas flotantes editables (Posición Larga / Corta)
        this.positionOverlaysContainer = document.createElement('div');
        this.positionOverlaysContainer.id = 'position-overlays-container';
        this.positionOverlaysContainer.style.position = 'absolute';
        this.positionOverlaysContainer.style.top = '0';
        this.positionOverlaysContainer.style.left = '0';
        this.positionOverlaysContainer.style.width = '100%';
        this.positionOverlaysContainer.style.height = '100%';
        this.positionOverlaysContainer.style.pointerEvents = 'none';
        this.positionOverlaysContainer.style.zIndex = '28';
        if (this.container) this.container.appendChild(this.positionOverlaysContainer);
        
        // Barra flotante de acción rápida de dibujo (TradingView Floating Toolbar)
        this.floatingActionBar = document.createElement('div');
        this.floatingActionBar.id = 'drawing-floating-action-bar';
        if (this.container) this.container.appendChild(this.floatingActionBar);
        
        this.ctx = this.canvas.getContext('2d');
        this.drawings = [];
        this.activeTool = null;
        this.firstPoint = null;
        this.secondPoint = null;
        this.hoverPoint = null;
        this.brushPoints = [];
        this.isDrawingBrush = false;

        // Estado de selección y arrastre de dibujos / anclas
        this.selectedDrawing = null;
        this.isDraggingAnchor = false;
        this.draggedAnchorInfo = null;
        this.isDraggingDrawing = false;
        this.dragStartMouse = null;
        this.dragStartItemP1 = null;
        this.dragStartItemP2 = null;
        this.dragStartPoints = null;
        this.contextMenu = null;

        // Configuración del Perfil de Volumen del Rango Visible (VRVP)
        this.vrvpData = null; // { candles, numRows: 24, valueAreaPct: 70, enabled: false }
        this.onChangeCallback = null;

        // Modo Imán (Magnet Mode: Enganche automático a High/Low/Close/Open de velas)
        this.magnetMode = false;
        this.magnetPoint = null;

        this.resize();
        if (this.container && typeof ResizeObserver !== 'undefined') {
            this._resizeObserver = new ResizeObserver(() => this.resize());
            this._resizeObserver.observe(this.container);
        }
        if (this.chart && this.chart.timeScale() && typeof this.chart.timeScale().subscribeVisibleLogicalRangeChange === 'function') {
            this._rangeChangeCb = () => this.redraw();
            this.chart.timeScale().subscribeVisibleLogicalRangeChange(this._rangeChangeCb);
        }

        this.initInteractionEvents();
    }

    notifyChange() {
        if (typeof this.onChangeCallback === 'function') {
            try {
                this.onChangeCallback(this.exportDrawings());
            } catch (e) {
                console.error("Error al notificar cambio en DrawingEngine:", e);
            }
        }
    }

    setCandles(candles) {
        this.candles = Array.isArray(candles) ? candles : [];
    }

    resize() {
        if (!this.container) return;
        this.canvas.width = this.container.clientWidth;
        this.canvas.height = this.container.clientHeight;
        this.redraw();
    }

    ensureId(item) {
        if (!item.id) {
            item.id = 'draw_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        }
        if (item.p1 && item.p1.logical !== undefined) delete item.p1.logical;
        if (item.p2 && item.p2.logical !== undefined) delete item.p2.logical;
        if (Array.isArray(item.points)) {
            item.points.forEach(p => { if (p && p.logical !== undefined) delete p.logical; });
        }
        return item;
    }

    setTool(toolName) {
        this.activeTool = toolName;
        this.firstPoint = null;
        this.secondPoint = null;
        this.hoverPoint = null;
        this.brushPoints = [];
        this.selectedDrawing = null;
        this.hideContextMenu();
        this.canvas.style.pointerEvents = toolName ? 'auto' : (this.drawings.length > 0 ? 'auto' : 'none');
        this.redraw();
    }

    toggleMagnet() {
        this.magnetMode = !this.magnetMode;
        const btn = document.getElementById('btn-magnet');
        if (btn) btn.classList.toggle('active', this.magnetMode);
        const sheetBtn = document.getElementById('sheet-btn-magnet');
        if (sheetBtn) sheetBtn.textContent = `Modo Imán: ${this.magnetMode ? 'ON' : 'OFF'}`;
        if (!this.magnetMode) this.magnetPoint = null;
        this.redraw();
        return this.magnetMode;
    }

    snapToCandle(mouseX, mouseY) {
        if (!this.magnetMode || !this.chart || !this.mainSeries) {
            this.magnetPoint = null;
            return this.pixelToMarket(mouseX, mouseY);
        }

        const timeScale = this.chart.timeScale();
        if (!timeScale) {
            this.magnetPoint = null;
            return this.pixelToMarket(mouseX, mouseY);
        }

        const candles = (this.candles && this.candles.length > 0)
            ? this.candles
            : (this.vrvpData && this.vrvpData.candles ? this.vrvpData.candles : (window.historialVelas || []));

        if (!candles || candles.length === 0) {
            this.magnetPoint = null;
            return this.pixelToMarket(mouseX, mouseY);
        }

        const logical = typeof timeScale.coordinateToLogical === 'function'
            ? timeScale.coordinateToLogical(mouseX)
            : null;

        let nearestCandle = null;

        if (logical !== null) {
            const idx = Math.max(0, Math.min(candles.length - 1, Math.round(logical)));
            nearestCandle = candles[idx];
        } else {
            let minDistanceX = Infinity;
            for (let i = 0; i < candles.length; i++) {
                const cX = timeScale.timeToCoordinate(candles[i].time);
                if (cX !== null) {
                    const d = Math.abs(mouseX - cX);
                    if (d < minDistanceX) {
                        minDistanceX = d;
                        nearestCandle = candles[i];
                    }
                }
            }
        }

        if (!nearestCandle) {
            this.magnetPoint = null;
            return this.pixelToMarket(mouseX, mouseY);
        }

        const o = nearestCandle.open !== undefined ? nearestCandle.open : nearestCandle.value;
        const h = nearestCandle.high !== undefined ? nearestCandle.high : nearestCandle.value;
        const l = nearestCandle.low !== undefined ? nearestCandle.low : nearestCandle.value;
        const c = nearestCandle.close !== undefined ? nearestCandle.close : nearestCandle.value;

        const candidates = [
            { price: h, label: 'H' },
            { price: l, label: 'L' },
            { price: c, label: 'C' },
            { price: o, label: 'O' }
        ];

        let bestCand = candidates[0];
        let bestDistY = Infinity;
        let bestCoordY = mouseY;

        candidates.forEach(cand => {
            const coordY = this.mainSeries.priceToCoordinate(cand.price);
            if (coordY !== null) {
                const distY = Math.abs(mouseY - coordY);
                if (distY < bestDistY) {
                    bestDistY = distY;
                    bestCand = cand;
                    bestCoordY = coordY;
                }
            }
        });

        const snappedX = timeScale.timeToCoordinate(nearestCandle.time) ?? mouseX;

        this.magnetPoint = {
            x: snappedX,
            y: bestCoordY,
            time: nearestCandle.time,
            price: bestCand.price,
            level: bestCand.label
        };

        return {
            time: nearestCandle.time,
            price: bestCand.price,
            snapped: true
        };
    }

    clearDrawings() {
        this.drawings = [];
        this.firstPoint = null;
        this.secondPoint = null;
        this.hoverPoint = null;
        this.brushPoints = [];
        this.selectedDrawing = null;
        this.hideContextMenu();
        this.redraw();
        this.notifyChange();
    }

    exportDrawings() {
        const clean = this.drawings.map(d => {
            const copy = { ...d };
            delete copy._avwapCache;
            return copy;
        });
        return JSON.parse(JSON.stringify(clean));
    }

    getCachedAnchoredVWAP(item) {
        if (!item || !item.p1 || !this.candles || this.candles.length === 0 || !window.IndicatorsEngine) {
            return [];
        }
        const anchorTime = item.p1.time;
        const mult1 = item.mult1 || 1.0;
        const mult2 = item.mult2 || 2.0;
        const candlesLen = this.candles.length;
        const lastCandleClose = this.candles[candlesLen - 1]?.close;

        if (item._avwapCache &&
            item._avwapCache.anchorTime === anchorTime &&
            item._avwapCache.mult1 === mult1 &&
            item._avwapCache.mult2 === mult2 &&
            item._avwapCache.candlesLen === candlesLen &&
            item._avwapCache.lastCandleClose === lastCandleClose) {
            return item._avwapCache.data;
        }

        const data = window.IndicatorsEngine.calcularAnchoredVWAP(this.candles, anchorTime, [mult1, mult2]) || [];
        item._avwapCache = {
            anchorTime,
            mult1,
            mult2,
            candlesLen,
            lastCandleClose,
            data
        };
        return data;
    }

    importDrawings(drawingsArray) {
        if (typeof drawingsArray === 'string') {
            try { drawingsArray = JSON.parse(drawingsArray); } catch(e) { drawingsArray = []; }
        }
        this.drawings = Array.isArray(drawingsArray) ? drawingsArray.map(d => this.ensureId(d)) : [];
        this.selectedDrawing = null;
        this.redraw();
    }

    undo() {
        if (this.drawings.length > 0) {
            const popped = this.drawings.pop();
            if (this.selectedDrawing && (this.selectedDrawing === popped || this.selectedDrawing.id === popped.id)) {
                this.selectedDrawing = null;
            }
            this.hideContextMenu();
            this.redraw();
            this.notifyChange();
        }
    }

    getSelectedDrawing() {
        return this.selectedDrawing;
    }

    deleteDrawing(drawing) {
        if (!drawing) return;
        const targetId = drawing.id;
        this.drawings = this.drawings.filter(d => {
            if (d === drawing) return false;
            if (targetId && d.id && d.id === targetId) return false;
            return true;
        });
        if (this.selectedDrawing === drawing || (targetId && this.selectedDrawing && this.selectedDrawing.id === targetId)) {
            this.selectedDrawing = null;
        }
        this.hideContextMenu();
        this.hideFloatingActionBar();
        this.redraw();
        this.notifyChange();
    }

    deleteSelectedDrawing() {
        if (!this.selectedDrawing) return;
        this.deleteDrawing(this.selectedDrawing);
    }

    duplicateDrawing(drawing) {
        if (!drawing) return;
        const dup = JSON.parse(JSON.stringify(drawing));
        dup.id = 'draw_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        if (dup.p1 && typeof dup.p1.price === 'number') dup.p1.price *= 1.002;
        if (dup.p2 && typeof dup.p2.price === 'number') dup.p2.price *= 1.002;
        if (Array.isArray(dup.points)) {
            dup.points.forEach(p => { if (p && typeof p.price === 'number') p.price *= 1.002; });
        }
        this.drawings.push(dup);
        this.selectedDrawing = dup;
        this.updateFloatingActionBar();
        this.redraw();
        this.notifyChange();
    }

    duplicateSelectedDrawing() {
        if (!this.selectedDrawing) return;
        this.duplicateDrawing(this.selectedDrawing);
    }


    getDrawingTypeLabel(drawing) {
        if (!drawing) return 'Dibujo';
        switch (drawing.type) {
            case 'trend':
            case 'trendline': return '╱ Línea de Tendencia';
            case 'ray': return '↗️ Rayo Extendido';
            case 'horzline': return '── Línea Horizontal';
            case 'vertline': return '┊ Línea Vertical';
            case 'rectangle': return '⬛ Zona / Rectángulo';
            case 'ellipse': return '⭕ Elipse';
            case 'fibo': return '📐 Retroceso Fibonacci';
            case 'fibext': return '📊 Extensión Fibonacci';
            case 'brush': return '✏️ Pincel Trazo Libre';
            case 'text':
            case 'callout': return '📝 Anotación de Texto';
            case 'pricetag': return '📍 Etiqueta de Precio';
            case 'longpos': return '🟢 Posición Larga (Long)';
            case 'shortpos': return '🔴 Posición Corta (Short)';
            case 'ruler': return '📏 Regla de Medición';
            case 'avwap': return '⚓ Anchored VWAP (AVWAP)';
            default: return 'Dibujo';
        }
    }

    getDrawingTypeShort(drawing) {
        if (!drawing) return 'Dibujo';
        switch (drawing.type) {
            case 'trend':
            case 'trendline': return 'Tendencia';
            case 'ray': return 'Rayo';
            case 'horzline': return 'Horizontal';
            case 'vertline': return 'Vertical';
            case 'rectangle': return 'Rectángulo';
            case 'ellipse': return 'Elipse';
            case 'fibo': return 'Fibonacci';
            case 'fibext': return 'Ext. Fib';
            case 'brush': return 'Pincel';
            case 'text':
            case 'callout': return 'Texto';
            case 'pricetag': return 'Etiqueta';
            case 'longpos': return 'Long';
            case 'shortpos': return 'Short';
            case 'ruler': return 'Regla';
            case 'avwap': return 'AVWAP';
            default: return 'Dibujo';
        }
    }

    // MODAL DE EDICIÓN DE PARÁMETROS PROPIOS DE CADA DIBUJO
    editDrawingParams(drawing) {
        if (!drawing) drawing = this.selectedDrawing;
        if (!drawing) return;

        this.hideContextMenu();

        let modal = document.getElementById('drawing-params-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'drawing-params-modal';
            modal.style.position = 'fixed';
            modal.style.top = '0';
            modal.style.left = '0';
            modal.style.width = '100vw';
            modal.style.height = '100vh';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.65)';
            modal.style.backdropFilter = 'blur(4px)';
            modal.style.display = 'flex';
            modal.style.alignItems = 'center';
            modal.style.justifyContent = 'center';
            modal.style.zIndex = '10000';
            document.body.appendChild(modal);
        }

        const typeTitle = this.getDrawingTypeLabel(drawing);
        const t = drawing.type;

        let fieldsHTML = '';

        if (t === 'longpos' || t === 'shortpos') {
            const isLong = (t === 'longpos');
            const entryP = drawing.p1 ? drawing.p1.price : 0;
            const targetP = drawing.targetPrice !== undefined ? drawing.targetPrice : (drawing.p2 ? drawing.p2.price : entryP);
            let defaultStopP = drawing.stopPrice;
            if (defaultStopP === undefined) {
                const diff = Math.abs(targetP - entryP);
                defaultStopP = isLong ? entryP - diff : entryP + diff;
            }
            const qty = drawing.quantity !== undefined ? drawing.quantity : 1.0;
            const riskDist = Math.abs(entryP - defaultStopP);
            const rewardDist = Math.abs(targetP - entryP);
            const rrRatio = riskDist > 0 ? (rewardDist / riskDist).toFixed(2) : '1.00';

            fieldsHTML = `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Precio Entrada:</label>
                    <input type="number" id="edit-draw-entry" value="${entryP}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:150px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#089981; font-size:12px; font-weight:bold;">Precio Take Profit:</label>
                    <input type="number" id="edit-draw-target" value="${targetP}" step="any" style="background:#131722; border:1px solid #089981; color:#089981; font-weight:bold; padding:5px 8px; border-radius:4px; width:150px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#f23645; font-size:12px; font-weight:bold;">Precio Stop Loss:</label>
                    <input type="number" id="edit-draw-stop" value="${defaultStopP}" step="any" style="background:#131722; border:1px solid #f23645; color:#f23645; font-weight:bold; padding:5px 8px; border-radius:4px; width:150px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; background:#131722; padding:6px 10px; border-radius:4px; border:1px solid #2a2e39;">
                    <span style="font-size:11px; color:#787b86;">Ratio Riesgo / Beneficio (R:R):</span>
                    <span id="edit-draw-rr-display" style="font-size:12px; font-weight:bold; color:#ffeb3b;">1 : ${rrRatio}</span>
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#00bcd4; font-size:12px;">Cantidad (Lotes/Qty):</label>
                    <input type="number" id="edit-draw-qty" value="${qty}" step="any" style="background:#131722; border:1px solid #00bcd4; color:#00bcd4; padding:5px 8px; border-radius:4px; width:150px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Color del Borde:</label>
                    <input type="color" id="edit-draw-color" value="${drawing.color || (isLong ? '#089981' : '#f23645')}" style="background:none; border:none; width:40px; height:26px; cursor:pointer;">
                </div>
                <div style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-locked" ${drawing.locked ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-locked" style="color:#d1d4dc; font-size:12px; cursor:pointer;">🔒 Bloquear posición en el gráfico</label>
                </div>
            `;
        } else if (t === 'horzline') {
            const priceVal = drawing.p1 ? drawing.p1.price : 0;
            fieldsHTML = `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Precio exacto:</label>
                    <input type="number" id="edit-draw-price1" value="${priceVal}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Color del trazo:</label>
                    <input type="color" id="edit-draw-color" value="${drawing.color || '#ff9800'}" style="background:none; border:none; width:40px; height:26px; cursor:pointer;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Grosor de línea:</label>
                    <select id="edit-draw-width" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                        <option value="1" ${(drawing.lineWidth || 1.5) == 1 ? 'selected' : ''}>1 px (Fina)</option>
                        <option value="1.5" ${(drawing.lineWidth || 1.5) == 1.5 ? 'selected' : ''}>1.5 px (Normal)</option>
                        <option value="2" ${(drawing.lineWidth || 1.5) == 2 ? 'selected' : ''}>2 px (Media)</option>
                        <option value="3" ${(drawing.lineWidth || 1.5) == 3 ? 'selected' : ''}>3 px (Gruesa)</option>
                        <option value="4" ${(drawing.lineWidth || 1.5) == 4 ? 'selected' : ''}>4 px (Muy gruesa)</option>
                    </select>
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Estilo de línea:</label>
                    <select id="edit-draw-style" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                        <option value="solid" ${drawing.lineStyle === 'solid' ? 'selected' : ''}>Sólida ───────</option>
                        <option value="dashed" ${drawing.lineStyle === 'dashed' || !drawing.lineStyle ? 'selected' : ''}>Discontinua ╌╌╌╌</option>
                        <option value="dotted" ${drawing.lineStyle === 'dotted' ? 'selected' : ''}>Punteada •••••••</option>
                    </select>
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Texto / Etiqueta:</label>
                    <input type="text" id="edit-draw-text" value="${drawing.text || ''}" placeholder="Ej: Soporte Clave, Resistencia" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                <div style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-locked" ${drawing.locked ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-locked" style="color:#d1d4dc; font-size:12px; cursor:pointer;">🔒 Bloquear posición</label>
                </div>
            `;
        } else if (t === 'trend' || t === 'trendline' || t === 'ray' || t === 'vertline') {
            const p1Val = drawing.p1 ? drawing.p1.price : 0;
            const p2Val = drawing.p2 ? drawing.p2.price : 0;
            fieldsHTML = `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Precio Punto 1:</label>
                    <input type="number" id="edit-draw-price1" value="${p1Val}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                ${t !== 'vertline' ? `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Precio Punto 2:</label>
                    <input type="number" id="edit-draw-price2" value="${p2Val}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>` : ''}
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Color del trazo:</label>
                    <input type="color" id="edit-draw-color" value="${drawing.color || '#2962ff'}" style="background:none; border:none; width:40px; height:26px; cursor:pointer;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Grosor de línea:</label>
                    <select id="edit-draw-width" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                        <option value="1" ${(drawing.lineWidth || 2) == 1 ? 'selected' : ''}>1 px (Fina)</option>
                        <option value="2" ${(drawing.lineWidth || 2) == 2 ? 'selected' : ''}>2 px (Normal)</option>
                        <option value="3" ${(drawing.lineWidth || 2) == 3 ? 'selected' : ''}>3 px (Gruesa)</option>
                        <option value="4" ${(drawing.lineWidth || 2) == 4 ? 'selected' : ''}>4 px (Muy gruesa)</option>
                    </select>
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Estilo:</label>
                    <select id="edit-draw-style" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                        <option value="solid" ${!drawing.lineStyle || drawing.lineStyle === 'solid' ? 'selected' : ''}>Sólida ───────</option>
                        <option value="dashed" ${drawing.lineStyle === 'dashed' ? 'selected' : ''}>Discontinua ╌╌╌╌</option>
                        <option value="dotted" ${drawing.lineStyle === 'dotted' ? 'selected' : ''}>Punteada •••••••</option>
                    </select>
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Texto / Anotación:</label>
                    <input type="text" id="edit-draw-text" value="${drawing.text || ''}" placeholder="Texto opcional" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                <div style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-locked" ${drawing.locked ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-locked" style="color:#d1d4dc; font-size:12px; cursor:pointer;">🔒 Bloquear posición</label>
                </div>
            `;
        } else if (t === 'rectangle' || t === 'ellipse') {
            const highP = Math.max(drawing.p1?.price || 0, drawing.p2?.price || 0);
            const lowP = Math.min(drawing.p1?.price || 0, drawing.p2?.price || 0);
            const opVal = drawing.fillOpacity !== undefined ? drawing.fillOpacity : 15;
            fieldsHTML = `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Precio Superior:</label>
                    <input type="number" id="edit-draw-price1" value="${highP}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Precio Inferior:</label>
                    <input type="number" id="edit-draw-price2" value="${lowP}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Color del borde:</label>
                    <input type="color" id="edit-draw-color" value="${drawing.color || '#089981'}" style="background:none; border:none; width:40px; height:26px; cursor:pointer;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Grosor del borde:</label>
                    <select id="edit-draw-width" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                        <option value="1" ${(drawing.lineWidth || 1.5) == 1 ? 'selected' : ''}>1 px</option>
                        <option value="1.5" ${(drawing.lineWidth || 1.5) == 1.5 ? 'selected' : ''}>1.5 px (Normal)</option>
                        <option value="2" ${(drawing.lineWidth || 1.5) == 2 ? 'selected' : ''}>2 px</option>
                        <option value="3" ${(drawing.lineWidth || 1.5) == 3 ? 'selected' : ''}>3 px</option>
                    </select>
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Opacidad relleno (%):</label>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <input type="range" id="edit-draw-fill-opacity" min="0" max="80" step="5" value="${opVal}" style="width:110px;">
                        <span id="edit-draw-fill-lbl" style="font-size:11px; color:#089981; font-weight:bold; width:35px;">${opVal}%</span>
                    </div>
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Etiqueta de Zona:</label>
                    <input type="text" id="edit-draw-text" value="${drawing.text || ''}" placeholder="Ej: Order Block, Oferta/Demanda" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                <div style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-locked" ${drawing.locked ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-locked" style="color:#d1d4dc; font-size:12px; cursor:pointer;">🔒 Bloquear posición</label>
                </div>
            `;
        } else if (t === 'fibo' || t === 'fibext') {
            const p1Val = drawing.p1 ? drawing.p1.price : 0;
            const p2Val = drawing.p2 ? drawing.p2.price : 0;
            fieldsHTML = `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Precio Nivel Base:</label>
                    <input type="number" id="edit-draw-price1" value="${p1Val}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Precio Nivel Extremo:</label>
                    <input type="number" id="edit-draw-price2" value="${p2Val}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Color de líneas:</label>
                    <input type="color" id="edit-draw-color" value="${drawing.color || '#2962ff'}" style="background:none; border:none; width:40px; height:26px; cursor:pointer;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Grosor de trazo:</label>
                    <select id="edit-draw-width" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                        <option value="1" ${(drawing.lineWidth || 1) == 1 ? 'selected' : ''}>1 px (Fina)</option>
                        <option value="1.5" ${(drawing.lineWidth || 1) == 1.5 ? 'selected' : ''}>1.5 px (Normal)</option>
                        <option value="2" ${(drawing.lineWidth || 1) == 2 ? 'selected' : ''}>2 px (Gruesa)</option>
                    </select>
                </div>
                <div style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-locked" ${drawing.locked ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-locked" style="color:#d1d4dc; font-size:12px; cursor:pointer;">🔒 Bloquear posición</label>
                </div>
            `;
        } else if (t === 'text' || t === 'callout' || t === 'pricetag') {
            const p1Val = drawing.p1 ? drawing.p1.price : 0;
            fieldsHTML = `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Contenido del Texto:</label>
                    <input type="text" id="edit-draw-text" value="${drawing.text || ''}" placeholder="Texto a mostrar" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:170px; font-size:12px;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Tamaño de fuente:</label>
                    <select id="edit-draw-fontsize" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:170px; font-size:12px;">
                        <option value="11" ${(drawing.fontSize || 12) == 11 ? 'selected' : ''}>11 px (Pequeño)</option>
                        <option value="13" ${(drawing.fontSize || 12) == 13 || (drawing.fontSize || 12) == 12 ? 'selected' : ''}>13 px (Normal)</option>
                        <option value="16" ${(drawing.fontSize || 12) == 16 ? 'selected' : ''}>16 px (Grande)</option>
                        <option value="20" ${(drawing.fontSize || 12) == 20 ? 'selected' : ''}>20 px (Titular)</option>
                    </select>
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Color del texto:</label>
                    <input type="color" id="edit-draw-color" value="${drawing.color || '#ffeb3b'}" style="background:none; border:none; width:40px; height:26px; cursor:pointer;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Nivel de Precio:</label>
                    <input type="number" id="edit-draw-price1" value="${p1Val}" step="any" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:170px; font-size:12px;">
                </div>
                <div style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-locked" ${drawing.locked ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-locked" style="color:#d1d4dc; font-size:12px; cursor:pointer;">🔒 Bloquear posición</label>
                </div>
            `;
        } else if (t === 'avwap') {
            fieldsHTML = `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Color línea AVWAP:</label>
                    <input type="color" id="edit-draw-color" value="${drawing.color || '#2962ff'}" style="background:none; border:none; width:40px; height:26px; cursor:pointer;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Grosor de trazo:</label>
                    <select id="edit-draw-width" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                        <option value="1.5" ${(drawing.lineWidth || 2) == 1.5 ? 'selected' : ''}>1.5 px (Fina)</option>
                        <option value="2" ${(drawing.lineWidth || 2) == 2 ? 'selected' : ''}>2 px (Normal)</option>
                        <option value="3" ${(drawing.lineWidth || 2) == 3 ? 'selected' : ''}>3 px (Gruesa)</option>
                    </select>
                </div>
                <div style="margin-bottom:10px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-showbands" ${drawing.showBands !== false ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-showbands" style="color:#d1d4dc; font-size:12px; cursor:pointer;">Mostrar Bandas de Desviación ±1σ y ±2σ</label>
                </div>
                <div style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-locked" ${drawing.locked ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-locked" style="color:#d1d4dc; font-size:12px; cursor:pointer;">🔒 Bloquear posición</label>
                </div>
            `;
        } else {
            // Caso general (brush, ruler, etc.)
            fieldsHTML = `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Color:</label>
                    <input type="color" id="edit-draw-color" value="${drawing.color || '#2962ff'}" style="background:none; border:none; width:40px; height:26px; cursor:pointer;">
                </div>
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Grosor:</label>
                    <select id="edit-draw-width" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                        <option value="1" ${(drawing.lineWidth || 2) == 1 ? 'selected' : ''}>1 px</option>
                        <option value="2" ${(drawing.lineWidth || 2) == 2 ? 'selected' : ''}>2 px</option>
                        <option value="3" ${(drawing.lineWidth || 2) == 3 ? 'selected' : ''}>3 px</option>
                    </select>
                </div>
                ${drawing.text !== undefined ? `
                <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <label style="color:#d1d4dc; font-size:12px;">Texto:</label>
                    <input type="text" id="edit-draw-text" value="${drawing.text || ''}" style="background:#131722; border:1px solid #363c4e; color:#fff; padding:5px 8px; border-radius:4px; width:160px; font-size:12px;">
                </div>` : ''}
                <div style="margin-bottom:6px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" id="edit-draw-locked" ${drawing.locked ? 'checked' : ''} style="cursor:pointer;">
                    <label for="edit-draw-locked" style="color:#d1d4dc; font-size:12px; cursor:pointer;">🔒 Bloquear posición</label>
                </div>
            `;
        }

        modal.innerHTML = `
            <div style="background:#1e222d; border:1px solid #2a2e39; border-radius:8px; width:380px; max-width:92vw; padding:16px; box-shadow:0 8px 32px rgba(0,0,0,0.7); color:#d1d4dc; font-family:-apple-system,BlinkMacSystemFont,Roboto,sans-serif;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #2a2e39; padding-bottom:10px; margin-bottom:14px;">
                    <h3 style="margin:0; font-size:14px; font-weight:700; color:#fff; display:flex; align-items:center; gap:6px;">
                        <span>⚙️</span><span>Ajustes: ${typeTitle}</span>
                    </h3>
                    <button id="modal-edit-draw-close" style="background:none; border:none; color:#787b86; font-size:18px; cursor:pointer; line-height:1;">&times;</button>
                </div>
                <div>
                    ${fieldsHTML}
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; border-top:1px solid #2a2e39; padding-top:12px;">
                    <button id="btn-edit-draw-delete" style="background:rgba(242,54,69,0.15); border:1px solid #f23645; color:#ff5252; padding:6px 12px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:600; display:flex; align-items:center; gap:5px;" title="Borrar este dibujo del gráfico de forma individual">
                        <span>🗑️</span><span>Eliminar</span>
                    </button>
                    <div style="display:flex; gap:8px;">
                        <button id="btn-edit-draw-cancel" style="background:#2a2e39; border:none; color:#d1d4dc; padding:6px 14px; border-radius:4px; cursor:pointer; font-size:12px;">Cancelar</button>
                        <button id="btn-edit-draw-apply" style="background:#2962ff; border:none; color:#fff; padding:6px 16px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:bold;">Guardar</button>
                    </div>
                </div>
            </div>
        `;

        modal.style.display = 'flex';

        // Escuchar cambios en slider de opacidad si existe
        const opSlider = document.getElementById('edit-draw-fill-opacity');
        const opLbl = document.getElementById('edit-draw-fill-lbl');
        if (opSlider && opLbl) {
            opSlider.oninput = (e) => { opLbl.textContent = `${e.target.value}%`; };
        }

        // Recalcular R:R dinámicamente si es RiskReward
        if (t === 'longpos' || t === 'shortpos') {
            const entryInput = document.getElementById('edit-draw-entry');
            const targetInput = document.getElementById('edit-draw-target');
            const stopInput = document.getElementById('edit-draw-stop');
            const rrLbl = document.getElementById('edit-draw-rr-display');
            const updateRR = () => {
                const en = parseFloat(entryInput.value) || 0;
                const tp = parseFloat(targetInput.value) || 0;
                const sl = parseFloat(stopInput.value) || 0;
                const r = Math.abs(en - sl);
                const w = Math.abs(tp - en);
                if (r > 0 && rrLbl) {
                    rrLbl.textContent = `1 : ${(w / r).toFixed(2)}`;
                }
            };
            if (entryInput && targetInput && stopInput) {
                entryInput.oninput = updateRR;
                targetInput.oninput = updateRR;
                stopInput.oninput = updateRR;
            }
        }

        const closeModal = () => { modal.style.display = 'none'; };

        document.getElementById('modal-edit-draw-close').onclick = closeModal;
        document.getElementById('btn-edit-draw-cancel').onclick = closeModal;

        // BOTÓN ELIMINAR DIBUJO DENTRO DEL MODAL
        document.getElementById('btn-edit-draw-delete').onclick = () => {
            closeModal();
            this.deleteDrawing(drawing);
        };

        // BOTÓN GUARDAR / APLICAR AJUSTES
        document.getElementById('btn-edit-draw-apply').onclick = () => {
            if (t === 'longpos' || t === 'shortpos') {
                const newEntry = parseFloat(document.getElementById('edit-draw-entry').value);
                const newTarget = parseFloat(document.getElementById('edit-draw-target').value);
                const newStop = parseFloat(document.getElementById('edit-draw-stop').value);
                const newQty = parseFloat(document.getElementById('edit-draw-qty').value);
                const newColor = document.getElementById('edit-draw-color').value;
                const newLocked = document.getElementById('edit-draw-locked').checked;

                if (!isNaN(newEntry) && drawing.p1) drawing.p1.price = newEntry;
                if (!isNaN(newTarget)) {
                    drawing.targetPrice = newTarget;
                    if (drawing.p2) drawing.p2.price = newTarget;
                }
                if (!isNaN(newStop)) drawing.stopPrice = newStop;
                if (!isNaN(newQty)) drawing.quantity = newQty;
                if (newColor) drawing.color = newColor;
                drawing.locked = newLocked;
            } else {
                const colorEl = document.getElementById('edit-draw-color');
                if (colorEl) drawing.color = colorEl.value;

                const widthEl = document.getElementById('edit-draw-width');
                if (widthEl) drawing.lineWidth = parseFloat(widthEl.value);

                const styleEl = document.getElementById('edit-draw-style');
                if (styleEl) drawing.lineStyle = styleEl.value;

                const textEl = document.getElementById('edit-draw-text');
                if (textEl) drawing.text = textEl.value;

                const fontEl = document.getElementById('edit-draw-fontsize');
                if (fontEl) drawing.fontSize = parseInt(fontEl.value);

                const opEl = document.getElementById('edit-draw-fill-opacity');
                if (opEl) drawing.fillOpacity = parseInt(opEl.value);

                const bandsEl = document.getElementById('edit-draw-showbands');
                if (bandsEl) drawing.showBands = bandsEl.checked;

                const lockEl = document.getElementById('edit-draw-locked');
                if (lockEl) drawing.locked = lockEl.checked;

                const price1El = document.getElementById('edit-draw-price1');
                if (price1El) {
                    const p1Val = parseFloat(price1El.value);
                    if (!isNaN(p1Val) && drawing.p1) drawing.p1.price = p1Val;
                }

                const price2El = document.getElementById('edit-draw-price2');
                if (price2El) {
                    const p2Val = parseFloat(price2El.value);
                    if (!isNaN(p2Val) && drawing.p2) drawing.p2.price = p2Val;
                }
            }

            closeModal();
            this.updateFloatingActionBar();
            this.redraw();
            this.notifyChange();
        };
    }

    mapToPixel(point) {
        if (!point || typeof point.price !== 'number' || isNaN(point.price)) {
            return { x: null, y: null };
        }
        const y = this.mainSeries ? this.mainSeries.priceToCoordinate(point.price) : null;

        if (!this.chart || !this.chart.timeScale()) {
            return { x: null, y };
        }

        const timeScale = this.chart.timeScale();

        // 1. Coincidencia directa exacta de timestamp en la escala temporal activa
        let x = timeScale.timeToCoordinate(point.time);
        if (x !== null && !isNaN(x)) {
            return { x, y };
        }

        // Helper para resolver logicalToCoordinate sin el colapso a 0 de Lightweight Charts con floats
        const resolveLogicalCoord = (logVal) => {
            if (logVal === null || isNaN(logVal) || typeof timeScale.logicalToCoordinate !== 'function') return null;
            const base = Math.floor(logVal);
            const frac = logVal - base;
            const x0 = timeScale.logicalToCoordinate(base);
            const x1 = timeScale.logicalToCoordinate(base + 1);
            if (x0 !== null && x1 !== null && !isNaN(x0) && !isNaN(x1)) {
                return x0 + (x1 - x0) * frac;
            }
            if (x0 !== null && !isNaN(x0)) return x0;
            return timeScale.logicalToCoordinate(Math.round(logVal));
        };

        // 2. Mapeo continuo e interpolación sub-pixel invariante por temporalidad
        // Permite que dibujos proyectados hacia el futuro o creados en otras temporalidades
        // se posicionen con exactitud matemática tanto dentro como más adelante del gráfico.
        const candles = (this.candles && this.candles.length > 0)
            ? this.candles
            : (this.vrvpData && this.vrvpData.candles ? this.vrvpData.candles : (window.historialVelas || []));

        if (candles.length > 0) {
            const lastIdx = candles.length - 1;
            const firstTime = candles[0].time;
            const lastTime = candles[lastIdx].time;

            let candleStep = 60;
            if (lastIdx > 0) {
                const diffLast = candles[lastIdx].time - candles[lastIdx - 1].time;
                if (diffLast > 0 && !isNaN(diffLast)) candleStep = diffLast;
                else {
                    const avgDiff = (lastTime - firstTime) / lastIdx;
                    if (avgDiff > 0 && !isNaN(avgDiff)) candleStep = avgDiff;
                }
            }

            let targetLogical = null;

            if (point.time >= firstTime && point.time <= lastTime) {
                // Búsqueda binaria para ubicar el intervalo de velas exacto
                let low = 0, high = lastIdx;
                while (low <= high) {
                    const mid = Math.floor((low + high) / 2);
                    if (candles[mid].time === point.time) {
                        targetLogical = mid;
                        break;
                    } else if (candles[mid].time < point.time) {
                        low = mid + 1;
                    } else {
                        high = mid - 1;
                    }
                }

                if (targetLogical === null) {
                    // point.time se encuentra entre candles[high] y candles[low]
                    const i0 = Math.max(0, Math.min(high, lastIdx));
                    const i1 = Math.max(0, Math.min(low, lastIdx));
                    if (i0 !== i1 && candles[i1].time > candles[i0].time) {
                        const fraction = (point.time - candles[i0].time) / (candles[i1].time - candles[i0].time);
                        targetLogical = i0 + fraction;
                    } else {
                        targetLogical = i0;
                    }
                }
            } else {
                // Extrapolación lineal para puntos anteriores o posteriores al rango de velas cargado
                if (point.time > lastTime) {
                    targetLogical = lastIdx + (point.time - lastTime) / candleStep;
                } else {
                    targetLogical = 0 - (firstTime - point.time) / candleStep;
                }
            }

            if (targetLogical !== null) {
                x = resolveLogicalCoord(targetLogical);
            }
        }

        return { x, y };
    }

    pixelToMarket(x, y) {
        if (!this.mainSeries || !this.chart || !this.chart.timeScale()) return null;
        const price = this.mainSeries.coordinateToPrice(y);
        if (price === null || isNaN(price)) return null;

        const timeScale = this.chart.timeScale();
        let time = timeScale.coordinateToTime(x);
        const logical = typeof timeScale.coordinateToLogical === 'function'
            ? timeScale.coordinateToLogical(x)
            : null;

        const candles = (this.candles && this.candles.length > 0)
            ? this.candles
            : (this.vrvpData && this.vrvpData.candles ? this.vrvpData.candles : (window.historialVelas || []));

        if (candles.length > 0) {
            const lastIdx = candles.length - 1;
            let candleStep = 60;
            if (lastIdx > 0) {
                const diffLast = candles[lastIdx].time - candles[lastIdx - 1].time;
                if (diffLast > 0 && !isNaN(diffLast)) candleStep = diffLast;
                else {
                    const avgDiff = (candles[lastIdx].time - candles[0].time) / lastIdx;
                    if (avgDiff > 0 && !isNaN(avgDiff)) candleStep = avgDiff;
                }
            }

            if (time === null && logical !== null) {
                // Obtener coordenada lógica continua precisa (sub-barra) para suavidad píxel a píxel
                let preciseLogical = logical;
                if (typeof timeScale.logicalToCoordinate === 'function') {
                    const baseLog = Math.floor(logical);
                    const xBase = timeScale.logicalToCoordinate(baseLog);
                    const xNext = timeScale.logicalToCoordinate(baseLog + 1);
                    if (xBase !== null && xNext !== null && xBase !== xNext) {
                        preciseLogical = baseLog + (x - xBase) / (xNext - xBase);
                    }
                }

                if (preciseLogical > lastIdx) {
                    const diff = preciseLogical - lastIdx;
                    time = Math.round(candles[lastIdx].time + diff * candleStep);
                } else if (preciseLogical < 0) {
                    time = Math.round(candles[0].time + preciseLogical * candleStep);
                } else {
                    const baseIdx = Math.floor(preciseLogical);
                    const frac = preciseLogical - baseIdx;
                    if (baseIdx < lastIdx && candles[baseIdx + 1]) {
                        time = Math.round(candles[baseIdx].time + frac * (candles[baseIdx + 1].time - candles[baseIdx].time));
                    } else if (candles[baseIdx]) {
                        time = candles[baseIdx].time;
                    }
                }
            }
        }

        if (time === null || isNaN(time)) return null;
        return { time, price };
    }


    // LÓGICA DE DISTANCIAS Y HIT-TESTING
    dist(x1, y1, x2, y2) {
        return Math.hypot(x1 - x2, y1 - y2);
    }

    distToSegment(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenSq = dx * dx + dy * dy;
        if (lenSq === 0) return Math.hypot(px - x1, py - y1);
        let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        return Math.hypot(px - projX, py - projY);
    }

    hitTest(mouseX, mouseY) {
        const TOL = 8;
        let bestHit = null;
        let minDistance = Infinity;

        if (this.selectedDrawing) {
            const item = this.selectedDrawing;
            if (item.p1) {
                const p1 = this.mapToPixel(item.p1);
                if (p1.x !== null && p1.y !== null && this.dist(mouseX, mouseY, p1.x, p1.y) <= TOL + 3) {
                    return { drawing: item, anchor: 'p1', isAnchor: true };
                }
            }
            if (item.p2) {
                const p2 = this.mapToPixel(item.p2);
                if (p2.x !== null && p2.y !== null && this.dist(mouseX, mouseY, p2.x, p2.y) <= TOL + 3) {
                    return { drawing: item, anchor: 'p2', isAnchor: true };
                }
            }
            if (Array.isArray(item.points)) {
                for (let i = 0; i < item.points.length; i++) {
                    const p = this.mapToPixel(item.points[i]);
                    if (p.x !== null && p.y !== null && this.dist(mouseX, mouseY, p.x, p.y) <= TOL + 3) {
                        return { drawing: item, anchor: i, isAnchor: true };
                    }
                }
            }
        }

        for (let idx = this.drawings.length - 1; idx >= 0; idx--) {
            const item = this.drawings[idx];
            this.ensureId(item);

            if (item.p1) {
                const p1 = this.mapToPixel(item.p1);
                if (p1.x !== null && p1.y !== null) {
                    const d = this.dist(mouseX, mouseY, p1.x, p1.y);
                    if (d <= TOL + 2 && d < minDistance) {
                        minDistance = d;
                        bestHit = { drawing: item, anchor: 'p1', isAnchor: true };
                    }
                }
            }
            if (item.p2) {
                const p2 = this.mapToPixel(item.p2);
                if (p2.x !== null && p2.y !== null) {
                    const d = this.dist(mouseX, mouseY, p2.x, p2.y);
                    if (d <= TOL + 2 && d < minDistance) {
                        minDistance = d;
                        bestHit = { drawing: item, anchor: 'p2', isAnchor: true };
                    }
                }
            }

            let bodyHit = false;
            let dBody = Infinity;

            const p1 = item.p1 ? this.mapToPixel(item.p1) : null;
            const p2 = item.p2 ? this.mapToPixel(item.p2) : null;

            switch (item.type) {
                case 'trend':
                case 'trendline':
                case 'ruler':
                    if (p1 && p2 && p1.x !== null && p2.x !== null) {
                        dBody = this.distToSegment(mouseX, mouseY, p1.x, p1.y, p2.x, p2.y);
                        if (dBody <= TOL) bodyHit = true;
                    }
                    break;

                case 'ray':
                    if (p1 && p2 && p1.x !== null && p2.x !== null) {
                        const dx = p2.x - p1.x;
                        const dy = p2.y - p1.y;
                        let endX = p2.x, endY = p2.y;
                        if (dx !== 0 || dy !== 0) {
                            let tList = [];
                            if (dx > 0) tList.push((this.canvas.width - p1.x) / dx);
                            if (dx < 0) tList.push((0 - p1.x) / dx);
                            if (dy > 0) tList.push((this.canvas.height - p1.y) / dy);
                            if (dy < 0) tList.push((0 - p1.y) / dy);
                            const posTs = tList.filter(t => t > 0);
                            if (posTs.length > 0) {
                                const t = Math.min(...posTs);
                                endX = p1.x + t * dx;
                                endY = p1.y + t * dy;
                            }
                        }
                        dBody = this.distToSegment(mouseX, mouseY, p1.x, p1.y, endX, endY);
                        if (dBody <= TOL) bodyHit = true;
                    }
                    break;

                case 'horzline':
                    if (p1 && p1.y !== null) {
                        dBody = Math.abs(mouseY - p1.y);
                        if (dBody <= TOL) bodyHit = true;
                    }
                    break;

                case 'vertline':
                    if (p1 && p1.x !== null) {
                        dBody = Math.abs(mouseX - p1.x);
                        if (dBody <= TOL) bodyHit = true;
                    }
                    break;

                case 'rectangle':
                case 'longpos':
                case 'shortpos':
                    if (p1 && p2 && p1.x !== null && p2.x !== null) {
                        const minX = Math.min(p1.x, p2.x) - TOL;
                        const maxX = Math.max(p1.x, p2.x) + TOL;
                        const minY = Math.min(p1.y, p2.y) - TOL;
                        const maxY = Math.max(p1.y, p2.y) + TOL;
                        if (mouseX >= minX && mouseX <= maxX && mouseY >= minY && mouseY <= maxY) {
                            bodyHit = true;
                            dBody = 0;
                        }
                    }
                    break;

                case 'ellipse':
                    if (p1 && p2 && p1.x !== null && p2.x !== null) {
                        const cx = (p1.x + p2.x) / 2;
                        const cy = (p1.y + p2.y) / 2;
                        const rx = Math.abs(p2.x - p1.x) / 2 + TOL;
                        const ry = Math.abs(p2.y - p1.y) / 2 + TOL;
                        if (rx > 0 && ry > 0) {
                            const eq = Math.pow((mouseX - cx) / rx, 2) + Math.pow((mouseY - cy) / ry, 2);
                            if (eq <= 1) {
                                bodyHit = true;
                                dBody = 0;
                            }
                        }
                    }
                    break;

                case 'fibo':
                case 'fibext':
                    if (p1 && p2 && p1.x !== null && p2.x !== null) {
                        const minX = Math.min(p1.x, p2.x) - TOL;
                        const maxX = Math.max(p1.x, p2.x) + TOL;
                        const minY = Math.min(p1.y, p2.y) - TOL;
                        const maxY = Math.max(p1.y, p2.y) + TOL;
                        if (mouseX >= minX && mouseX <= maxX && mouseY >= minY && mouseY <= maxY) {
                            bodyHit = true;
                            dBody = 0;
                        }
                    }
                    break;

                case 'brush':
                    if (Array.isArray(item.points) && item.points.length > 1) {
                        for (let i = 0; i < item.points.length - 1; i++) {
                            const pt1 = this.mapToPixel(item.points[i]);
                            const pt2 = this.mapToPixel(item.points[i + 1]);
                            if (pt1.x !== null && pt2.x !== null) {
                                const d = this.distToSegment(mouseX, mouseY, pt1.x, pt1.y, pt2.x, pt2.y);
                                if (d <= TOL) {
                                    bodyHit = true;
                                    dBody = Math.min(dBody, d);
                                }
                            }
                        }
                    }
                    break;

                case 'text':
                case 'callout':
                case 'pricetag':
                    if (p1 && p1.x !== null && p1.y !== null) {
                        dBody = this.dist(mouseX, mouseY, p1.x, p1.y);
                        if (dBody <= 25) bodyHit = true;
                    }
                    break;

                case 'avwap':
                    if (p1 && p1.x !== null && p1.y !== null) {
                        if (mouseX >= p1.x - TOL) {
                            dBody = this.dist(mouseX, mouseY, p1.x, p1.y);
                            if (dBody <= TOL * 2) {
                                bodyHit = true;
                            } else if (this.candles && this.candles.length > 0 && window.IndicatorsEngine) {
                                const mPt = this.pixelToMarket(mouseX, mouseY);
                                if (mPt && mPt.time >= item.p1.time) {
                                    const avData = this.getCachedAnchoredVWAP(item);
                                    const nearCandle = avData.find(c => Math.abs(c.time - mPt.time) < 1800);
                                    if (nearCandle && this.mainSeries) {
                                        const pixY = this.mainSeries.priceToCoordinate(nearCandle.value);
                                        if (pixY !== null && Math.abs(mouseY - pixY) <= TOL * 2) {
                                            bodyHit = true;
                                            dBody = Math.abs(mouseY - pixY);
                                        }
                                    }
                                }
                            }
                        }
                    }
                    break;
            }

            if (bodyHit && dBody < minDistance) {
                minDistance = dBody;
                bestHit = { drawing: item, anchor: null, isAnchor: false };
            }
        }

        return bestHit;
    }

    // UTILIDADES DE ESTILO Y COLOR
    hexToRgba(hex, alpha = 0.2) {
        if (!hex || typeof hex !== 'string') return `rgba(41, 98, 255, ${alpha})`;
        let c = hex.replace('#', '');
        if (c.length === 3) c = c.split('').map(x => x + x).join('');
        if (c.length !== 6) return `rgba(41, 98, 255, ${alpha})`;
        const num = parseInt(c, 16);
        return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
    }

    applyLineStyle(item, defaultWidth = 2, defaultDash = null) {
        this.ctx.lineWidth = (item && item.lineWidth) ? item.lineWidth : defaultWidth;
        if (item && item.isTemp) {
            this.ctx.setLineDash([4, 4]);
        } else if (item && item.lineStyle === 'dashed') {
            this.ctx.setLineDash([6, 4]);
        } else if (item && item.lineStyle === 'dotted') {
            this.ctx.setLineDash([2, 3]);
        } else if (item && item.lineStyle === 'solid') {
            this.ctx.setLineDash([]);
        } else if (defaultDash) {
            this.ctx.setLineDash(defaultDash);
        } else {
            this.ctx.setLineDash([]);
        }
    }

    // ACCIONES DE ENFOQUE Y ESCALA DEL GRÁFICO
    centerChartToPrice() {
        if (typeof window.centrarVistaAlPrecio === 'function') {
            window.centrarVistaAlPrecio();
            return;
        }
        if (this.chart && this.chart.timeScale()) {
            const total = (this.candles && this.candles.length > 0)
                ? this.candles.length
                : (window.historialVelas ? window.historialVelas.length : 0);
            if (total > 0) {
                this.chart.timeScale().setVisibleLogicalRange({
                    from: Math.max(0, total - 100),
                    to: total + 18
                });
                if (typeof this.chart.timeScale().scrollToRealTime === 'function') {
                    try { this.chart.timeScale().scrollToRealTime(); } catch (e) {}
                }
            } else {
                this.chart.timeScale().fitContent();
            }
        }
        if (this.chart && typeof this.chart.priceScale === 'function') {
            try { this.chart.priceScale('right').applyOptions({ autoScale: true }); } catch (e) {}
        }
        if (this.mainSeries && typeof this.mainSeries.priceScale === 'function') {
            try { this.mainSeries.priceScale().applyOptions({ autoScale: true }); } catch (e) {}
        }
        this.redraw();
    }

    resetPriceScale() {
        if (typeof window.restablecerEscalaPrecio === 'function') {
            window.restablecerEscalaPrecio();
            return;
        }
        if (this.chart && typeof this.chart.priceScale === 'function') {
            try { this.chart.priceScale('right').applyOptions({ autoScale: true }); } catch (e) {}
        }
        if (this.mainSeries && typeof this.mainSeries.priceScale === 'function') {
            try { this.mainSeries.priceScale().applyOptions({ autoScale: true }); } catch (e) {}
        }
        this.redraw();
    }

    fitChartContent() {
        if (typeof window.ajustarContenidoGrafico === 'function') {
            window.ajustarContenidoGrafico();
            return;
        }
        if (this.chart && this.chart.timeScale()) {
            this.chart.timeScale().fitContent();
            this.redraw();
        }
    }

    // BARRA FLOTANTE DE ACCIÓN RÁPIDA DE DIBUJO (FLOATING TOOLBAR)
    updateFloatingActionBar() {
        if (!this.floatingActionBar || !this.selectedDrawing || !this.container) {
            this.hideFloatingActionBar();
            return;
        }

        const item = this.selectedDrawing;
        let px = null;
        let py = null;

        if (item.p1 && item.p2) {
            const pt1 = this.mapToPixel(item.p1);
            const pt2 = this.mapToPixel(item.p2);
            if (pt1.x !== null && pt2.x !== null) px = (pt1.x + pt2.x) / 2;
            else px = pt1.x !== null ? pt1.x : pt2.x;

            if (pt1.y !== null && pt2.y !== null) py = Math.min(pt1.y, pt2.y);
            else py = pt1.y !== null ? pt1.y : pt2.y;
        } else if (item.p1) {
            const pt1 = this.mapToPixel(item.p1);
            px = pt1.x;
            py = pt1.y;
        } else if (Array.isArray(item.points) && item.points.length > 0) {
            let sumX = 0;
            let minY = Infinity;
            let count = 0;
            item.points.forEach(p => {
                const pt = this.mapToPixel(p);
                if (pt.x !== null && pt.y !== null) {
                    sumX += pt.x;
                    minY = Math.min(minY, pt.y);
                    count++;
                }
            });
            if (count > 0) {
                px = sumX / count;
                py = minY;
            }
        }

        if (px === null || py === null || isNaN(px) || isNaN(py)) {
            px = (this.canvas.width || 800) / 2;
            py = 50;
        }

        const barWidth = 260;
        const barHeight = 32;
        let left = px - barWidth / 2;
        let top = py - barHeight - 12;

        const maxLeft = Math.max(10, (this.canvas.width || 800) - barWidth - 10);
        const maxTop = Math.max(10, (this.canvas.height || 500) - barHeight - 10);
        left = Math.max(10, Math.min(left, maxLeft));
        top = Math.max(10, Math.min(top, maxTop));

        const barKey = `${item.id}_${!!item.locked}`;
        if (this._renderedFloatingBarKey === barKey && this.floatingActionBar.children.length > 0) {
            this.floatingActionBar.style.left = `${left}px`;
            this.floatingActionBar.style.top = `${top}px`;
            this.floatingActionBar.style.display = 'flex';
            return;
        }

        this._renderedFloatingBarKey = barKey;
        this.floatingActionBar.style.left = `${left}px`;
        this.floatingActionBar.style.top = `${top}px`;

        const curWidth = item.lineWidth || (item.type === 'horzline' || item.type === 'vertline' ? 1 : 2);
        const curColor = item.color || '#2962ff';

        this.floatingActionBar.innerHTML = `
            <span class="floating-bar-badge" title="${this.getDrawingTypeLabel(item)}">${this.getDrawingTypeShort(item)}</span>
            <input type="color" class="floating-bar-color-input" id="fb-input-color" value="${curColor}" title="Cambiar color del dibujo">
            <select class="floating-bar-select" id="fb-select-width" title="Grosor de trazo">
                <option value="1" ${curWidth === 1 ? 'selected' : ''}>1px</option>
                <option value="2" ${curWidth === 2 ? 'selected' : ''}>2px</option>
                <option value="3" ${curWidth === 3 ? 'selected' : ''}>3px</option>
                <option value="4" ${curWidth === 4 ? 'selected' : ''}>4px</option>
            </select>
            <button class="floating-bar-btn" id="fb-btn-lock" title="${item.locked ? 'Desbloquear dibujo' : 'Bloquear dibujo'}">
                ${item.locked ? '🔒' : '🔓'}
            </button>
            <button class="floating-bar-btn" id="fb-btn-settings" title="Opciones avanzadas del dibujo">
                ⚙️
            </button>
            <button class="floating-bar-btn danger" id="fb-btn-delete" title="Eliminar este dibujo individualmente (Supr)">
                🗑️
            </button>
        `;

        this.floatingActionBar.style.display = 'flex';

        // Listeners de la barra flotante
        const colorInp = this.floatingActionBar.querySelector('#fb-input-color');
        if (colorInp) {
            colorInp.oninput = (e) => {
                item.color = e.target.value;
                this.redraw();
            };
            colorInp.onchange = (e) => {
                item.color = e.target.value;
                this.redraw();
                this.notifyChange();
            };
        }

        const widthSel = this.floatingActionBar.querySelector('#fb-select-width');
        if (widthSel) {
            widthSel.onchange = (e) => {
                item.lineWidth = parseInt(e.target.value);
                this.redraw();
                this.notifyChange();
            };
        }

        const lockBtn = this.floatingActionBar.querySelector('#fb-btn-lock');
        if (lockBtn) {
            lockBtn.onclick = (e) => {
                e.stopPropagation();
                item.locked = !item.locked;
                this.updateFloatingActionBar();
                this.redraw();
                this.notifyChange();
            };
        }

        const settingsBtn = this.floatingActionBar.querySelector('#fb-btn-settings');
        if (settingsBtn) {
            settingsBtn.onclick = (e) => {
                e.stopPropagation();
                this.editDrawingParams(item);
            };
        }

        const deleteBtn = this.floatingActionBar.querySelector('#fb-btn-delete');
        if (deleteBtn) {
            deleteBtn.onclick = (e) => {
                e.stopPropagation();
                this.deleteDrawing(item);
            };
        }
    }

    hideFloatingActionBar() {
        this._renderedFloatingBarKey = null;
        if (this.floatingActionBar) {
            this.floatingActionBar.style.display = 'none';
        }
    }

    // MENÚ CONTEXTUAL DEL DIBUJO (CLIC DERECHO SOBRE DIBUJO)
    showContextMenu(clientX, clientY, drawing) {
        this.hideContextMenu();
        const item = drawing || this.selectedDrawing;
        if (!item) return;

        const menu = document.createElement('div');
        menu.id = 'drawing-context-menu';
        menu.className = 'custom-chart-context-menu';

        const label = this.getDrawingTypeLabel(item);
        const shortName = this.getDrawingTypeShort(item);

        menu.innerHTML = `
            <div class="context-menu-header">
                <span>DIBUJO: ${shortName.toUpperCase()}</span>
                <span>⚙️</span>
            </div>
            <div class="context-menu-item" id="ctx-drawing-edit">
                <span class="ctx-icon">⚙️</span>
                <span class="ctx-text">Opciones de ${label}...</span>
            </div>
            <div class="context-menu-item danger" id="ctx-drawing-delete">
                <span class="ctx-icon">🗑️</span>
                <span class="ctx-text">Eliminar este dibujo</span>
                <span class="ctx-shortcut">Supr</span>
            </div>
            <div class="context-menu-item" id="ctx-drawing-duplicate">
                <span class="ctx-icon">📋</span>
                <span class="ctx-text">Duplicar dibujo</span>
            </div>
            <div class="context-menu-item" id="ctx-drawing-lock">
                <span class="ctx-icon">${item.locked ? '🔓' : '🔒'}</span>
                <span class="ctx-text">${item.locked ? 'Desbloquear dibujo' : 'Bloquear posición'}</span>
            </div>
            <div class="context-menu-divider"></div>
            <div class="context-menu-item" id="ctx-drawing-center">
                <span class="ctx-icon">🎯</span>
                <span class="ctx-text">Centrar vista al precio</span>
                <span class="ctx-shortcut">Auto</span>
            </div>
            <div class="context-menu-item" id="ctx-drawing-reset-scale">
                <span class="ctx-icon">🔄</span>
                <span class="ctx-text">Restablecer escala de precio</span>
            </div>
            <div class="context-menu-item" id="ctx-drawing-fit">
                <span class="ctx-icon">↔️</span>
                <span class="ctx-text">Ajustar todo el contenido</span>
            </div>
        `;

        document.body.appendChild(menu);
        this.positionMenuSafely(menu, clientX, clientY);

        const bindClick = (sel, fn) => {
            const el = menu.querySelector(sel);
            if (el) el.onclick = (e) => {
                e.stopPropagation();
                this.hideContextMenu();
                fn(e);
            };
        };

        bindClick('#ctx-drawing-edit', () => this.editDrawingParams(item));
        bindClick('#ctx-drawing-delete', () => this.deleteDrawing(item));
        bindClick('#ctx-drawing-duplicate', () => this.duplicateDrawing(item));
        bindClick('#ctx-drawing-lock', () => {
            item.locked = !item.locked;
            this.updateFloatingActionBar();
            this.redraw();
            this.notifyChange();
        });
        bindClick('#ctx-drawing-center', () => this.centerChartToPrice());
        bindClick('#ctx-drawing-reset-scale', () => this.resetPriceScale());
        bindClick('#ctx-drawing-fit', () => this.fitChartContent());

        this.contextMenu = menu;
    }

    // MENÚ CONTEXTUAL DEL GRÁFICO (CLIC DERECHO EN ÁREA VACÍA / VELAS)
    showChartContextMenu(clientX, clientY, canvasX = null, canvasY = null) {
        this.hideContextMenu();

        const proApi = (typeof window !== 'undefined' && window.ChartProFeatures) ? window.ChartProFeatures : null;
        const menu = document.createElement('div');
        menu.id = 'chart-context-menu';
        menu.className = 'custom-chart-context-menu';

        const proItemsHtml = proApi ? `
            <div class="context-menu-item" id="ctx-pro-cmd">
                <span class="ctx-icon">⌘</span>
                <span class="ctx-text">Paleta de Comandos (Ctrl+K)</span>
            </div>
            <div class="context-menu-item" id="ctx-pro-alert">
                <span class="ctx-icon">🔔</span>
                <span class="ctx-text">Crear Alerta aquí (Alt+A)</span>
            </div>
            <div class="context-menu-item" id="ctx-pro-hline">
                <span class="ctx-icon">➖</span>
                <span class="ctx-text">Línea Horizontal aquí (Alt+H)</span>
            </div>
            <div class="context-menu-item" id="ctx-pro-sessions">
                <span class="ctx-icon">🕒</span>
                <span class="ctx-text">Sesiones (${proApi.isSessionsEnabled() ? 'ON' : 'OFF'})</span>
            </div>
            <div class="context-menu-item" id="ctx-pro-pdh">
                <span class="ctx-icon">📊</span>
                <span class="ctx-text">PDH / PDL Anterior (${proApi.isPdhPdlEnabled() ? 'ON' : 'OFF'})</span>
            </div>
            <div class="context-menu-item" id="ctx-pro-order">
                <span class="ctx-icon">🛒</span>
                <span class="ctx-text">Botones Comprar / Vender</span>
            </div>
            <div class="context-menu-item" id="ctx-pro-export">
                <span class="ctx-icon">📸</span>
                <span class="ctx-text">Exportar PNG Limpio</span>
            </div>
            <div class="context-menu-divider" style="height:1px; background:#2a2e39; margin:4px 0;"></div>
        ` : '';

        menu.innerHTML = `
            <div class="context-menu-header">
                <span>OPCIONES DEL GRÁFICO</span>
                <span>📈</span>
            </div>
            ${proItemsHtml}
            <div class="context-menu-item" id="ctx-chart-center">
                <span class="ctx-icon">🎯</span>
                <span class="ctx-text">Centrar vista al precio</span>
                <span class="ctx-shortcut">Auto</span>
            </div>
            <div class="context-menu-item" id="ctx-chart-reset-scale">
                <span class="ctx-icon">🔄</span>
                <span class="ctx-text">Restablecer escala de precio</span>
            </div>
            <div class="context-menu-item" id="ctx-chart-fit">
                <span class="ctx-icon">↔️</span>
                <span class="ctx-text">Ajustar todo el contenido</span>
            </div>
            <div class="context-menu-divider"></div>
            <div class="context-menu-item" id="ctx-chart-magnet">
                <span class="ctx-icon">🧲</span>
                <span class="ctx-text">Modo Imán: ${this.magnetMode ? 'Activado (Desactivar)' : 'Desactivado (Activar)'}</span>
            </div>
            <div class="context-menu-item danger" id="ctx-chart-clear-drawings">
                <span class="ctx-icon">🧹</span>
                <span class="ctx-text">Borrar todos los dibujos</span>
            </div>
        `;

        document.body.appendChild(menu);
        this.positionMenuSafely(menu, clientX, clientY);

        const bindChartClick = (sel, fn) => {
            const el = menu.querySelector(sel);
            if (el) el.onclick = (e) => {
                e.stopPropagation();
                this.hideContextMenu();
                fn(e);
            };
        };

        if (proApi) {
            bindChartClick('#ctx-pro-cmd', () => proApi.openCommandPalette());
            bindChartClick('#ctx-pro-alert', () => proApi.addAlertAtPixel(canvasY));
            bindChartClick('#ctx-pro-hline', () => proApi.addHorizontalLineAtPixel(canvasY));
            bindChartClick('#ctx-pro-sessions', () => proApi.toggleSessionsLayer());
            bindChartClick('#ctx-pro-pdh', () => proApi.togglePdhPdlLayer());
            bindChartClick('#ctx-pro-order', () => {
                if (window.QuantVisorAPI) window.QuantVisorAPI.toggleOrderOverlay();
            });
            bindChartClick('#ctx-pro-export', () => proApi.exportCleanChartPng());
        }

        bindChartClick('#ctx-chart-center', () => this.centerChartToPrice());
        bindChartClick('#ctx-chart-reset-scale', () => this.resetPriceScale());
        bindChartClick('#ctx-chart-fit', () => this.fitChartContent());
        bindChartClick('#ctx-chart-magnet', () => this.toggleMagnet());
        bindChartClick('#ctx-chart-clear-drawings', () => this.clearDrawings());

        this.contextMenu = menu;
    }

    positionMenuSafely(menu, clientX, clientY) {
        const menuW = (menu && menu.offsetWidth) ? menu.offsetWidth : 230;
        const menuH = (menu && menu.offsetHeight) ? menu.offsetHeight : 320;
        let x = clientX;
        let y = clientY;
        if (x + menuW > window.innerWidth) x = window.innerWidth - menuW - 10;
        if (y + menuH > window.innerHeight) y = window.innerHeight - menuH - 10;
        menu.style.left = `${Math.max(10, x)}px`;
        menu.style.top = `${Math.max(10, y)}px`;
    }

    hideContextMenu() {
        if (this.contextMenu) {
            if (this.contextMenu.parentNode) {
                this.contextMenu.parentNode.removeChild(this.contextMenu);
            }
            this.contextMenu = null;
        }
    }

    initInteractionEvents() {
        if (this.container && typeof this.container.addEventListener === 'function') {
            this.container.addEventListener('mousemove', (e) => {
                if (this.activeTool !== null || this.isDraggingAnchor || this.isDraggingDrawing) return;
                const rect = this.canvas.getBoundingClientRect();
                const mouseX = e.clientX - rect.left;
                const mouseY = e.clientY - rect.top;

                const hit = this.hitTest(mouseX, mouseY);
                if (hit || this.selectedDrawing) {
                    this.canvas.style.pointerEvents = 'auto';
                    this.canvas.style.cursor = hit ? (hit.isAnchor ? 'grab' : 'pointer') : 'default';
                } else {
                    this.canvas.style.pointerEvents = 'none';
                }
            });
        }

        this.canvas.addEventListener('mousedown', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            if (this.activeTool === 'brush') {
                this.isDrawingBrush = true;
                const marketPoint = this.pixelToMarket(mouseX, mouseY);
                if (marketPoint) this.brushPoints = [marketPoint];
                return;
            }

            if (!this.activeTool) {
                const hit = this.hitTest(mouseX, mouseY);
                this.hideContextMenu();

                if (hit) {
                    this.selectedDrawing = hit.drawing;
                    this.updateFloatingActionBar();
                    if (hit.isAnchor) {
                        this.isDraggingAnchor = true;
                        this.draggedAnchorInfo = hit;
                        this.canvas.style.cursor = 'grabbing';
                    } else {
                        this.isDraggingDrawing = true;
                        this.dragStartMouse = { x: mouseX, y: mouseY };
                        this.dragStartItemP1 = hit.drawing.p1 ? { ...hit.drawing.p1 } : null;
                        this.dragStartItemP2 = hit.drawing.p2 ? { ...hit.drawing.p2 } : null;
                        this.dragStartPoints = Array.isArray(hit.drawing.points)
                            ? hit.drawing.points.map(p => ({ ...p }))
                            : null;
                        this.canvas.style.cursor = 'move';
                    }
                    this.redraw();
                    e.stopPropagation();
                } else {
                    this.selectedDrawing = null;
                    this.hideFloatingActionBar();
                    this.redraw();
                    this.canvas.style.pointerEvents = 'none';
                }
            }
        });

        const handleMouseMove = (e) => {
            if (e.target === this.canvas && e.currentTarget === window) return;
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            if (!this.activeTool && !this.isDraggingAnchor && !this.isDraggingDrawing && !this.isDrawingBrush) {
                const hit = this.hitTest(mouseX, mouseY);
                if (hit || this.selectedDrawing) {
                    this.canvas.style.pointerEvents = 'auto';
                    this.canvas.style.cursor = hit ? (hit.isAnchor ? 'grab' : 'pointer') : 'default';
                } else {
                    this.canvas.style.pointerEvents = 'none';
                    this.canvas.style.cursor = 'default';
                }
            }

            const marketPoint = (this.magnetMode && (this.activeTool || this.isDraggingAnchor))
                ? this.snapToCandle(mouseX, mouseY)
                : this.pixelToMarket(mouseX, mouseY);

            if (this.isDrawingBrush && this.activeTool === 'brush' && marketPoint) {
                this.brushPoints.push(marketPoint);
                this.redraw();
                return;
            }

            if (this.activeTool && this.firstPoint && marketPoint) {
                this.hoverPoint = marketPoint;
                this.redraw();
                return;
            }

            if (this.isDraggingAnchor && this.draggedAnchorInfo && marketPoint) {
                const { drawing, anchor } = this.draggedAnchorInfo;
                if (anchor === 'p1') drawing.p1 = marketPoint;
                else if (anchor === 'p2') {
                    drawing.p2 = marketPoint;
                    drawing.targetPrice = marketPoint.price;
                }
                else if (typeof anchor === 'number' && Array.isArray(drawing.points)) {
                    drawing.points[anchor] = marketPoint;
                }
                this.redraw();
                return;
            }

            if (this.isDraggingDrawing && this.selectedDrawing) {
                const dx = mouseX - this.dragStartMouse.x;
                const dy = mouseY - this.dragStartMouse.y;

                if (this.dragStartItemP1) {
                    const pix1 = this.mapToPixel(this.dragStartItemP1);
                    if (pix1.x !== null && pix1.y !== null) {
                        const newP1 = this.pixelToMarket(pix1.x + dx, pix1.y + dy);
                        if (newP1) this.selectedDrawing.p1 = newP1;
                    }
                }
                if (this.dragStartItemP2) {
                    const pix2 = this.mapToPixel(this.dragStartItemP2);
                    if (pix2.x !== null && pix2.y !== null) {
                        const newP2 = this.pixelToMarket(pix2.x + dx, pix2.y + dy);
                        if (newP2) {
                            this.selectedDrawing.p2 = newP2;
                            this.selectedDrawing.targetPrice = newP2.price;
                        }
                    }
                }
                if (Array.isArray(this.dragStartPoints)) {
                    this.selectedDrawing.points = this.dragStartPoints.map(origPt => {
                        const pix = this.mapToPixel(origPt);
                        if (pix.x === null || pix.y === null) return origPt;
                        return this.pixelToMarket(pix.x + dx, pix.y + dy) || origPt;
                    });
                }
                this.redraw();
                return;
            }
        };

        this._handleMouseMove = handleMouseMove;
        this.canvas.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mousemove', handleMouseMove);

        const finishInteractions = (e) => {
            if (e && e.target === this.canvas && e.currentTarget === window) return;
            if (this.isDrawingBrush && this.activeTool === 'brush') {
                this.isDrawingBrush = false;
                if (this.brushPoints.length > 1) {
                    this.drawings.push(this.ensureId({
                        type: 'brush',
                        points: [...this.brushPoints],
                        color: '#00bcd4'
                    }));
                    this.notifyChange();
                }
                this.brushPoints = [];
                this.setTool(null);
            }

            if (this.isDraggingAnchor || this.isDraggingDrawing) {
                this.isDraggingAnchor = false;
                this.draggedAnchorInfo = null;
                this.isDraggingDrawing = false;
                this.canvas.style.cursor = 'default';
                this.redraw();
                this.notifyChange();
            }
        };

        this._finishInteractions = finishInteractions;
        this.canvas.addEventListener('mouseup', finishInteractions);
        window.addEventListener('mouseup', finishInteractions);

        this.canvas.addEventListener('click', (e) => {
            if (!this.activeTool || this.activeTool === 'brush') return;
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            const marketPoint = (this.magnetMode && this.activeTool)
                ? this.snapToCandle(mouseX, mouseY)
                : this.pixelToMarket(mouseX, mouseY);
            if (!marketPoint) return;

            if (this.activeTool === 'text' || this.activeTool === 'callout') {
                const textInput = prompt("Ingrese la anotación de texto:", "Nivel Relevante");
                if (textInput) {
                    this.drawings.push(this.ensureId({
                        type: this.activeTool,
                        p1: marketPoint,
                        text: textInput,
                        color: '#ffeb3b'
                    }));
                    this.notifyChange();
                }
                this.setTool(null);
                return;
            }

            if (this.activeTool === 'pricetag') {
                this.drawings.push(this.ensureId({
                    type: 'pricetag',
                    p1: marketPoint,
                    color: '#2962ff'
                }));
                this.notifyChange();
                this.setTool(null);
                return;
            }

            if (this.activeTool === 'avwap') {
                this.drawings.push(this.ensureId({
                    type: 'avwap',
                    p1: marketPoint,
                    color: '#2962ff',
                    mult1: 1.0,
                    mult2: 2.0
                }));
                this.notifyChange();
                this.setTool(null);
                return;
            }

            if (this.activeTool === 'horzline' || this.activeTool === 'vertline') {
                this.drawings.push(this.ensureId({
                    type: this.activeTool,
                    p1: marketPoint,
                    color: '#ff9800'
                }));
                this.notifyChange();
                this.setTool(null);
                return;
            }

            if (!this.firstPoint) {
                this.firstPoint = marketPoint;
            } else {
                this.drawings.push(this.ensureId({
                    type: this.activeTool,
                    p1: this.firstPoint,
                    p2: marketPoint,
                    targetPrice: marketPoint.price,
                    quantity: 1.0,
                    color: this.activeTool.includes('short') ? '#f23645' : '#089981'
                }));
                this.notifyChange();
                this.firstPoint = null;
                this.setTool(null);
            }
        });

        this.canvas.addEventListener('dblclick', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            const hit = this.hitTest(mouseX, mouseY);
            if (hit) {
                this.selectedDrawing = hit.drawing;
                this.updateFloatingActionBar();
                this.redraw();
                this.editDrawingParams(hit.drawing);
            }
        });

        const handleContextMenu = (e) => {
            e.preventDefault();
            e.stopPropagation();
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            const hit = this.hitTest(mouseX, mouseY);
            if (hit) {
                this.selectedDrawing = hit.drawing;
                this.redraw();
                this.updateFloatingActionBar();
                this.showContextMenu(e.clientX, e.clientY, hit.drawing);
            } else {
                this.showChartContextMenu(e.clientX, e.clientY, mouseX, mouseY);
            }
        };

        this._handleContextMenu = handleContextMenu;
        this.canvas.addEventListener('contextmenu', handleContextMenu);
        if (this.container) {
            this.container.addEventListener('contextmenu', handleContextMenu);
        }

        this._handleWindowClick = (e) => {
            if (this.contextMenu && !this.contextMenu.contains(e.target)) {
                this.hideContextMenu();
            }
        };
        window.addEventListener('click', this._handleWindowClick);

        this._handleWindowKeyDown = (e) => {
            if (e.key === 'Escape') {
                this.hideContextMenu();
                if (this.selectedDrawing) {
                    this.selectedDrawing = null;
                    this.hideFloatingActionBar();
                    this.redraw();
                }
            } else if (e.key === 'Delete' || e.key === 'Backspace') {
                const activeEl = document.activeElement;
                if (activeEl && (
                    activeEl.tagName === 'INPUT' ||
                    activeEl.tagName === 'TEXTAREA' ||
                    activeEl.tagName === 'SELECT' ||
                    activeEl.isContentEditable ||
                    activeEl.id === 'pine-code-editor' ||
                    (activeEl.closest && activeEl.closest('#pine-editor-modal'))
                )) {
                    return;
                }
                if (this.selectedDrawing) {
                    e.preventDefault();
                    this.deleteSelectedDrawing();
                }
            }
        };
        window.addEventListener('keydown', this._handleWindowKeyDown);
    }

    destroy() {
        if (typeof window !== 'undefined') {
            if (this._handleMouseMove) window.removeEventListener('mousemove', this._handleMouseMove);
            if (this._finishInteractions) window.removeEventListener('mouseup', this._finishInteractions);
            if (this._handleWindowClick) window.removeEventListener('click', this._handleWindowClick);
            if (this._handleWindowKeyDown) window.removeEventListener('keydown', this._handleWindowKeyDown);
        }
        if (this.canvas && this._handleContextMenu && typeof this.canvas.removeEventListener === 'function') {
            this.canvas.removeEventListener('contextmenu', this._handleContextMenu);
        }
        if (this.container && this._handleContextMenu && typeof this.container.removeEventListener === 'function') {
            this.container.removeEventListener('contextmenu', this._handleContextMenu);
        }
        if (this._resizeObserver) {
            this._resizeObserver.disconnect();
            this._resizeObserver = null;
        }
        if (this.chart && this.chart.timeScale() && typeof this.chart.timeScale().unsubscribeVisibleLogicalRangeChange === 'function' && this._rangeChangeCb) {
            this.chart.timeScale().unsubscribeVisibleLogicalRangeChange(this._rangeChangeCb);
            this._rangeChangeCb = null;
        }
        if (this.canvas && this.canvas.parentNode) {
            this.canvas.parentNode.removeChild(this.canvas);
        }
        if (this.positionOverlaysContainer && this.positionOverlaysContainer.parentNode) {
            this.positionOverlaysContainer.parentNode.removeChild(this.positionOverlaysContainer);
        }
        if (this.floatingActionBar && this.floatingActionBar.parentNode) {
            this.floatingActionBar.parentNode.removeChild(this.floatingActionBar);
        }
    }

    redraw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (typeof window !== 'undefined' && window.ChartProFeatures && typeof window.ChartProFeatures.renderBackgroundLayers === 'function') {
            window.ChartProFeatures.renderBackgroundLayers(this.ctx, this);
        }

        // Renderizar Perfil de Volumen del Rango Visible (VRVP)
        if (this.vrvpData && this.vrvpData.enabled && this.vrvpData.candles.length > 0) {
            this.renderVolumeProfile(this.vrvpData);
        }

        for (const item of this.drawings) {
            this.ensureId(item);
            this.renderItem(item);
            if (item === this.selectedDrawing) {
                this.renderSelectionHighlight(item);
            }
        }

        if (this.isDrawingBrush && this.brushPoints.length > 1) {
            this.renderBrush({ type: 'brush', points: this.brushPoints, color: '#ffeb3b' });
        }

        if (this.firstPoint && this.hoverPoint && this.activeTool) {
            this.renderItem({
                type: this.activeTool,
                p1: this.firstPoint,
                p2: this.hoverPoint,
                color: '#ffeb3b',
                isTemp: true
            });
        }

        // Indicador visual de enganche magnético (Magnet Mode)
        if (this.magnetMode && this.magnetPoint && (this.activeTool || this.isDraggingAnchor)) {
            const p = this.magnetPoint;
            this.ctx.save();
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
            this.ctx.fillStyle = 'rgba(41, 98, 255, 0.35)';
            this.ctx.fill();
            this.ctx.lineWidth = 1.5;
            this.ctx.strokeStyle = '#2962ff';
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
            this.ctx.fillStyle = '#ffffff';
            this.ctx.fill();

            if (p.level) {
                this.ctx.font = 'bold 9px monospace';
                this.ctx.fillStyle = '#2962ff';
                this.ctx.fillText(p.level, p.x + 9, p.y + 3);
            }
            this.ctx.restore();
        }

        if (typeof window !== 'undefined' && window.ChartProFeatures && typeof window.ChartProFeatures.renderForegroundLayers === 'function') {
            window.ChartProFeatures.renderForegroundLayers(this.ctx, this);
        }

        // Actualizar etiquetas flotantes HTML sobre el gráfico (Paridad TradingView)
        this.updatePositionOverlays();

        // Actualizar barra de herramientas flotante de acción rápida
        if (this.selectedDrawing) {
            this.updateFloatingActionBar();
        } else {
            this.hideFloatingActionBar();
        }
    }

    // ETIQUETAS FLOTANTES SOBRE EL GRÁFICO (STOP, PYG / CANTIDAD, TARGET)
    updatePositionOverlays() {
        if (!this.positionOverlaysContainer || !this.positionOverlaysContainer.children) return;
        
        const activeRiskRewardDrawings = this.drawings.filter(d => d.type === 'longpos' || d.type === 'shortpos');
        const activeIds = new Set(activeRiskRewardDrawings.map(d => d.id));

        Array.from(this.positionOverlaysContainer.children).forEach(child => {
            const drawId = child.getAttribute('data-draw-id');
            if (drawId && !activeIds.has(drawId)) {
                this.positionOverlaysContainer.removeChild(child);
            }
        });

        for (const item of activeRiskRewardDrawings) {
            this.ensureId(item);
            const isLong = (item.type === 'longpos');

            const p1 = this.mapToPixel(item.p1);
            const p2 = this.mapToPixel(item.p2);
            if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) continue;

            const entryPrice = item.p1.price;
            const targetPrice = item.targetPrice !== undefined ? item.targetPrice : item.p2.price;
            
            let stopPrice = item.stopPrice;
            if (stopPrice === undefined) {
                const diff = Math.abs(targetPrice - entryPrice);
                stopPrice = isLong ? entryPrice - diff : entryPrice + diff;
                item.stopPrice = stopPrice;
            }

            if (item.quantity === undefined) {
                item.quantity = 1.0;
            }

            const entryPixel = this.mapToPixel(item.p1);
            const targetPixel = this.mapToPixel({ price: targetPrice, time: item.p1.time });
            const stopPixel = this.mapToPixel({ price: stopPrice, time: item.p1.time });

            if (entryPixel.y === null || targetPixel.y === null || stopPixel.y === null) continue;

            const entryY = entryPixel.y;
            const targetY = targetPixel.y;
            const stopY = stopPixel.y;

            const leftX = Math.min(p1.x, p2.x);
            const rightX = Math.max(p1.x, p2.x);
            const width = Math.max(rightX - leftX, 80);

            const qty = parseFloat(item.quantity) || 1.0;
            const rewardPct = entryPrice > 0 ? (Math.abs(targetPrice - entryPrice) / entryPrice) * 100 : 0;
            const riskPct = entryPrice > 0 ? (Math.abs(entryPrice - stopPrice) / entryPrice) * 100 : 0;
            const rrRatio = riskPct > 0 ? (rewardPct / riskPct).toFixed(2) : '1.00';

            const rewardAmount = Math.abs(targetPrice - entryPrice) * qty;
            const riskAmount = Math.abs(entryPrice - stopPrice) * qty;

            let overlayElem = this.positionOverlaysContainer.querySelector(`[data-draw-id="${item.id}"]`);
            if (!overlayElem) {
                overlayElem = document.createElement('div');
                overlayElem.setAttribute('data-draw-id', item.id);
                overlayElem.className = 'position-overlay-group';
                overlayElem.style.position = 'absolute';
                overlayElem.style.pointerEvents = 'auto';
                this.positionOverlaysContainer.appendChild(overlayElem);
            }

            const topBadgeY = isLong ? targetY : stopY;
            const botBadgeY = isLong ? stopY : targetY;

            const topPriceVal = isLong ? targetPrice : stopPrice;
            const botPriceVal = isLong ? stopPrice : targetPrice;

            const topPct = isLong ? rewardPct : riskPct;
            const botPct = isLong ? riskPct : rewardPct;

            const topAmount = isLong ? rewardAmount : riskAmount;
            const botAmount = isLong ? riskAmount : rewardAmount;

            const topIsTarget = isLong;

            if (document.activeElement && overlayElem.contains(document.activeElement)) {
                continue;
            }

            overlayElem.innerHTML = `
                <!-- ETIQUETA SUPERIOR -->
                <div style="position:absolute; left:${leftX + 4}px; top:${topBadgeY - 24}px; background:#1e222d; border:1px solid ${topIsTarget ? '#089981' : '#f23645'}; border-radius:4px; padding:2px 8px; color:#fff; font-size:10px; font-family:monospace; display:flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(0,0,0,0.5); cursor:pointer;" onclick="window.drawingEngine && window.drawingEngine.editDrawingParams(window.drawingEngine.drawings.find(d => d.id === '${item.id}'))">
                    <span style="color:${topIsTarget ? '#089981' : '#f23645'}; font-weight:bold;">${topIsTarget ? 'TARGET' : 'STOP'}: ${formatPrice(topPriceVal)}</span>
                    <span style="color:#b2b5be;">(${topIsTarget ? '+' : '-'}${topPct.toFixed(2)}%)</span>
                    <span style="color:${topIsTarget ? '#089981' : '#f23645'};">Importe: ${topIsTarget ? '+' : '-'}$${topAmount.toFixed(2)}</span>
                </div>

                <!-- ETIQUETA CENTRAL (ENTRY) CON INPUT DE CANTIDAD EDITABLE -->
                <div style="position:absolute; left:${leftX + 4}px; top:${entryY - 14}px; background:#1e222d; border:1px solid #363c4e; border-radius:4px; padding:3px 8px; color:#fff; font-size:10px; font-family:monospace; display:flex; align-items:center; gap:10px; box-shadow:0 2px 8px rgba(0,0,0,0.6); z-index:35;">
                    <span>Cerrado PyG: <b style="color:#089981;">+$${rewardAmount.toFixed(2)}</b></span>
                    <span>Cantidad: <input type="number" id="overlay-qty-${item.id}" value="${qty}" step="any" style="background:#131722; border:1px solid #2a2e39; color:#00bcd4; font-weight:bold; font-size:10px; width:55px; border-radius:3px; padding:1px 4px; text-align:center;" onchange="if (window.drawingEngine) { const d = window.drawingEngine.drawings.find(x => x.id === '${item.id}'); if (d) { d.quantity = parseFloat(this.value) || 1.0; window.drawingEngine.redraw(); } }"></span>
                    <span>R:R: <b style="color:#ffeb3b;">${rrRatio}</b></span>
                </div>

                <!-- ETIQUETA INFERIOR -->
                <div style="position:absolute; left:${leftX + 4}px; top:${botBadgeY + 4}px; background:#1e222d; border:1px solid ${!topIsTarget ? '#089981' : '#f23645'}; border-radius:4px; padding:2px 8px; color:#fff; font-size:10px; font-family:monospace; display:flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(0,0,0,0.5); cursor:pointer;" onclick="window.drawingEngine && window.drawingEngine.editDrawingParams(window.drawingEngine.drawings.find(d => d.id === '${item.id}'))">
                    <span style="color:${!topIsTarget ? '#089981' : '#f23645'}; font-weight:bold;">${!topIsTarget ? 'TARGET' : 'STOP'}: ${formatPrice(botPriceVal)}</span>
                    <span style="color:#b2b5be;">(${!topIsTarget ? '+' : '-'}${botPct.toFixed(2)}%)</span>
                    <span style="color:${!topIsTarget ? '#089981' : '#f23645'};">Importe: ${!topIsTarget ? '+' : '-'}$${botAmount.toFixed(2)}</span>
                </div>
            `;
        }
    }

    renderSelectionHighlight(item) {
        const p1 = item.p1 ? this.mapToPixel(item.p1) : null;
        const p2 = item.p2 ? this.mapToPixel(item.p2) : null;

        this.ctx.save();
        this.ctx.strokeStyle = '#00e676';
        this.ctx.lineWidth = 1.5;
        this.ctx.setLineDash([4, 4]);

        if (p1 && p2 && p1.x !== null && p2.x !== null) {
            const minX = Math.min(p1.x, p2.x) - 6;
            const minY = Math.min(p1.y, p2.y) - 6;
            const w = Math.abs(p2.x - p1.x) + 12;
            const h = Math.abs(p2.y - p1.y) + 12;
            this.ctx.strokeRect(minX, minY, w, h);
        } else if (p1 && p1.x !== null && p1.y !== null) {
            this.ctx.beginPath();
            this.ctx.arc(p1.x, p1.y, 12, 0, 2 * Math.PI);
            this.ctx.stroke();
        } else if (Array.isArray(item.points) && item.points.length > 0) {
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            item.points.forEach(pt => {
                const p = this.mapToPixel(pt);
                if (p.x !== null && p.y !== null) {
                    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
                    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
                }
            });
            if (minX !== Infinity) {
                this.ctx.strokeRect(minX - 6, minY - 6, maxX - minX + 12, maxY - minY + 12);
            }
        }
        this.ctx.restore();
    }

    renderVolumeProfile(vrvp) {
        const range = this.chart.timeScale().getVisibleLogicalRange();
        if (!range) return;

        const visibleCandles = vrvp.candles.filter((_, idx) => idx >= range.from && idx <= range.to);
        if (visibleCandles.length === 0) return;

        let minPrice = Infinity, maxPrice = -Infinity;
        visibleCandles.forEach(c => {
            minPrice = Math.min(minPrice, c.low);
            maxPrice = Math.max(maxPrice, c.high);
        });

        if (minPrice === maxPrice) return;

        const numRows = vrvp.numRows || 24;
        const bucketSize = (maxPrice - minPrice) / numRows;

        const buckets = Array.from({ length: numRows }, () => ({ upVol: 0, downVol: 0, totalVol: 0 }));

        visibleCandles.forEach(c => {
            const avgP = (c.open + c.close + c.high + c.low) / 4;
            let bIdx = Math.floor((avgP - minPrice) / bucketSize);
            if (bIdx >= numRows) bIdx = numRows - 1;
            if (bIdx < 0) bIdx = 0;

            if (c.close >= c.open) buckets[bIdx].upVol += c.volume;
            else buckets[bIdx].downVol += c.volume;
            buckets[bIdx].totalVol += c.volume;
        });

        let maxBucketVol = 0;
        let pocIdx = 0;

        buckets.forEach((b, idx) => {
            if (b.totalVol > maxBucketVol) {
                maxBucketVol = b.totalVol;
                pocIdx = idx;
            }
        });

        if (maxBucketVol === 0) return;

        const rightX = this.canvas.width - 55;
        const maxBarWidth = 180;

        buckets.forEach((b, idx) => {
            const bMinP = minPrice + idx * bucketSize;
            const bMaxP = bMinP + bucketSize;

            const yTop = this.mainSeries.priceToCoordinate(bMaxP);
            const yBot = this.mainSeries.priceToCoordinate(bMinP);
            if (yTop === null || yBot === null) return;

            const barHeight = Math.max(Math.abs(yBot - yTop) - 1, 2);
            const totalWidth = (b.totalVol / maxBucketVol) * maxBarWidth;
            const upWidth = b.totalVol > 0 ? (b.upVol / b.totalVol) * totalWidth : 0;
            const downWidth = totalWidth - upWidth;

            this.ctx.fillStyle = idx === pocIdx ? 'rgba(8, 153, 129, 0.75)' : 'rgba(8, 153, 129, 0.45)';
            this.ctx.fillRect(rightX - upWidth - downWidth, Math.min(yTop, yBot), upWidth, barHeight);

            this.ctx.fillStyle = idx === pocIdx ? 'rgba(242, 54, 69, 0.75)' : 'rgba(242, 54, 69, 0.45)';
            this.ctx.fillRect(rightX - downWidth, Math.min(yTop, yBot), downWidth, barHeight);
        });

        const pocPrice = minPrice + (pocIdx + 0.5) * bucketSize;
        const pocY = this.mainSeries.priceToCoordinate(pocPrice);
        if (pocY !== null) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, pocY);
            this.ctx.lineTo(rightX, pocY);
            this.ctx.strokeStyle = '#f23645';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            this.ctx.fillStyle = '#f23645';
            this.ctx.font = 'bold 11px monospace';
            this.ctx.fillText(`POC: ${formatPrice(pocPrice)}`, rightX - 170, pocY - 4);
        }
    }

    renderItem(item) {
        switch (item.type) {
            case 'trend':
            case 'trendline': this.renderTrendline(item); break;
            case 'ray': this.renderRay(item); break;
            case 'horzline': this.renderHorzLine(item); break;
            case 'vertline': this.renderVertLine(item); break;
            case 'fibo': this.renderFibonacci(item); break;
            case 'fibext': this.renderFibExtension(item); break;
            case 'rectangle': this.renderRectangle(item); break;
            case 'ellipse': this.renderEllipse(item); break;
            case 'brush': this.renderBrush(item); break;
            case 'text':
            case 'callout': this.renderText(item); break;
            case 'pricetag': this.renderPriceTag(item); break;
            case 'longpos': this.renderRiskReward(item, true); break;
            case 'shortpos': this.renderRiskReward(item, false); break;
            case 'ruler': this.renderRuler(item); break;
            case 'avwap': this.renderAnchoredVWAP(item); break;
        }
    }

    renderTrendline(item) {
        const p1 = this.mapToPixel(item.p1);
        const p2 = this.mapToPixel(item.p2);
        if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

        this.ctx.beginPath();
        this.ctx.moveTo(p1.x, p1.y);
        this.ctx.lineTo(p2.x, p2.y);
        this.ctx.strokeStyle = item.color || '#2962ff';
        this.applyLineStyle(item, 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
        this.renderAnchor(p2.x, p2.y, isSel);
    }

    renderRay(item) {
        const p1 = this.mapToPixel(item.p1);
        const p2 = this.mapToPixel(item.p2);
        if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;

        let endX = p2.x;
        let endY = p2.y;

        if (dx !== 0 || dy !== 0) {
            let tList = [];
            if (dx > 0) tList.push((this.canvas.width - p1.x) / dx);
            if (dx < 0) tList.push((0 - p1.x) / dx);
            if (dy > 0) tList.push((this.canvas.height - p1.y) / dy);
            if (dy < 0) tList.push((0 - p1.y) / dy);

            const positiveTs = tList.filter(t => t > 0);
            if (positiveTs.length > 0) {
                const t = Math.min(...positiveTs);
                endX = p1.x + t * dx;
                endY = p1.y + t * dy;
            }
        }

        this.ctx.beginPath();
        this.ctx.moveTo(p1.x, p1.y);
        this.ctx.lineTo(endX, endY);
        this.ctx.strokeStyle = item.color || '#2962ff';
        this.applyLineStyle(item, 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
        
        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
        this.renderAnchor(p2.x, p2.y, isSel);
    }

    renderHorzLine(item) {
        const p1 = this.mapToPixel(item.p1);
        if (p1.y === null) return;

        this.ctx.beginPath();
        this.ctx.moveTo(0, p1.y);
        this.ctx.lineTo(this.canvas.width, p1.y);
        this.ctx.strokeStyle = item.color || '#ff9800';
        this.applyLineStyle(item, 1.5, [4, 4]);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.fillStyle = item.color || '#ff9800';
        this.ctx.font = 'bold 11px monospace';
        const hLabel = item.text ? `${item.text} ── ${formatPrice(item.p1.price)}` : `── ${formatPrice(item.p1.price)}`;
        this.ctx.fillText(hLabel, this.canvas.width - 130, p1.y - 4);
        
        const isSel = (item === this.selectedDrawing);
        if (p1.x !== null) this.renderAnchor(p1.x, p1.y, isSel);
    }

    renderVertLine(item) {
        const p1 = this.mapToPixel(item.p1);
        if (p1.x === null) return;

        this.ctx.beginPath();
        this.ctx.moveTo(p1.x, 0);
        this.ctx.lineTo(p1.x, this.canvas.height);
        this.ctx.strokeStyle = item.color || '#ff9800';
        this.applyLineStyle(item, 1.5, [4, 4]);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        const isSel = (item === this.selectedDrawing);
        if (p1.y !== null) this.renderAnchor(p1.x, p1.y, isSel);
    }

    renderFibonacci(item) {
        const p1 = this.mapToPixel(item.p1);
        const p2 = this.mapToPixel(item.p2);
        if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

        const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1.0];
        const colors = ['#787b86', '#f23645', '#ff9800', '#4caf50', '#089981', '#00bcd4', '#2962ff'];
        const dy = p2.y - p1.y;
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);

        levels.forEach((lvl, idx) => {
            const y = p1.y + dy * lvl;
            const priceVal = item.p1.price + (item.p2.price - item.p1.price) * (1 - lvl);

            this.ctx.beginPath();
            this.ctx.moveTo(leftX, y);
            this.ctx.lineTo(rightX, y);
            this.ctx.strokeStyle = colors[idx % colors.length];
            this.ctx.lineWidth = 1;
            this.ctx.stroke();

            this.ctx.fillStyle = colors[idx % colors.length];
            this.ctx.font = '10px monospace';
            this.ctx.fillText(`${(lvl * 100).toFixed(1)}% (${formatPrice(priceVal)})`, leftX + 5, y - 3);
        });

        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
        this.renderAnchor(p2.x, p2.y, isSel);
    }

    renderFibExtension(item) {
        const p1 = this.mapToPixel(item.p1);
        const p2 = this.mapToPixel(item.p2);
        if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

        const levels = [0, 0.382, 0.618, 1.0, 1.618, 2.618];
        const colors = ['#787b86', '#ff9800', '#089981', '#2962ff', '#9c27b0', '#e91e63'];
        const dy = p2.y - p1.y;
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x) + 40;

        levels.forEach((lvl, idx) => {
            const y = p1.y + dy * lvl;
            const priceVal = item.p1.price + (item.p2.price - item.p1.price) * lvl;

            this.ctx.beginPath();
            this.ctx.moveTo(leftX, y);
            this.ctx.lineTo(rightX, y);
            this.ctx.strokeStyle = colors[idx % colors.length];
            this.ctx.lineWidth = 1.5;
            this.ctx.setLineDash([2, 2]);
            this.ctx.stroke();
            this.ctx.setLineDash([]);

            this.ctx.fillStyle = colors[idx % colors.length];
            this.ctx.font = '10px monospace';
            this.ctx.fillText(`Ext ${(lvl * 100).toFixed(1)}% (${formatPrice(priceVal)})`, leftX + 5, y - 3);
        });

        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
        this.renderAnchor(p2.x, p2.y, isSel);
    }

    renderRectangle(item) {
        const p1 = this.mapToPixel(item.p1);
        const p2 = this.mapToPixel(item.p2);
        if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.abs(p2.x - p1.x);
        const h = Math.abs(p2.y - p1.y);

        const op = (item.fillOpacity !== undefined ? item.fillOpacity : 15) / 100;
        this.ctx.fillStyle = this.hexToRgba(item.color || '#089981', op);
        this.ctx.fillRect(x, y, w, h);
        this.ctx.strokeStyle = item.color || '#089981';
        this.applyLineStyle(item, 1.5);
        this.ctx.strokeRect(x, y, w, h);
        this.ctx.setLineDash([]);

        if (item.text) {
            this.ctx.fillStyle = item.color || '#089981';
            this.ctx.font = 'bold 11px monospace';
            this.ctx.fillText(item.text, x + 6, y + 14);
        }

        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
        this.renderAnchor(p2.x, p2.y, isSel);
    }

    renderEllipse(item) {
        const p1 = this.mapToPixel(item.p1);
        const p2 = this.mapToPixel(item.p2);
        if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

        const cx = (p1.x + p2.x) / 2;
        const cy = (p1.y + p2.y) / 2;
        const rx = Math.abs(p2.x - p1.x) / 2;
        const ry = Math.abs(p2.y - p1.y) / 2;

        const op = (item.fillOpacity !== undefined ? item.fillOpacity : 15) / 100;
        this.ctx.beginPath();
        this.ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
        this.ctx.fillStyle = this.hexToRgba(item.color || '#2962ff', op);
        this.ctx.fill();
        this.ctx.strokeStyle = item.color || '#2962ff';
        this.applyLineStyle(item, 1.5);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        if (item.text) {
            this.ctx.fillStyle = item.color || '#2962ff';
            this.ctx.font = 'bold 11px monospace';
            this.ctx.fillText(item.text, cx - 20, cy);
        }

        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
        this.renderAnchor(p2.x, p2.y, isSel);
    }

    renderBrush(item) {
        if (!item.points || item.points.length < 2) return;
        this.ctx.beginPath();
        const p0 = this.mapToPixel(item.points[0]);
        if (p0.x === null) return;
        this.ctx.moveTo(p0.x, p0.y);

        const isSel = (item === this.selectedDrawing);

        for (let i = 1; i < item.points.length; i++) {
            const p = this.mapToPixel(item.points[i]);
            if (p.x !== null) this.ctx.lineTo(p.x, p.y);
        }
        this.ctx.strokeStyle = item.color || '#00bcd4';
        this.ctx.lineWidth = isSel ? 3 : 2;
        this.ctx.stroke();

        if (isSel) {
            item.points.forEach(pt => {
                const pix = this.mapToPixel(pt);
                if (pix.x !== null) this.renderAnchor(pix.x, pix.y, true);
            });
        }
    }

    renderText(item) {
        const p1 = this.mapToPixel(item.p1);
        if (p1.x === null || p1.y === null) return;

        this.ctx.fillStyle = item.color || '#ffeb3b';
        this.ctx.font = 'bold 12px monospace';
        this.ctx.fillText(`📍 ${item.text}`, p1.x, p1.y);
        
        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
    }

    renderPriceTag(item) {
        const p1 = this.mapToPixel(item.p1);
        if (p1.x === null || p1.y === null) return;

        const label = formatPrice(item.p1.price);
        this.ctx.fillStyle = item.color || '#2962ff';
        this.ctx.fillRect(p1.x, p1.y - 10, 80, 20);
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 11px monospace';
        this.ctx.fillText(label, p1.x + 8, p1.y + 4);

        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
    }

    // RENDERIZADO DE POSICIÓN LARGA / CORTA (RISK-REWARD ZONAS EN CANVAS)
    renderRiskReward(item, isLong) {
        const p1 = this.mapToPixel(item.p1);
        const p2 = this.mapToPixel(item.p2);
        if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

        const entryPrice = item.p1.price;
        const targetPrice = item.targetPrice !== undefined ? item.targetPrice : item.p2.price;
        
        let stopPrice = item.stopPrice;
        if (stopPrice === undefined) {
            const diff = Math.abs(targetPrice - entryPrice);
            stopPrice = isLong ? entryPrice - diff : entryPrice + diff;
            item.stopPrice = stopPrice;
        }

        const entryPixel = this.mapToPixel(item.p1);
        const targetPixel = this.mapToPixel({ price: targetPrice, time: item.p1.time });
        const stopPixel = this.mapToPixel({ price: stopPrice, time: item.p1.time });

        if (entryPixel.y === null || targetPixel.y === null || stopPixel.y === null) return;

        const entryY = entryPixel.y;
        const targetY = targetPixel.y;
        const stopY = stopPixel.y;

        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        const width = Math.max(rightX - leftX, 60);

        const minY = Math.min(entryY, targetY, stopY);
        const maxY = Math.max(entryY, targetY, stopY);

        // 1. Zona de Objetivo (VERDE #089981) - Entre Entry y Target
        const targetTopY = Math.min(entryY, targetY);
        const targetHeight = Math.abs(entryY - targetY);
        this.ctx.fillStyle = 'rgba(8, 153, 129, 0.35)';
        this.ctx.fillRect(leftX, targetTopY, width, targetHeight);

        // 2. Zona de Stop Loss (ROJO #f23645) - Entre Entry y Stop
        const stopTopY = Math.min(entryY, stopY);
        const stopHeight = Math.abs(entryY - stopY);
        this.ctx.fillStyle = 'rgba(242, 54, 69, 0.35)';
        this.ctx.fillRect(leftX, stopTopY, width, stopHeight);

        // 3. Borde exterior
        this.ctx.strokeStyle = item.color || (isLong ? '#089981' : '#f23645');
        this.ctx.lineWidth = 1.5;
        this.ctx.strokeRect(leftX, minY, width, maxY - minY);

        // 4. Línea central de Entrada
        this.ctx.beginPath();
        this.ctx.moveTo(leftX, entryY);
        this.ctx.lineTo(leftX + width, entryY);
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1.5;
        this.ctx.stroke();

        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
        this.renderAnchor(p2.x, p2.y, isSel);
    }

    renderRuler(item) {
        const p1 = this.mapToPixel(item.p1);
        const p2 = this.mapToPixel(item.p2);
        if (p1.x === null || p1.y === null || p2.x === null || p2.y === null) return;

        const priceDiff = item.p2.price - item.p1.price;
        const pctDiff = item.p1.price > 0 ? ((priceDiff) / item.p1.price) * 100 : 0;

        this.ctx.beginPath();
        this.ctx.moveTo(p1.x, p1.y);
        this.ctx.lineTo(p2.x, p2.y);
        this.ctx.strokeStyle = '#ffeb3b';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.fillStyle = '#ffeb3b';
        this.ctx.font = 'bold 11px monospace';
        this.ctx.fillText(`📐 ${formatPrice(priceDiff)} (${pctDiff >= 0 ? '+' : ''}${pctDiff.toFixed(2)}%)`, (p1.x + p2.x)/2, (p1.y + p2.y)/2 - 8);

        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(p1.x, p1.y, isSel);
        this.renderAnchor(p2.x, p2.y, isSel);
    }

    renderAnchoredVWAP(item) {
        if (!item.p1 || !this.candles || this.candles.length === 0 || !window.IndicatorsEngine) return;
        const p1Pix = this.mapToPixel(item.p1);
        const anchorTime = item.p1.time;
        const mult1 = item.mult1 || 1.0;
        const mult2 = item.mult2 || 2.0;
        const color = item.color || '#2962ff';

        const avwapSeries = this.getCachedAnchoredVWAP(item);
        if (!avwapSeries || avwapSeries.length === 0) return;

        const pts = [];
        for (let i = 0; i < avwapSeries.length; i++) {
            const pt = avwapSeries[i];
            const x = this.chart && this.chart.timeScale() ? this.chart.timeScale().timeToCoordinate(pt.time) : null;
            if (x === null || x === undefined) continue;
            const yMid = this.mainSeries ? this.mainSeries.priceToCoordinate(pt.value) : null;
            const yUp1 = this.mainSeries ? this.mainSeries.priceToCoordinate(pt.upper1) : null;
            const yLo1 = this.mainSeries ? this.mainSeries.priceToCoordinate(pt.lower1) : null;
            const yUp2 = this.mainSeries ? this.mainSeries.priceToCoordinate(pt.upper2) : null;
            const yLo2 = this.mainSeries ? this.mainSeries.priceToCoordinate(pt.lower2) : null;

            if (yMid !== null) {
                pts.push({ x, yMid, yUp1, yLo1, yUp2, yLo2, value: pt.value });
            }
        }

        if (pts.length < 2) {
            if (p1Pix.x !== null && p1Pix.y !== null) {
                this.renderAnchor(p1Pix.x, p1Pix.y, item === this.selectedDrawing);
            }
            return;
        }

        // 1. Sombrear canal entre bandas ±2σ si showBands está activo
        if (item.showBands !== false) {
            if (pts[0].yUp2 !== null && pts[0].yLo2 !== null) {
                this.ctx.beginPath();
                this.ctx.moveTo(pts[0].x, pts[0].yUp2);
                for (let i = 1; i < pts.length; i++) this.ctx.lineTo(pts[i].x, pts[i].yUp2);
                for (let i = pts.length - 1; i >= 0; i--) this.ctx.lineTo(pts[i].x, pts[i].yLo2);
                this.ctx.closePath();
                this.ctx.fillStyle = 'rgba(41, 98, 255, 0.08)';
                this.ctx.fill();
            }

            // 2. Líneas de Bandas ±2σ (dashed)
            this.ctx.setLineDash([3, 3]);
            this.ctx.lineWidth = 1;
            this.ctx.strokeStyle = 'rgba(41, 98, 255, 0.45)';
            if (pts[0].yUp2 !== null) {
                this.ctx.beginPath();
                this.ctx.moveTo(pts[0].x, pts[0].yUp2);
                for (let i = 1; i < pts.length; i++) this.ctx.lineTo(pts[i].x, pts[i].yUp2);
                this.ctx.stroke();
            }
            if (pts[0].yLo2 !== null) {
                this.ctx.beginPath();
                this.ctx.moveTo(pts[0].x, pts[0].yLo2);
                for (let i = 1; i < pts.length; i++) this.ctx.lineTo(pts[i].x, pts[i].yLo2);
                this.ctx.stroke();
            }

            // 3. Líneas de Bandas ±1σ (dashed suave)
            this.ctx.strokeStyle = 'rgba(0, 188, 212, 0.6)';
            if (pts[0].yUp1 !== null) {
                this.ctx.beginPath();
                this.ctx.moveTo(pts[0].x, pts[0].yUp1);
                for (let i = 1; i < pts.length; i++) this.ctx.lineTo(pts[i].x, pts[i].yUp1);
                this.ctx.stroke();
            }
            if (pts[0].yLo1 !== null) {
                this.ctx.beginPath();
                this.ctx.moveTo(pts[0].x, pts[0].yLo1);
                for (let i = 1; i < pts.length; i++) this.ctx.lineTo(pts[i].x, pts[i].yLo1);
                this.ctx.stroke();
            }
            this.ctx.setLineDash([]);
        }

        // 4. Línea Central AVWAP
        this.ctx.beginPath();
        this.ctx.moveTo(pts[0].x, pts[0].yMid);
        for (let i = 1; i < pts.length; i++) this.ctx.lineTo(pts[i].x, pts[i].yMid);
        this.ctx.strokeStyle = color;
        this.applyLineStyle(item, 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        // 5. Badge flotante al final del trazo
        const lastPt = pts[pts.length - 1];
        if (lastPt) {
            const badgeText = `AVWAP: ${formatPrice(lastPt.value)}`;
            this.ctx.font = 'bold 10px monospace';
            const textW = this.ctx.measureText(badgeText).width;
            this.ctx.fillStyle = color;
            this.ctx.beginPath();
            if (typeof this.ctx.roundRect === 'function') {
                this.ctx.roundRect(lastPt.x + 4, lastPt.yMid - 9, textW + 8, 18, 4);
            } else {
                this.ctx.rect(lastPt.x + 4, lastPt.yMid - 9, textW + 8, 18);
            }
            this.ctx.fill();
            this.ctx.fillStyle = '#ffffff';
            this.ctx.fillText(badgeText, lastPt.x + 8, lastPt.yMid + 4);
        }

        // 6. Ancla en el origen
        const isSel = (item === this.selectedDrawing);
        this.renderAnchor(pts[0].x, pts[0].yMid, isSel);
    }

    renderAnchor(x, y, isSelected = false) {
        if (x === null || y === null) return;
        this.ctx.beginPath();
        this.ctx.arc(x, y, isSelected ? 6 : 4, 0, 2 * Math.PI);
        this.ctx.fillStyle = isSelected ? '#00e676' : '#2962ff';
        this.ctx.fill();
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = isSelected ? 2 : 1;
        this.ctx.stroke();
    }
}
