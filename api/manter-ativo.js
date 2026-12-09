// Ping diário (Vercel Cron) para o Supabase gratuito não pausar o projeto por inatividade.
// Faz uma consulta mínima ao banco. Usa a URL e a chave pública (anon), as mesmas do interno.html.
module.exports = async function handler(req, res) {
  const url = process.env.SUPABASE_URL || "https://fbafioyjrnzifsgxvukm.supabase.co";
  const anon = process.env.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZiYWZpb3lqcm56aWZzZ3h2dWttIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQxODI3NjksImV4cCI6MjEwOTc1ODc2OX0.T8ATW-rWoKh9U_d0_sTY0BViZHOJ_FKMqBqCw4ImAsE";
  try {
    const r = await fetch(`${url}/rest/v1/catalogo?select=peca&limit=1`, { headers: { apikey: anon, authorization: `Bearer ${anon}` } });
    res.status(200).json({ ok: r.ok, status: r.status, em: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ ok: false, erro: String(e && e.message || e) });
  }
};
