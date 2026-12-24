// El restaurante opera en Colombia y el servidor corre en UTC: sin esto el
// "dia de hoy" cambiaria a las 7 p. m. Colombia no tiene horario de verano.
const ZONA = 'America/Bogota';
const DESFASE = '-05:00';

// Fecha actual en Colombia, formato YYYY-MM-DD
function hoy(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(ahora);
}

module.exports = { hoy, DESFASE };
