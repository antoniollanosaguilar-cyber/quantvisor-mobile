# 📱 QuantVisor Pro Mobile - Cloud 24/7

Plataforma cuantitativa estilo TradingView Mobile con ingestión en vivo desde Yahoo Finance, Backtesting, MT5 Paper Runner 24/7 y soporte **PWA instalable en Android/iPhone**.

## 🚀 Despliegue en Render (Gratis 24/7 con URL HTTPS Fija)

1. Ve a [https://render.com](https://render.com) e inicia sesión con GitHub.
2. Haz clic en **New +** > **Web Service** y selecciona tu repositorio (`quantvisor-cloud-247` o `quantvisor-mobile`).
3. Configuración del servicio:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Health Check Path:** `/health`
4. Variables de entorno (**Environment Variables**):
   - **`QV_PASSWORD`** *(obligatoria)*: clave para proteger tu acceso desde internet.
   - `QV_USER` *(opcional)*: usuario (por defecto `admin`).
   - `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` *(opcional)*: persistencia 24/7 del Paper Runner en plan Free.
5. Pulsa **Create Web Service**. Render generará una URL HTTPS permanente (por ejemplo `https://quantvisor-mobile.onrender.com`) que funcionará **incluso con tu PC apagada**.

---

## 📲 Instalación en 1 Toque en Celular Android

1. Abre tu URL HTTPS fija de Render en **Chrome Android** e inicia sesión con `QV_USER` / `QV_PASSWORD`.
2. Toca **📲 Instalar App** en el banner inferior (o **⋮ → Instalar aplicación**).
3. Quedará instalada con icono en pantalla de inicio y atajos directos a Gráfico, Backtest y MT5 Runner.
