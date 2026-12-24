const { z } = require('zod');

// Topes para que un numero enorme responda 400 en vez de desbordar la columna
const MAX_PRECIO = 100_000_000;
const MAX_STOCK = 10_000_000;
const MAX_PERSONAS = 1000;

// Los mismos 9 digitos que acepta middleware/idEntero.js
const idSchema = z.number().int().nonnegative().max(999_999_999);

module.exports = { MAX_PRECIO, MAX_STOCK, MAX_PERSONAS, idSchema };
