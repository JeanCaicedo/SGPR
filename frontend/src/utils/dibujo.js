// Decide qué dibujo representa a un plato sin foto: primero por su nombre y, si
// no dice nada, por su categoría. Las dos son texto libre que escribe el administrador.
const POR_NOMBRE = [
  ['cafe', /\b(cafe|tinto|capuchino|chocolate caliente)\b/],
  ['vaso', /\b(jugo|limonada|agua|gaseosa|cerveza|coctel|te|malteada|batido|michelada)\b/],
  ['empanada', /empanada/],
  ['carimanola', /carimanola|deditos|croqueta/],
  ['patacon', /patacon|tajada|arepa/],
  ['sopa', /sopa|sancocho|crema de|ajiaco|mondongo|mote/],
  ['arroz', /arroz|paella/],
  ['pescado', /pescado|mojarra|pargo|robalo|bocachico|lebranche/],
  ['bandeja', /bandeja|tipico/],
  ['posta', /posta|guiso|sudado|estofad/],
  ['parrilla', /pollo|pechuga|carne|lomo|churrasco|costilla|cerdo/],
  ['postre', /torta|tres leches|brownie/],
  ['flan', /flan|natilla|enyucado|cocada|helado/],
];
const POR_CATEGORIA = [
  ['patacon', /entrada|picada/],
  ['sopa', /sopa/],
  ['vaso', /bebida|jugo|coctel/],
  ['postre', /postre|dulce/],
  ['parrilla', /carne|parrilla/],
  ['pescado', /pescado|mar/],
  ['bandeja', /principal|fuerte/],
];
const COLOR_LIQUIDO = [
  ['#8e1f45', /mora|corozo|uva/],
  ['#f2a21e', /mango|maracuya|naranja|cerveza/],
  ['#b9c94a', /lulo|hierbabuena/],
  ['#fbf3df', /coco|leche|avena|mote|crema/],
  ['#e4607a', /guayaba|fresa|sandia/],
  ['#e9e59a', /limon/],
];

const plano = t => String(t || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const buscar = (reglas, texto) => reglas.find(([, patron]) => patron.test(texto))?.[0];

export const dibujoDe = (nombre, categoria) =>
  buscar(POR_NOMBRE, plano(nombre)) || buscar(POR_CATEGORIA, plano(categoria)) || 'plato';

// Color de la bebida o la sopa; undefined si el nombre no lo dice
export const colorLiquido = nombre => buscar(COLOR_LIQUIDO, plano(nombre));
