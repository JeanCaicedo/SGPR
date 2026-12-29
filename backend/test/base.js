const base = require('../src/demo/base');

// Dos platos que comparten insumo: hay 10 de Carne y 10 de Papa
async function cargarDatos(db) {
  await db.exec(`
    insert into mesas (numero, capacidad) values (1, 2), (2, 4);
    insert into platos (nombre, precio) values ('Hamburguesa', 10000), ('Papas', 5000), ('Agua', 2000);
    insert into inventario (nombre, stock) values ('Carne', 10), ('Papa', 10);
    insert into plato_insumos (plato_id, inventario_id, cantidad) values (1, 1, 1), (1, 2, 2), (2, 2, 3);
  `);
}

module.exports = { ...base, cargarDatos };
