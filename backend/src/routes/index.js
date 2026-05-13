const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/menu', require('./menu.routes'));
router.use('/pedidos', require('./pedidos.routes'));
router.use('/reservas', require('./reservas.routes'));
router.use('/mesas', require('./mesas.routes'));
router.use('/inventario', require('./inventario.routes'));
router.use('/proveedores', require('./proveedores.routes'));
router.use('/reportes', require('./reportes.routes'));
router.use('/usuarios', require('./usuarios.routes'));

module.exports = router;
