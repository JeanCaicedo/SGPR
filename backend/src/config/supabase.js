// Con DEMO=true no hay Supabase: responde una base en memoria con datos inventados
if (process.env.DEMO === 'true') {
  module.exports = require('../demo').cliente;
  return;
}

const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.warn('[supabase] Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env');
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

module.exports = supabase;
