// Para router.param('id', idEntero): un id que no es un entero de la base no existe
function idEntero(_req, res, next, id) {
  if (!/^\d{1,9}$/.test(id)) return res.status(404).json({ error: 'No encontrado' });
  next();
}

module.exports = { idEntero };
