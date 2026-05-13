const router = require('express').Router();
const c = require('../controllers/inventario.controller');
const { authRequired, requireRole } = require('../middleware/auth');

router.use(authRequired, requireRole('administrador','mesero'));
router.get('/', c.listar);
router.get('/alertas', c.alertas);
router.post('/', requireRole('administrador'), c.crear);
router.put('/:id', requireRole('administrador'), c.actualizar);
router.delete('/:id', requireRole('administrador'), c.eliminar);

module.exports = router;
