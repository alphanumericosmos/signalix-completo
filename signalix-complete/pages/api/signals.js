import { getSignals, setSignals } from "../../lib/storage";
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-admin-secret");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method === "GET") {
    try { return res.status(200).json(await getSignals()); }
    catch { return res.status(500).json({ error: "Erro ao carregar sinais" }); }
  }
  if (req.method === "POST") {
    const secret = req.headers["x-admin-secret"];
    const expected = process.env.ADMIN_SECRET;
    if (expected && secret !== expected) return res.status(401).json({ error: "Não autorizado" });
    try {
      const signals = req.body;
      if (!Array.isArray(signals)) return res.status(400).json({ error: "Payload deve ser array" });
      await setSignals(signals);
      return res.status(200).json({ ok: true, count: signals.length });
    } catch { return res.status(500).json({ error: "Erro ao salvar sinais" }); }
  }
  return res.status(405).json({ error: "Método não permitido" });
}
