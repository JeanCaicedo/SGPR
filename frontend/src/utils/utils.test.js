import test from 'node:test';
import assert from 'node:assert/strict';
import { dia, dinero, haceCuanto, hora, hoy, mensajeError } from './formato.js';
import { esperar } from './espera.js';
import { colorLiquido, dibujoDe } from './dibujo.js';

test('dinero en pesos, sin decimales', () => {
  assert.equal(dinero(1284000).replace(/\s/g, ' '), '$ 1.284.000');
  assert.equal(dinero(undefined).replace(/\s/g, ' '), '$ 0');
});

test('una fecha sin hora no se corre de día', () => {
  assert.equal(dia('2026-12-24'), 'jue 24 dic');
  assert.equal(hora('19:00:00'), '19:00');
});

test('hoy es el día de Colombia aunque en UTC ya sea mañana', () => {
  assert.equal(hoy(new Date('2026-12-25T01:00:00Z')), '2026-12-24');
});

test('hace cuánto', () => {
  const ahora = Date.parse('2026-12-24T20:00:00-05:00');
  const hace = min => haceCuanto(new Date(ahora - min * 60000).toISOString(), ahora);
  assert.equal(hace(0), 'ahora');
  assert.equal(hace(5), 'hace 5 min');
  assert.equal(hace(60), 'hace 1 h');
  assert.equal(hace(135), 'hace 2 h 15 min');
  assert.equal(hace(24 * 60 + 90), 'mié 23 dic, 18:30');
});

test('el dibujo sale del nombre y, si no, de la categoría', () => {
  assert.equal(dibujoDe('Empanadas de carne (3 und.)', 'Entradas'), 'empanada');
  assert.equal(dibujoDe('Carimañolas de queso', 'Entradas'), 'carimanola');
  assert.equal(dibujoDe('Arroz de lisa', 'Platos principales'), 'arroz');
  assert.equal(dibujoDe('Café campesino', 'Bebidas'), 'cafe');
  assert.equal(dibujoDe('Tres leches'), 'postre');
  assert.equal(dibujoDe('Especial de la casa', null), 'plato');
  assert.equal(colorLiquido('Limonada de coco'), '#fbf3df');
});

test('el mensaje de un error de la API', () => {
  assert.equal(mensajeError({ response: { status: 409, data: { error: 'Un pedido servido no puede pasar a en_cocina' } } }), 'Un pedido servido no puede pasar a en cocina');
  assert.match(mensajeError({ response: { status: 500, data: { error: 'Error interno' } } }), /^No se pudo/);
  assert.match(mensajeError({ response: { status: 502, data: '<html>' } }), /^No se pudo/);
  assert.match(mensajeError({}), /^No hay conexión/);
});

test('esperar insiste hasta que la API responde y avisa mientras tanto', async () => {
  const avisos = [];
  let intentos = 0;
  const probar = async () => { if (++intentos < 3) throw new Error('dormida'); return 'lista'; };
  assert.equal(await esperar(probar, v => avisos.push(v), { paciencia: 1, cada: 20 }), 'lista');
  assert.equal(intentos, 3);
  assert.deepEqual(avisos, [true, false]);

  // Si responde enseguida no avisa, y si nunca responde se rinde con el error
  avisos.length = 0;
  await esperar(async () => 1, v => avisos.push(v));
  assert.deepEqual(avisos, [false]);
  await assert.rejects(esperar(async () => { throw new Error('caída'); }, () => {}, { cada: 1, tope: 5 }), /caída/);
});
