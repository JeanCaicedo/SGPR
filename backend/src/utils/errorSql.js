// Las funciones de database/schema.sql lanzan sus errores con el codigo
// PT<status HTTP>. Aqui se pasa ese status al manejador de errores de Express.
function errorSql(error) {
  const codigo = /^PT(\d{3})$/.exec(error.code || '');
  if (!codigo) return error;
  // cancelar_pedido escribe "ya esta" sin tilde en la base
  const err = new Error(error.message.replace(/^El pedido ya esta /, 'El pedido ya está '));
  err.status = Number(codigo[1]);
  return err;
}

module.exports = { errorSql };
