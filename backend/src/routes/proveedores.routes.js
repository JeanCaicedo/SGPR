const router = require('express').Router();
const c = require('../controllers/proveedores.controller');
const { authRequired, requireRole } = require('../middleware/auth');

router.use(authRequired, requireRole('administrador'));
router.get('/', c.listar);
router.post('/', c.crear);
router.put('/:id', c.actualizar);
router.delete('/:id', c.eliminar);

module.exports = router;
