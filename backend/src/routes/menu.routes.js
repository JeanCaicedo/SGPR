const router = require('express').Router();
const c = require('../controllers/menu.controller');
const { authRequired, requireRole } = require('../middleware/auth');

router.get('/categorias', c.listarCategorias);
router.get('/platos', c.listarPlatos);

router.post('/categorias', authRequired, requireRole('administrador'), c.crearCategoria);
router.post('/platos', authRequired, requireRole('administrador'), c.crearPlato);
router.put('/platos/:id', authRequired, requireRole('administrador'), c.actualizarPlato);
router.delete('/platos/:id', authRequired, requireRole('administrador'), c.eliminarPlato);

module.exports = router;
