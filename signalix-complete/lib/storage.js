const KEY = "sgx:signals:v5";
let _mem = null;

async function upGet(key) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const r = await fetch(`${url}/get/${encodeURIComponent(key)}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!r.ok) return null;
    const { result } = await r.json();
    return result ? JSON.parse(result) : null;
  } catch { return null; }
}

async function upSet(key, value) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return false;
  try {
    const r = await fetch(`${url}/set/${encodeURIComponent(key)}`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(JSON.stringify(value)) });
    return r.ok;
  } catch { return false; }
}

export const SEED_SIGNALS = [
  { id:"s1", asset:"BTC/USD", type:"crypto", dir:"COMPRA", forca:8, entrada:94200, sl:91300, tp1:96500, tp2:98000, tp3:99800, resumo:"Rompimento de resistência com volume acima da média. Momentum positivo confirmado pelo MACD.", planos:["Starter","Pro","Elite"], status:"ATIVO", resultado:"+4.2%", ts:"15/05 09:30", confianca:87, rr:2.8 },
  { id:"s2", asset:"NVDA/USD", type:"stock", dir:"COMPRA", forca:9, entrada:875, sl:848, tp1:912, tp2:935, tp3:960, resumo:"Cup & handle com volume confirmatório. ADX=34 indica tendência forte.", planos:["Pro","Elite"], status:"ATIVO", resultado:"+6.1%", ts:"14/05 14:20", confianca:91, rr:3.1 },
  { id:"s3", asset:"EUR/USD", type:"forex", dir:"VENDA", forca:7, entrada:1.0845, sl:1.092, tp1:1.074, tp2:1.068, tp3:1.061, resumo:"Divergência bearish no RSI. Topo duplo no H4.", planos:["Elite"], status:"FECHADO", resultado:"+2.8%", ts:"13/05 15:45", confianca:79, rr:2.6 },
  { id:"s4", asset:"SOL/USD", type:"crypto", dir:"COMPRA", forca:9, entrada:162, sl:155, tp1:170, tp2:178, tp3:188, resumo:"Suporte em EMA55 + volume 2.1x acima da média. Three White Soldiers no H4.", planos:["Pro","Elite"], status:"FECHADO", resultado:"+7.1%", ts:"12/05 09:00", confianca:93, rr:3.4 },
];

export async function getSignals() {
  const d = await upGet(KEY);
  if (d && Array.isArray(d)) return d;
  if (_mem && Array.isArray(_mem)) return _mem;
  return SEED_SIGNALS;
}

export async function setSignals(signals) {
  _mem = signals;
  await upSet(KEY, signals);
  return true;
}
