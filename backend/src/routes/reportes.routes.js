const router = require('express').Router();
const c = require('../controllers/reportes.controller');
const { authRequired, requireRole } = require('../middleware/auth');

router.use(authRequired, requireRole('administrador'));
router.get('/resumen', c.resumen);
router.get('/ventas-diarias', c.ventasDiarias);
router.get('/platos-mas-vendidos', c.platosMasVendidos);

module.exports = router;
