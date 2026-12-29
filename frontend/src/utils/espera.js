// Llama a `probar` hasta que responda. Avisa si tarda más de `paciencia` ms y se rinde a los `tope` ms.
export async function esperar(probar, avisar, { paciencia = 1500, cada = 3000, tope = 300000 } = {}) {
  const inicio = Date.now();
  const reloj = setTimeout(avisar, paciencia, true);
  try {
    for (;;) {
      try { return await probar(); }
      catch (e) { if (Date.now() - inicio > tope) throw e; }
      await new Promise(listo => setTimeout(listo, cada));
    }
  } finally {
    clearTimeout(reloj);
    avisar(false);
  }
}
