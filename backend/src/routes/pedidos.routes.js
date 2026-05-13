const router = require('express').Router();
const c = require('../controllers/pedidos.controller');
const { authRequired, requireRole } = require('../middleware/auth');

router.use(authRequired);

router.get('/', c.listarPedidos);
router.get('/:id', c.obtenerPedido);
router.post('/', c.crearPedido);
router.patch('/:id/estado', requireRole('mesero', 'administrador'), c.cambiarEstado);
router.post('/:id/facturar', requireRole('mesero', 'administrador'), c.facturar);

module.exports = router;
