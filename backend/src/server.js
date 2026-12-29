require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const routes = require('./routes');
const demo = process.env.DEMO === 'true' && require('./demo');

const app = express();

// Proxies que hay delante de la API. Sin esto req.ip es la del proxy de Render
// y todos los usuarios comparten el mismo limite de intentos.
app.set('trust proxy', Number(process.env.TRUST_PROXY || 1));

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*', credentials: true }));
if (demo) app.use('/api', demo.limites);
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

const VENTANA_MS = 15 * 60 * 1000;
app.use('/api/auth', rateLimit({ windowMs: VENTANA_MS, max: 50 }));
// Los ingresos correctos no cuentan: solo se frena a quien prueba claves
app.use('/api/auth/login', rateLimit({
  windowMs: VENTANA_MS,
  max: 10,
  skipSuccessfulRequests: true,
  message: { error: 'Demasiados intentos. Espera 15 minutos.' },
}));
app.use('/api', routes);

app.get('/', (_req, res) => res.json({ ok: true, service: 'SGPR API', version: '1.0.0' }));
app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use((req, res) => res.status(404).json({ error: 'No encontrado', path: req.path }));
app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  // Los codigos 22xxx de PostgreSQL son datos que no caben o no tienen el formato de la columna
  if (/^22/.test(err.code)) return res.status(400).json({ error: 'Datos inválidos' });
  // El mensaje solo sale si el error trae un status 4xx; los demas pueden describir la base
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.message });
  res.status(500).json({ error: 'Error interno' });
});

if (require.main === module) {
  const PORT = process.env.PORT || 4000;
  const escuchar = () => app.listen(PORT, () => console.log(`[SGPR] API escuchando en :${PORT}`));
  if (demo) demo.iniciar().then(escuchar);
  else escuchar();
}

module.exports = app;
