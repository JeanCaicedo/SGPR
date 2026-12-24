// Las funciones de database/schema.sql lanzan sus errores con el codigo
// PT<status HTTP>. Aqui se pasa ese status al manejador de errores de Express.
function errorSql(error) {
  const codigo = /^PT(\d{3})$/.exec(error.code || '');
  if (!codigo) return error;
  const err = new Error(error.message);
  err.status = Number(codigo[1]);
  return err;
}

module.exports = { errorSql };
