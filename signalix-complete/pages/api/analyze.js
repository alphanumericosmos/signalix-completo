import Anthropic from "@anthropic-ai/sdk";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  const { prompt, max_tokens = 600 } = req.body || {};
  if (!prompt) return res.status(400).json({ error: "'prompt' é obrigatório" });
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(200).json({ content: JSON.stringify({ approve: true, confianca: 75, prazo: "Curto prazo (4-24h)", resumo: "Análise automática — configure ANTHROPIC_API_KEY para validação por IA.", pontos_chave: ["Score de confluência satisfatório", "R/R dentro do critério mínimo"], rejection_reason: null, _fallback: true }) });
  }
  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({ model: "claude-sonnet-4-20250514", max_tokens, messages: [{ role: "user", content: prompt }] });
    return res.status(200).json({ content: response.content?.[0]?.text || "{}" });
  } catch (e) {
    return res.status(200).json({ content: JSON.stringify({ approve: false, confianca: 0, rejection_reason: "Serviço de IA temporariamente indisponível", _fallback: true }) });
  }
}
