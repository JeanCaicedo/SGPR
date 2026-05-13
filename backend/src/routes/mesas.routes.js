const router = require('express').Router();
const c = require('../controllers/mesas.controller');
const { authRequired, requireRole } = require('../middleware/auth');

router.get('/', c.listar);
router.use(authRequired);
router.post('/', requireRole('administrador'), c.crear);
router.patch('/:id/estado', requireRole('mesero','administrador'), c.cambiarEstado);

module.exports = router;
