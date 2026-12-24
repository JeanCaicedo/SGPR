const router = require('express').Router();
const c = require('../controllers/reservas.controller');
const { authRequired } = require('../middleware/auth');
const { idEntero } = require('../middleware/idEntero');

router.use(authRequired);
router.param('id', idEntero);
router.get('/disponibilidad', c.disponibilidad);
router.get('/', c.listar);
router.post('/', c.crear);
router.patch('/:id/cancelar', c.cancelar);

module.exports = router;
