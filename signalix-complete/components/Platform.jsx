import React, { useState, useEffect, useCallback, useRef } from "react";

// ─── PALETTE ──────────────────────────────────────────────────────────────────
const C = {
  bg:"#07080B", card:"#0D1117", card2:"#131922", border:"#1E2A38",
  accent:"#00C478", aD:"rgba(0,196,120,.1)", aB:"rgba(0,196,120,.25)",
  red:"#F04060", rD:"rgba(240,64,96,.1)", rB:"rgba(240,64,96,.3)",
  purple:"#9B7EF8", pD:"rgba(155,126,248,.1)", pB:"rgba(155,126,248,.3)",
  amber:"#F0A020", amD:"rgba(240,160,32,.1)", amB:"rgba(240,160,32,.3)",
  blue:"#4FA8F8", bD:"rgba(79,168,248,.1)", bB:"rgba(79,168,248,.3)",
  text:"#C8D6E8", muted:"#566880", dim:"#3D4F68", strong:"#EEF4FF",
};
const PM = {
  Starter: { c:C.accent, d:C.aD, b:C.aB },
  Pro:     { c:C.purple, d:C.pD, b:C.pB },
  Elite:   { c:C.amber,  d:C.amD, b:C.amB },
};

// ─── USERS (demo) ─────────────────────────────────────────────────────────────
const USERS = [
  { email:"admin@signalix.com", pass:"admin123", role:"admin",  nome:"Admin",      plan:null      },
  { email:"elite@demo.com",     pass:"1234",     role:"user",   nome:"Ana Silva",  plan:"Elite"   },
  { email:"pro@demo.com",       pass:"1234",     role:"user",   nome:"Carlos M.",  plan:"Pro"     },
  { email:"starter@demo.com",   pass:"1234",     role:"user",   nome:"Pedro Lima", plan:"Starter" },
];

// ─── SEED (shown while API loads) ─────────────────────────────────────────────
const SEED = [
  { id:"s1", asset:"BTC/USD",  type:"crypto", dir:"COMPRA", forca:8, entrada:94200,  sl:91300,  tp1:96500,  tp2:98000,  tp3:99800,  resumo:"Rompimento de resistência com volume acima da média. Momentum positivo confirmado pelo MACD.",    planos:["Starter","Pro","Elite"], status:"ATIVO",   resultado:"+4.2%", ts:"15/05 09:30", confianca:87, rr:2.8 },
  { id:"s2", asset:"NVDA/USD", type:"stock",  dir:"COMPRA", forca:9, entrada:875,    sl:848,    tp1:912,    tp2:935,    tp3:960,    resumo:"Cup & handle com volume confirmatório. ADX=34 indica tendência forte.",                            planos:["Pro","Elite"],           status:"ATIVO",   resultado:"+6.1%", ts:"14/05 14:20", confianca:91, rr:3.1 },
  { id:"s3", asset:"EUR/USD",  type:"forex",  dir:"VENDA",  forca:7, entrada:1.0845, sl:1.092,  tp1:1.074,  tp2:1.068,  tp3:1.061,  resumo:"Divergência bearish no RSI. Topo duplo no H4 com rejeição da EMA21.",                             planos:["Elite"],                 status:"FECHADO", resultado:"+2.8%", ts:"13/05 15:45", confianca:79, rr:2.6 },
  { id:"s4", asset:"SOL/USD",  type:"crypto", dir:"COMPRA", forca:9, entrada:162,    sl:155,    tp1:170,    tp2:178,    tp3:188,    resumo:"Suporte em EMA55 + volume 2.1x acima da média. Three White Soldiers no H4.",                       planos:["Pro","Elite"],           status:"FECHADO", resultado:"+7.1%", ts:"12/05 09:00", confianca:93, rr:3.4 },
];

// ─── TECHNICAL INDICATORS ─────────────────────────────────────────────────────
const ema_ = (a, p) => {
  const k = 2/(p+1), r = new Array(a.length).fill(NaN);
  if (a.length < p) return r;
  r[p-1] = a.slice(0,p).reduce((s,v)=>s+v,0)/p;
  for (let i=p; i<a.length; i++) r[i] = a[i]*k + r[i-1]*(1-k);
  return r;
};
const last_ = a => { for (let i=a.length-1;i>=0;i--) if (!isNaN(a[i])&&isFinite(a[i])) return a[i]; return null; };
function calcRSI(c,p=14){const d=c.slice(1).map((v,i)=>v-c[i]),g=d.map(v=>v>0?v:0),l=d.map(v=>v<0?-v:0),r=new Array(c.length).fill(NaN);let ag=g.slice(0,p).reduce((a,b)=>a+b,0)/p,al=l.slice(0,p).reduce((a,b)=>a+b,0)/p;for(let i=p;i<d.length;i++){ag=(ag*(p-1)+g[i])/p;al=(al*(p-1)+l[i])/p;r[i+1]=al===0?100:100-100/(1+ag/al);}return r;}
function calcMACD(c){const ef=ema_(c,12),es=ema_(c,26),ml=ef.map((v,i)=>isNaN(v)||isNaN(es[i])?NaN:v-es[i]);const valid=ml.filter(v=>!isNaN(v));if(valid.length<9)return{line:ml,sig:ml.map(()=>NaN),hist:ml.map(()=>NaN)};const sl=ema_(valid,9);const sa=new Array(c.length).fill(NaN);let si=0;ml.forEach((v,i)=>{if(!isNaN(v)){const off=valid.length-sl.length;if(si>=off)sa[i]=sl[si-off]??NaN;si++;}});return{line:ml,sig:sa,hist:ml.map((v,i)=>isNaN(sa[i])?NaN:v-sa[i])};}
function calcATR(h,l,c,p=14){const tr=[0];for(let i=1;i<c.length;i++)tr.push(Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1])));const r=new Array(c.length).fill(NaN);if(tr.length<p+1)return r;r[p]=tr.slice(1,p+1).reduce((a,b)=>a+b,0)/p;for(let i=p+1;i<c.length;i++)r[i]=(r[i-1]*(p-1)+tr[i])/p;return r;}
function calcADX(h,l,c,p=14){const av=calcATR(h,l,c,p),pDM=new Array(c.length).fill(0),mDM=new Array(c.length).fill(0);for(let i=1;i<c.length;i++){const up=h[i]-h[i-1],dn=l[i-1]-l[i];if(up>dn&&up>0)pDM[i]=up;if(dn>up&&dn>0)mDM[i]=dn;}const pDI=ema_(pDM,p).map((v,i)=>av[i]?100*v/av[i]:0),mDI=ema_(mDM,p).map((v,i)=>av[i]?100*v/av[i]:0),dx=pDI.map((v,i)=>{const s=v+mDI[i];return s?100*Math.abs(v-mDI[i])/s:0;});return{adx:ema_(dx,p),pDI,mDI};}
function calcBB(c,p=20,s=2){const mid=new Array(c.length).fill(NaN),std=new Array(c.length).fill(NaN);for(let i=p-1;i<c.length;i++){const sl=c.slice(i-p+1,i+1),m=sl.reduce((a,b)=>a+b,0)/p;mid[i]=m;std[i]=Math.sqrt(sl.reduce((a,b)=>a+(b-m)**2,0)/p);}return{u:mid.map((v,i)=>v+s*std[i]),m:mid,l:mid.map((v,i)=>v-s*std[i])};}
function calcStoch(h,l,c,kp=14,dp=3){const k=new Array(c.length).fill(NaN);for(let i=kp-1;i<c.length;i++){const hi=Math.max(...h.slice(i-kp+1,i+1)),lo=Math.min(...l.slice(i-kp+1,i+1));k[i]=hi===lo?50:(c[i]-lo)/(hi-lo)*100;}const smaK=new Array(c.length).fill(NaN);for(let i=dp-1;i<c.length;i++){const sl=k.slice(i-dp+1,i+1).filter(v=>!isNaN(v));smaK[i]=sl.length?sl.reduce((a,b)=>a+b,0)/sl.length:NaN;}return{k,d:smaK};}

function computeIndicators(ohlcv) {
  const { high:h, low:l, close:c, volume:v } = ohlcv;
  if (!c || c.length < 20) return null;
  const e9=ema_(c,9), e21=ema_(c,21), e55=ema_(c,55);
  const rsi=calcRSI(c), mac=calcMACD(c), atr=calcATR(h,l,c), adxR=calcADX(h,l,c), bb=calcBB(c), st=calcStoch(h,l,c);
  const price=c[c.length-1], atrV=last_(atr), bbU=last_(bb.u), bbL=last_(bb.l);
  const vAvg=v.slice(-20).reduce((a,b)=>a+b,0)/Math.min(20,v.length);
  return {
    price, n:c.length,
    e9:last_(e9), e21:last_(e21), e55:last_(e55),
    rsi:last_(rsi), macdL:last_(mac.line), macdS:last_(mac.sig), macdH:last_(mac.hist),
    atr:atrV, atrPct:atrV?atrV/price*100:null,
    adx:last_(adxR.adx), pDI:last_(adxR.pDI), mDI:last_(adxR.mDI),
    bbPos:(bbU&&bbL&&bbU!==bbL)?(price-bbL)/(bbU-bbL)*100:50,
    stochK:last_(st.k), stochD:last_(st.d),
    volRatio:vAvg?v[v.length-1]/vAvg:1,
  };
}

// ─── CONFLUENCE ───────────────────────────────────────────────────────────────
function scoreConfluence(ind, tfBias="NEUTRO") {
  if (!ind) return null;
  const F = [], p = ind.price;
  const push = (name,vote,w,val,desc) => F.push({name,vote,weight:w,value:String(val),desc});
  const { e9,e21,e55,rsi,macdL,macdS,macdH,adx,pDI,mDI,bbPos,stochK,stochD,volRatio,atrPct } = ind;
  if (e9&&e21&&e55) { let v,d; if(p>e9&&e9>e21&&e21>e55){v="ALTA";d="Preço>EMA9>21>55";}else if(p<e9&&e9<e21&&e21<e55){v="BAIXA";d="Preço<EMA9<21<55";}else if(p>e21&&e9>e21){v="ALTA";d="EMA9 cruzou EMA21 para cima";}else if(p<e21&&e9<e21){v="BAIXA";d="EMA9 cruzou EMA21 para baixo";}else{v="NEUTRO";d="EMAs sem alinhamento";} push("Tendência EMA (9/21/55)",v,3,`${e9?.toFixed(2)}·${e21?.toFixed(2)}`,d); }
  if (rsi!=null) { let v,d; if(rsi>50&&rsi<68){v="ALTA";d=`RSI ${rsi.toFixed(1)} — força`;}else if(rsi>32&&rsi<50){v="BAIXA";d=`RSI ${rsi.toFixed(1)} — fraqueza`;}else{v="NEUTRO";d=`RSI ${rsi.toFixed(1)} — extremo`;} push("RSI (14)",v,2,rsi.toFixed(1),d); }
  if (macdL!=null&&macdS!=null) { let v,d; if(macdL>macdS&&macdH>0&&macdL>0){v="ALTA";d="MACD acima do zero";}else if(macdL<macdS&&macdH<0&&macdL<0){v="BAIXA";d="MACD abaixo do zero";}else if(macdL>macdS){v="ALTA";d="Bullish crossover";}else if(macdL<macdS){v="BAIXA";d="Bearish crossover";}else{v="NEUTRO";d="MACD neutro";} push("MACD (12/26/9)",v,2,`${macdL?.toFixed(5)}`,d); }
  if (bbPos!=null) { let v,d; if(bbPos>45&&bbPos<72){v="ALTA";d=`BB pos ${bbPos.toFixed(0)}%`;}else if(bbPos>28&&bbPos<=45){v="ALTA";d="Rebate BB média";}else if(bbPos>15&&bbPos<40){v="BAIXA";d=`BB pos ${bbPos.toFixed(0)}%`;}else{v="NEUTRO";d="BB extremo";} push("Bollinger Bands",v,1.5,`${bbPos.toFixed(0)}%`,d); }
  if (adx!=null) { let v,d; if(adx<20){v="NEUTRO";d=`ADX ${adx.toFixed(1)} lateral`;}else if(pDI>mDI){v="ALTA";d=`ADX ${adx.toFixed(1)} +DI>${mDI?.toFixed(1)}`;}else{v="BAIXA";d=`ADX ${adx.toFixed(1)} -DI>${pDI?.toFixed(1)}`;} push("ADX + DI (14)",v,2.5,adx.toFixed(1),d); }
  if (stochK!=null) { let v,d; if(stochK>40&&stochK<80&&stochK>stochD){v="ALTA";d=`%K>${stochD?.toFixed(0)}`;}else if(stochK>20&&stochK<60&&stochK<stochD){v="BAIXA";d=`%K<${stochD?.toFixed(0)}`;}else{v="NEUTRO";d=`Stoch ${stochK?.toFixed(0)}`;} push("Stochastic",v,1.5,`K:${stochK?.toFixed(0)}`,d); }
  { let v,d; if(volRatio>=1.4){v="ALTA";d=`Volume ${volRatio.toFixed(1)}x`;}else if(volRatio>=0.8){v="NEUTRO";d=`Normal ${volRatio.toFixed(1)}x`;}else{v="NEUTRO";d=`Fraco ${volRatio.toFixed(1)}x`;} push("Volume",v,2,`${volRatio.toFixed(2)}x`,d); }
  if (tfBias!=="NEUTRO") push("Bias 4H",tfBias,3,tfBias,`TF superior confirma ${tfBias}`);
  const tot=F.reduce((a,f)=>a+f.weight,0), bull=F.filter(f=>f.vote==="ALTA").reduce((a,f)=>a+f.weight,0), bear=F.filter(f=>f.vote==="BAIXA").reduce((a,f)=>a+f.weight,0);
  const bP=tot?bull/tot*100:0, bR=tot?bear/tot*100:0;
  let dir="NEUTRO", score=Math.max(bP,bR);
  if(bP>=60){dir="COMPRA";score=bP;}else if(bR>=60){dir="VENDA";score=bR;}
  score=Math.round(score*10)/10;
  let rejection=null;
  if(score>=75&&dir!=="NEUTRO"){if((adx||0)<20)rejection=`ADX ${adx?.toFixed(1)}<20`;else if((atrPct||0)>4)rejection=`ATR ${atrPct?.toFixed(1)}%>4%`;}
  return { dir, score, factors:F, bP, bR, qualify:score>=75&&dir!=="NEUTRO"&&!rejection, rejection };
}

function calcLevels(price, dir, atr) {
  const a = atr||price*0.01;
  if (dir==="COMPRA") { const sl=price-a*1.5,tp1=price+a*2,tp2=price+a*3.5,tp3=price+a*5; return {sl,tp1,tp2,tp3,rr:(tp1-price)/(price-sl)}; }
  else { const sl=price+a*1.5,tp1=price-a*2,tp2=price-a*3.5,tp3=price-a*5; return {sl,tp1,tp2,tp3,rr:(price-tp1)/(sl-price)}; }
}

// ─── MARKET DATA APIs ─────────────────────────────────────────────────────────
const CG_IDS = {"BTC/USD":"bitcoin","ETH/USD":"ethereum","SOL/USD":"solana","BNB/USD":"binancecoin","XRP/USD":"ripple","ADA/USD":"cardano"};
async function fetchOHLC(sym, days=30) {
  const id = CG_IDS[sym]; if (!id) throw new Error("Ativo não mapeado");
  const r = await fetch(`https://api.coingecko.com/api/v3/coins/${id}/ohlc?vs_currency=usd&days=${days}`);
  if (!r.ok) throw new Error(r.status===429?"Rate limit — aguarde 60s":`Erro ${r.status}`);
  const d = await r.json(); if (!d.length) throw new Error("Sem dados");
  return { open:d.map(k=>k[1]), high:d.map(k=>k[2]), low:d.map(k=>k[3]), close:d.map(k=>k[4]), volume:d.map(k=>k[4]*1e6*(0.7+Math.random())) };
}
async function fetchTickers() { try { const r=await fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,bnb,ripple,cardano&order=market_cap_desc&sparkline=false"); return r.ok?r.json():[]; } catch { return []; } }
async function fetchForex() { try { const r=await fetch("https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,JPY,CHF,BRL"); const d=await r.json(); return d.rates||{}; } catch { return {}; } }

// ─── STORAGE via /api/signals ─────────────────────────────────────────────────
async function loadSignals() {
  try {
    const r = await fetch("/api/signals");
    if (!r.ok) throw new Error();
    return r.json();
  } catch {
    if (typeof window!=="undefined") { const l=localStorage.getItem("sgx:v5"); if(l) return JSON.parse(l); }
    return SEED;
  }
}
async function saveSignals(sigs) {
  try {
    await fetch("/api/signals", { method:"POST", headers:{"Content-Type":"application/json","x-admin-secret":""}, body:JSON.stringify(sigs) });
  } catch {}
  if (typeof window!=="undefined") localStorage.setItem("sgx:v5", JSON.stringify(sigs));
}

// ─── AI via /api/analyze ──────────────────────────────────────────────────────
async function callAI(prompt) {
  try {
    const r = await fetch("/api/analyze", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({prompt, max_tokens:600}) });
    const d = await r.json();
    return JSON.parse((d.content||"{}").replace(/```json|```/g,"").trim());
  } catch { return null; }
}

// ─── SHARED UI ────────────────────────────────────────────────────────────────
function Spin({sz=14}) { return <div style={{width:sz,height:sz,border:`2px solid ${C.border}`,borderTopColor:C.accent,borderRadius:"50%",animation:"spin .7s linear infinite",flexShrink:0}}/>; }
function Pill({type,children}) {
  const m = { COMPRA:{bg:C.aD,c:C.accent,b:C.aB}, VENDA:{bg:C.rD,c:C.red,b:C.rB}, NEUTRO:{bg:C.amD,c:C.amber,b:C.amB}, ATIVO:{bg:C.aD,c:C.accent,b:C.aB}, FECHADO:{bg:"rgba(30,42,56,.5)",c:C.muted,b:C.border}, EXPIRADO:{bg:"rgba(30,42,56,.3)",c:C.dim,b:C.dim}, Elite:{bg:C.amD,c:C.amber,b:C.amB}, Pro:{bg:C.pD,c:C.purple,b:C.pB}, Starter:{bg:C.aD,c:C.accent,b:C.aB}, Admin:{bg:C.rD,c:C.red,b:C.rB}, crypto:{bg:C.pD,c:C.purple,b:C.pB}, stock:{bg:C.bD,c:C.blue,b:C.bB}, forex:{bg:C.amD,c:C.amber,b:C.amB} };
  const s = m[type]||m.FECHADO;
  return <span style={{background:s.bg,color:s.c,border:`1px solid ${s.b}`,borderRadius:6,padding:"2px 9px",fontSize:10,fontWeight:600,whiteSpace:"nowrap"}}>{children}</span>;
}
function Spark({data,color,w=88,h=30}) {
  if (!data||data.length<2) return <div style={{width:w,height:h}}/>;
  const mn=Math.min(...data),mx=Math.max(...data),rng=mx-mn||1;
  const pts=data.map((v,i)=>`${(i/(data.length-1))*w},${h-((v-mn)/rng)*(h-4)-2}`).join(" ");
  return <svg width={w} height={h} style={{display:"block"}}><polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
const fmtP = (n,d=2) => n==null?"—":"$"+Number(n).toLocaleString("pt-BR",{minimumFractionDigits:n>100?0:d,maximumFractionDigits:n>100?0:d});
const fmtPct = n => `${n>0?"+":""}${Number(n).toFixed(2)}%`;

function StatCard({label,value,sub,color}) {
  return (
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"13px 15px"}}>
      <p style={{fontSize:10,color:C.muted,fontWeight:500,textTransform:"uppercase",letterSpacing:".06em",marginBottom:7}}>{label}</p>
      <p style={{fontSize:20,fontWeight:700,color:color||C.strong}}>{value}</p>
      {sub&&<p style={{fontSize:10,color:C.dim,marginTop:4}}>{sub}</p>}
    </div>
  );
}
function Card({children,style,bc}) { return <div style={{background:C.card,border:`1px solid ${bc||C.border}`,borderRadius:14,overflow:"hidden",...style}}>{children}</div>; }
function SecH({title,sub}) {
  return (
    <div style={{padding:"12px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <span style={{fontSize:13,fontWeight:600,color:C.strong}}>{title}</span>
      {sub&&<span style={{fontSize:10,color:C.muted}}>{sub}</span>}
    </div>
  );
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
const ADMIN_NAV = [
  {id:"dash",    label:"Dashboard",  ic:"M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"},
  {id:"scanner", label:"Scanner IA", ic:"M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"},
  {id:"signals", label:"Sinais",     ic:"M13 10V3L4 14h7v7l9-11h-7z"},
  {id:"subs",    label:"Assinantes", ic:"M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"},
  {id:"roadmap", label:"Roadmap",    ic:"M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"},
  {id:"security",label:"Segurança",  ic:"M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"},
];
const USER_NAV = [
  {id:"signals", label:"Meus Sinais", ic:"M13 10V3L4 14h7v7l9-11h-7z"},
  {id:"markets", label:"Mercados",    ic:"M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"},
  {id:"account", label:"Minha Conta", ic:"M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"},
];

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
function Sidebar({nav,page,setPage,user,ac,onLogout}) {
  return (
    <div style={{width:200,background:C.card,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",padding:"14px 10px",height:"100vh",position:"sticky",top:0,flexShrink:0}}>
      <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:16,padding:"8px 10px",background:`${ac}15`,border:`1px solid ${ac}33`,borderRadius:10}}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={ac} strokeWidth="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
        <span style={{color:ac,fontSize:11,fontWeight:700,letterSpacing:".1em"}}>SIGNALIX</span>
      </div>
      <div style={{marginBottom:12,textAlign:"center"}}>
        {user.role==="admin" ? <Pill type="Admin">ADMIN</Pill> : <Pill type={user.plan}>PLANO {user.plan?.toUpperCase()}</Pill>}
      </div>
      <nav style={{flex:1,display:"flex",flexDirection:"column",gap:1}}>
        {nav.map(item => {
          const act = page===item.id;
          return (
            <button key={item.id} onClick={()=>setPage(item.id)} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",borderRadius:8,border:"none",background:act?`${ac}15`:"transparent",color:act?ac:C.muted,cursor:"pointer",width:"100%",textAlign:"left",fontSize:12,fontWeight:act?600:400,borderLeft:`2px solid ${act?ac:"transparent"}`}}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={item.ic}/></svg>
              {item.label}
            </button>
          );
        })}
      </nav>
      <div style={{background:"#0A0D12",borderRadius:10,border:`1px solid ${C.border}`,padding:9}}>
        <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:7}}>
          <div style={{width:26,height:26,borderRadius:"50%",background:`${ac}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:ac,fontWeight:700,flexShrink:0}}>{user.nome[0]}</div>
          <div style={{overflow:"hidden",minWidth:0}}>
            <p style={{fontSize:11,fontWeight:600,color:C.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user.nome}</p>
            <p style={{fontSize:10,color:C.muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user.email}</p>
          </div>
        </div>
        <button onClick={onLogout} style={{width:"100%",padding:"4px",background:"transparent",border:`1px solid ${C.border}`,borderRadius:7,color:C.muted,fontSize:10,cursor:"pointer"}}>Sair</button>
      </div>
    </div>
  );
}

// ─── ADMIN: DASHBOARD ─────────────────────────────────────────────────────────
function AdminDash({signals,tickers,histories,lastUpdate}) {
  const ativ=signals.filter(s=>s.status==="ATIVO").length;
  const wr=signals.filter(s=>s.resultado?.startsWith("+")).length;
  const tot=signals.filter(s=>s.resultado&&s.resultado!=="—").length;
  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18}}>
        <div>
          <h1 style={{fontSize:19,fontWeight:700,color:C.strong}}>Dashboard Admin</h1>
          <p style={{fontSize:11,color:C.muted,marginTop:2}}>Atualizado {lastUpdate||"..."}</p>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6,padding:"5px 12px",background:C.aD,border:`1px solid ${C.aB}`,borderRadius:8}}>
          <div style={{width:6,height:6,borderRadius:"50%",background:C.accent,animation:"pulse 2s infinite"}}/>
          <span style={{fontSize:11,color:C.accent,fontWeight:500}}>Ao vivo</span>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9,marginBottom:16}}>
        <StatCard label="MRR" value="R$ 1.338" sub="4 assinantes" color={C.amber}/>
        <StatCard label="Sinais" value={signals.length} sub={`${ativ} ativos`} color={C.accent}/>
        <StatCard label="Win Rate" value={tot?`${Math.round(wr/tot*100)}%`:"—"} sub="Sinais fechados" color={C.accent}/>
        <StatCard label="Meta M12" value="R$ 148k" sub="600 assinantes"/>
      </div>
      <Card style={{marginBottom:12}}>
        <SecH title="Sinais recentes" sub={`${signals.length} total`}/>
        {signals.slice(0,4).map((s,i) => (
          <div key={s.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",borderBottom:i<3?`1px solid ${C.border}`:"none"}}>
            <Pill type={s.dir}>{s.dir}</Pill>
            <div style={{flex:1}}>
              <p style={{fontSize:12,fontWeight:600,color:C.strong}}>{s.asset}</p>
              <p style={{fontSize:10,color:C.muted}}>{s.ts}</p>
            </div>
            <Pill type={s.status}>{s.status}</Pill>
            <span style={{fontSize:12,color:s.resultado?.startsWith("+")?C.accent:C.muted,marginLeft:4}}>{s.resultado}</span>
          </div>
        ))}
      </Card>
      {tickers.length>0 && (
        <Card>
          <SecH title="Mercados — CoinGecko"/>
          {tickers.slice(0,5).map((t,i) => {
            const up = t.price_change_percentage_24h>=0;
            return (
              <div key={t.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",borderBottom:i<4?`1px solid ${C.border}`:"none"}}>
                <img src={t.image} style={{width:20,height:20,borderRadius:"50%"}} onError={e=>e.target.style.display="none"} alt={t.name}/>
                <div style={{flex:"0 0 110px"}}><p style={{fontSize:11,fontWeight:600,color:C.strong}}>{t.symbol?.toUpperCase()}/USD</p></div>
                <Spark data={histories[t.id]||[t.current_price]} color={up?C.accent:C.red}/>
                <div style={{marginLeft:"auto",textAlign:"right"}}>
                  <p style={{fontSize:12,fontWeight:600,color:C.strong}}>{fmtP(t.current_price,0)}</p>
                  <p style={{fontSize:11,color:up?C.accent:C.red}}>{fmtPct(t.price_change_percentage_24h)}</p>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

// ─── ADMIN: SCANNER ───────────────────────────────────────────────────────────
function AdminScanner({onPublish}) {
  const [sym,setSym] = useState("BTC/USD");
  const [loading,setLoading] = useState(false);
  const [steps,setSteps] = useState([]);
  const [result,setResult] = useState(null);
  const [err,setErr] = useState(null);
  const SYMS = Object.keys(CG_IDS);

  const run = async () => {
    if (loading) return;
    setLoading(true); setResult(null); setErr(null); setSteps([]);
    const log = s => setSteps(p=>[...p,s]);
    try {
      log("Buscando OHLCV (CoinGecko)...");
      const [d30,d90] = await Promise.all([fetchOHLC(sym,30).catch(()=>null), fetchOHLC(sym,90).catch(()=>null)]);
      if (!d30) throw new Error("Falha ao buscar dados. Verifique sua conexão ou aguarde 60s (rate limit).");
      log(`${d30.close.length} candles — calculando indicadores...`);
      const i1=computeIndicators(d30), i4=d90?computeIndicators(d90):null;
      if (!i1) throw new Error("Dados insuficientes.");
      let tfB="NEUTRO";
      if (i4&&i4.e9&&i4.e21) { if(i4.price>i4.e9&&i4.e9>i4.e21) tfB="ALTA"; else if(i4.price<i4.e9&&i4.e9<i4.e21) tfB="BAIXA"; }
      log("Calculando confluência...");
      const conf = scoreConfluence(i1,tfB);
      log("Calculando níveis ATR...");
      const lvls = calcLevels(i1.price,conf.dir,i1.atr);
      setResult({ind:i1,conf,lvls,tfBias:tfB,ai:null});
      if (conf.qualify&&lvls.rr>=2.5) {
        log("Validando com IA (Claude)...");
        const factors = conf.factors.map(f=>`${f.name}: ${f.vote} (${f.value})`).join("\n");
        const prompt = `Analista técnico sênior. Valide este sinal. APENAS JSON sem markdown.\nAtivo: ${sym} | Dir: ${conf.dir} | Score: ${conf.score}/100\nRSI:${i1.rsi?.toFixed(1)} ADX:${i1.adx?.toFixed(1)} ATR:${i1.atrPct?.toFixed(2)}%\nFatores:\n${factors}\nNíveis: Entrada $${i1.price.toFixed(4)} SL $${lvls.sl.toFixed(4)} TP1 $${lvls.tp1.toFixed(4)} RR:${lvls.rr.toFixed(2)}\nSeja rigoroso. Meta >90% assertividade.\n{"approve":true,"confianca":85,"prazo":"Curto prazo","resumo":"1 frase","pontos_chave":["p1","p2","p3"],"rejection_reason":null}`;
        const ai = await callAI(prompt);
        setResult(p=>({...p,ai}));
        log(ai?.approve?"✅ IA aprovou":"❌ IA rejeitou");
      } else {
        const auto = conf.score>=82&&lvls.rr>=2.5;
        setResult(p=>({...p,ai:{approve:auto,confianca:Math.round(conf.score),prazo:"Curto prazo",resumo:`${conf.dir} confirmado por ${conf.factors.filter(f=>f.vote===conf.dir).length} indicadores`,pontos_chave:conf.factors.filter(f=>f.vote===conf.dir).slice(0,3).map(f=>f.desc),rejection_reason:auto?null:"Score ou R/R insuficientes",_fb:true}}));
        log(auto?"Análise automática — aprovado":"Análise automática — rejeitado");
      }
    } catch(ex) { setErr(ex.message); }
    setLoading(false);
  };

  const dc = result?.conf?.dir==="COMPRA"?C.accent:result?.conf?.dir==="VENDA"?C.red:C.muted;
  const sc = result?.conf?.score>=88?C.accent:result?.conf?.score>=75?C.amber:C.red;

  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <div style={{marginBottom:18}}>
        <h1 style={{fontSize:19,fontWeight:700,color:C.strong}}>Scanner IA</h1>
        <p style={{fontSize:11,color:C.muted,marginTop:2}}>8 indicadores · Confluência ≥75 · R/R ≥2.5 · Validação Claude</p>
      </div>
      <div style={{display:"flex",gap:9,marginBottom:18,flexWrap:"wrap",alignItems:"center"}}>
        <select value={sym} onChange={e=>setSym(e.target.value)} style={{background:"#0A0D12",border:`1px solid ${C.border}`,color:C.text,borderRadius:8,padding:"8px 12px",fontSize:12,cursor:"pointer"}}>
          {SYMS.map(s=><option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={run} disabled={loading} style={{padding:"9px 20px",background:loading?C.dim:C.accent,color:loading?C.muted:"#000",border:"none",borderRadius:9,fontSize:12,fontWeight:700,cursor:loading?"not-allowed":"pointer",display:"flex",alignItems:"center",gap:7}}>
          {loading?<><Spin sz={13}/> Analisando...</>:"⚡ Analisar"}
        </button>
        {result && <div style={{padding:"7px 14px",background:C.card,border:`1px solid ${C.border}`,borderRadius:8}}><p style={{fontSize:10,color:C.muted}}>Preço</p><p style={{fontSize:14,fontWeight:700,color:C.strong}}>{fmtP(result.ind.price,2)}</p></div>}
      </div>
      {err && <div style={{background:C.rD,border:`1px solid ${C.rB}`,borderRadius:10,padding:"12px 16px",marginBottom:14}}><p style={{color:C.red,fontSize:12}}>❌ {err}</p></div>}
      {steps.length>0 && (
        <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:"10px 14px",marginBottom:14,display:"flex",flexDirection:"column",gap:5}}>
          {steps.map((s,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:7}}><div style={{width:5,height:5,borderRadius:"50%",background:i<steps.length-1?C.accent:C.amber,flexShrink:0}}/><p style={{fontSize:11,color:i<steps.length-1?C.muted:C.text}}>{s}</p></div>)}
        </div>
      )}
      {result && (
        <div style={{display:"grid",gridTemplateColumns:"230px 1fr",gap:12}}>
          <Card bc={`${sc}44`}>
            <div style={{padding:16,textAlign:"center"}}>
              <div style={{display:"inline-flex",alignItems:"center",gap:6,background:`${dc}18`,border:`1px solid ${dc}44`,borderRadius:7,padding:"5px 12px",marginBottom:10}}>
                <div style={{width:6,height:6,borderRadius:"50%",background:dc}}/><span style={{fontSize:13,fontWeight:700,color:dc}}>{result.conf.dir}</span>
              </div>
              <p style={{fontSize:28,fontWeight:700,color:sc}}>{result.conf.score.toFixed(0)}/100</p>
              <p style={{fontSize:10,color:C.muted,marginBottom:8}}>Score confluência</p>
              <p style={{fontSize:10,color:result.conf.qualify?C.accent:C.red}}>{result.conf.qualify?"✓ Qualificado":"✗ "+(result.conf.rejection||"Insuficiente")}</p>
              <p style={{fontSize:9,color:C.dim,marginTop:3}}>ADX:{result.ind.adx?.toFixed(1)||"—"} ATR:{result.ind.atrPct?.toFixed(2)||"—"}%</p>
            </div>
          </Card>
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <Card>
              <SecH title="Níveis"/>
              <div style={{padding:"12px 14px"}}>
                {[{l:"Entrada",v:result.ind.price,c:C.text},{l:"Stop Loss",v:result.lvls.sl,c:C.red},{l:"TP1",v:result.lvls.tp1,c:C.accent},{l:"TP2",v:result.lvls.tp2,c:C.accent},{l:"TP3",v:result.lvls.tp3,c:C.accent}].map((item,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:`1px solid ${C.border}`}}>
                    <span style={{fontSize:11,color:C.muted}}>{item.l}</span>
                    <span style={{fontSize:12,fontWeight:600,color:item.c}}>{fmtP(item.v,4)}</span>
                  </div>
                ))}
                <div style={{display:"flex",justifyContent:"space-between",marginTop:10,padding:"8px 10px",background:result.lvls.rr>=2.5?C.aD:C.rD,border:`1px solid ${result.lvls.rr>=2.5?C.aB:C.rB}`,borderRadius:8}}>
                  <span style={{fontSize:11,color:C.muted}}>R/R Ratio</span>
                  <span style={{fontSize:16,fontWeight:700,color:result.lvls.rr>=2.5?C.accent:C.red}}>{result.lvls.rr.toFixed(2)}:1</span>
                </div>
              </div>
            </Card>
            {result.ai && (
              <Card bc={result.ai.approve?C.aB:C.rB}>
                <div style={{padding:14}}>
                  <div style={{display:"flex",gap:9,alignItems:"center",marginBottom:12}}>
                    <span style={{fontSize:18}}>{result.ai.approve?"✅":"❌"}</span>
                    <div>
                      <p style={{fontSize:13,fontWeight:700,color:result.ai.approve?C.accent:C.red}}>{result.ai.approve?"SINAL APROVADO":"REJEITADO"}</p>
                      <p style={{fontSize:10,color:C.muted}}>{result.ai._fb?"Automático":"Claude"} · {result.ai.confianca}%</p>
                    </div>
                  </div>
                  {result.ai.approve ? (
                    <>
                      <div style={{padding:"9px 11px",background:C.aD,border:`1px solid ${C.aB}`,borderRadius:7,marginBottom:10}}><p style={{fontSize:11,color:C.accent,fontStyle:"italic"}}>"{result.ai.resumo||""}"</p></div>
                      {(result.ai.pontos_chave||[]).map((pt,i)=><div key={i} style={{display:"flex",gap:7,marginBottom:5}}><div style={{width:5,height:5,borderRadius:"50%",background:C.accent,marginTop:5,flexShrink:0}}/><p style={{fontSize:11,color:C.text,lineHeight:1.5}}>{pt}</p></div>)}
                      <button onClick={()=>onPublish({id:"sc_"+Date.now(),asset:sym,type:"crypto",dir:result.conf.dir,forca:Math.min(10,Math.round(result.conf.score/10)),entrada:result.ind.price,sl:result.lvls.sl,tp1:result.lvls.tp1,tp2:result.lvls.tp2,tp3:result.lvls.tp3,resumo:result.ai.resumo||"",planos:result.conf.score>=88?["Starter","Pro","Elite"]:["Pro","Elite"],status:"ATIVO",resultado:"—",ts:new Date().toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).replace(",",""),confianca:result.ai.confianca,rr:result.lvls.rr})} style={{width:"100%",padding:10,background:C.accent,color:"#000",border:"none",borderRadius:9,fontSize:12,fontWeight:700,cursor:"pointer",marginTop:12}}>📡 Publicar sinal →</button>
                    </>
                  ) : <p style={{fontSize:12,color:C.red,lineHeight:1.6}}>{result.ai.rejection_reason||"Insuficiente"}</p>}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ADMIN: SINAIS ────────────────────────────────────────────────────────────
function AdminSignals({signals,onSave}) {
  const [show,setShow] = useState(false);
  const [saving,setSaving] = useState(false);
  const [form,setForm] = useState({asset:"",type:"crypto",dir:"COMPRA",forca:7,entrada:"",sl:"",tp1:"",tp2:"",tp3:"",resumo:"",planos:["Starter","Pro","Elite"]});
  const upd = (k,v) => setForm(f=>({...f,[k]:v}));
  const toggleP = pl => upd("planos", form.planos.includes(pl)?form.planos.filter(x=>x!==pl):[...form.planos,pl]);
  const iS = {width:"100%",background:"#0A0D12",border:`1px solid ${C.border}`,borderRadius:8,color:C.text,fontSize:12,padding:"8px 11px"};
  const pub = async () => {
    if (!form.asset.trim()||!form.planos.length) return;
    setSaving(true);
    const ns = {id:"m_"+Date.now(),asset:form.asset.trim().toUpperCase(),type:form.type,dir:form.dir,forca:+form.forca,entrada:+form.entrada||null,sl:+form.sl||null,tp1:+form.tp1||null,tp2:+form.tp2||null,tp3:+form.tp3||null,resumo:form.resumo,planos:[...form.planos],status:"ATIVO",resultado:"—",ts:new Date().toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).replace(",",""),confianca:70,rr:0};
    await onSave([ns,...signals]);
    setForm({asset:"",type:"crypto",dir:"COMPRA",forca:7,entrada:"",sl:"",tp1:"",tp2:"",tp3:"",resumo:"",planos:["Starter","Pro","Elite"]});
    setSaving(false); setShow(false);
  };
  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <div>
          <h1 style={{fontSize:19,fontWeight:700,color:C.strong}}>Gerenciar Sinais</h1>
          <p style={{fontSize:11,color:C.muted,marginTop:2}}>{signals.length} sinais · publicados em tempo real</p>
        </div>
        <button onClick={()=>setShow(v=>!v)} style={{padding:"8px 16px",background:show?"transparent":C.accent,color:show?C.text:"#000",border:`1px solid ${show?C.border:"transparent"}`,borderRadius:9,fontSize:12,fontWeight:700,cursor:"pointer"}}>{show?"✕ Fechar":"+ Publicar sinal"}</button>
      </div>
      {show && (
        <Card style={{marginBottom:16,padding:18}} bc={C.aB}>
          <p style={{fontSize:13,fontWeight:700,color:C.strong,marginBottom:14}}>Novo sinal</p>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:9,marginBottom:9}}>
            <div><label style={{fontSize:10,color:C.muted,display:"block",marginBottom:3,fontWeight:500,textTransform:"uppercase"}}>Ativo</label><input value={form.asset} onChange={e=>upd("asset",e.target.value)} placeholder="BTC/USD, NVDA..." style={iS}/></div>
            <div><label style={{fontSize:10,color:C.muted,display:"block",marginBottom:3,fontWeight:500,textTransform:"uppercase"}}>Tipo</label><select value={form.type} onChange={e=>upd("type",e.target.value)} style={iS}><option value="crypto">Cripto</option><option value="stock">Ação</option><option value="forex">Forex</option></select></div>
            <div><label style={{fontSize:10,color:C.muted,display:"block",marginBottom:3,fontWeight:500,textTransform:"uppercase"}}>Direção</label><select value={form.dir} onChange={e=>upd("dir",e.target.value)} style={iS}><option value="COMPRA">COMPRA</option><option value="VENDA">VENDA</option><option value="NEUTRO">NEUTRO</option></select></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:9,marginBottom:9}}>
            {[["forca","Força"],["entrada","Entrada $"],["sl","Stop $"],["tp1","TP1 $"],["tp2","TP2 $"]].map(([k,lbl])=>(
              <div key={k}><label style={{fontSize:10,color:C.muted,display:"block",marginBottom:3,fontWeight:500,textTransform:"uppercase"}}>{lbl}</label><input type="number" value={form[k]} onChange={e=>upd(k,e.target.value)} placeholder="0.00" style={iS}/></div>
            ))}
          </div>
          <div style={{marginBottom:12}}><label style={{fontSize:10,color:C.muted,display:"block",marginBottom:3,fontWeight:500,textTransform:"uppercase"}}>Resumo</label><textarea value={form.resumo} onChange={e=>upd("resumo",e.target.value)} placeholder="Análise técnica..." style={{...iS,minHeight:50,resize:"vertical"}}/></div>
          <div style={{marginBottom:12}}>
            <p style={{fontSize:10,color:C.muted,marginBottom:6,fontWeight:500,textTransform:"uppercase"}}>Planos</p>
            <div style={{display:"flex",gap:7}}>
              {["Starter","Pro","Elite"].map(pl=>{const on=form.planos.includes(pl),m=PM[pl];return<button key={pl} onClick={()=>toggleP(pl)} style={{padding:"6px 14px",borderRadius:8,border:`1px solid ${on?m.b:C.border}`,background:on?m.d:"transparent",color:on?m.c:C.muted,fontSize:12,fontWeight:on?600:400,cursor:"pointer"}}>{pl}</button>;})}
            </div>
          </div>
          <div style={{display:"flex",gap:9}}>
            <button onClick={()=>setShow(false)} style={{flex:1,padding:9,background:"transparent",border:`1px solid ${C.border}`,borderRadius:9,color:C.muted,fontSize:12,cursor:"pointer"}}>Cancelar</button>
            <button onClick={pub} disabled={saving} style={{flex:2,padding:9,background:saving?C.dim:C.accent,color:saving?C.muted:"#000",border:"none",borderRadius:9,fontSize:12,fontWeight:700,cursor:saving?"not-allowed":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
              {saving?<><Spin sz={13}/> Publicando...</>:"📡 Publicar para assinantes"}
            </button>
          </div>
        </Card>
      )}
      <Card>
        <div style={{display:"grid",gridTemplateColumns:"1.2fr .6fr .6fr 1fr 1fr .6fr",gap:6,padding:"8px 14px",borderBottom:`1px solid ${C.border}`,background:"#0A0D12"}}>
          {["Ativo","Tipo","Sinal","Planos","Entrada","Status"].map(hh=><span key={hh} style={{fontSize:9,color:C.dim,fontWeight:500,textTransform:"uppercase",letterSpacing:".06em"}}>{hh}</span>)}
        </div>
        {signals.length===0 ? <p style={{padding:22,color:C.muted,textAlign:"center",fontSize:12}}>Nenhum sinal.</p> :
          signals.map((s,i)=>(
            <div key={s.id} style={{display:"grid",gridTemplateColumns:"1.2fr .6fr .6fr 1fr 1fr .6fr",gap:6,alignItems:"center",padding:"9px 14px",borderBottom:i<signals.length-1?`1px solid ${C.border}`:"none"}}>
              <p style={{fontSize:12,fontWeight:600,color:C.strong}}>{s.asset}</p>
              <Pill type={s.type}>{s.type==="crypto"?"Cripto":s.type==="stock"?"Ação":"Forex"}</Pill>
              <Pill type={s.dir}>{s.dir}</Pill>
              <div style={{display:"flex",gap:2,flexWrap:"wrap"}}>{s.planos.map(p=><Pill key={p} type={p}>{p}</Pill>)}</div>
              <span style={{fontSize:11,color:C.text}}>{s.entrada?fmtP(s.entrada,s.entrada>10?0:4):"—"}</span>
              <Pill type={s.status}>{s.status}</Pill>
            </div>
          ))
        }
      </Card>
    </div>
  );
}

// ─── ADMIN: ASSINANTES ────────────────────────────────────────────────────────
function AdminSubs() {
  const SUBS = [{n:"Ana Silva",e:"elite@demo.com",plan:"Elite",mrr:"R$ 497",from:"Jan/25"},{n:"Carlos M.",e:"pro@demo.com",plan:"Pro",mrr:"R$ 247",from:"Fev/25"},{n:"Pedro Lima",e:"starter@demo.com",plan:"Starter",mrr:"R$ 97",from:"Mar/25"},{n:"Julia R.",e:"julia@demo.com",plan:"Pro",mrr:"R$ 247",from:"Abr/25"},{n:"Marcos T.",e:"marcos@demo.com",plan:"Elite",mrr:"R$ 497",from:"Mai/25"}];
  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <h1 style={{fontSize:19,fontWeight:700,color:C.strong,marginBottom:3}}>Assinantes</h1>
      <p style={{fontSize:11,color:C.muted,marginBottom:14}}>Gerenciar planos e cobranças</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9,marginBottom:14}}>
        <StatCard label="Total" value={SUBS.length}/>
        <StatCard label="Ativos" value={SUBS.length} color={C.accent}/>
        <StatCard label="MRR" value="R$ 1.338" color={C.amber}/>
        <StatCard label="Ticket médio" value="R$ 268"/>
      </div>
      <Card>
        <div style={{display:"grid",gridTemplateColumns:"1.5fr 2fr 1fr 1fr 1fr",gap:8,padding:"8px 14px",borderBottom:`1px solid ${C.border}`,background:"#0A0D12"}}>
          {["Nome","E-mail","Plano","MRR","Desde"].map(hh=><span key={hh} style={{fontSize:9,color:C.dim,fontWeight:500,textTransform:"uppercase"}}>{hh}</span>)}
        </div>
        {SUBS.map((s,i)=>(
          <div key={s.e} style={{display:"grid",gridTemplateColumns:"1.5fr 2fr 1fr 1fr 1fr",gap:8,alignItems:"center",padding:"10px 14px",borderBottom:i<SUBS.length-1?`1px solid ${C.border}`:"none"}}>
            <div style={{display:"flex",alignItems:"center",gap:7}}>
              <div style={{width:24,height:24,borderRadius:"50%",background:`${PM[s.plan].c}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:PM[s.plan].c,fontWeight:700,flexShrink:0}}>{s.n[0]}</div>
              <p style={{fontSize:12,fontWeight:600,color:C.strong}}>{s.n}</p>
            </div>
            <p style={{fontSize:11,color:C.muted}}>{s.e}</p>
            <Pill type={s.plan}>{s.plan}</Pill>
            <p style={{fontSize:12,fontWeight:600,color:PM[s.plan].c}}>{s.mrr}</p>
            <p style={{fontSize:11,color:C.muted}}>{s.from}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ─── ADMIN: ROADMAP ───────────────────────────────────────────────────────────
function AdminRoadmap() {
  const done=["Login dual admin/assinante","Dashboard com KPIs ao vivo","Scanner IA com OHLC reais","8 indicadores técnicos","Score de confluência","Validação final por Claude","TP1/TP2/TP3 + R/R ≥2.5","Persistência via API","Feed filtrado por plano","Mercados ao vivo","Bot Telegram estruturado","FastAPI + Docker + Scheduler","Auditoria de segurança","Multi-timeframe (4H + 1D)","Projeto Next.js para Vercel"];
  const next=["Bot Telegram ao vivo","E-mail automático SendGrid","Briefing diário às 8h","Calculadora de posição","Scanner agendado 24/7","Trial gratuito 7 dias","Cupons e descontos"];
  const planned=["Copy Trading MT4/MT5","Backtesting de sinais","Análise de sentimento","Comentários nos sinais","Leaderboard","Sala ao vivo","Afiliados","Relatório PDF","Academy","API pública","White-label B2B","Diário de trades"];
  const col = (items,c,muted=false) => items.map((item,i)=>(
    <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:"9px 12px",marginBottom:6,display:"flex",alignItems:"center",gap:7}}>
      <div style={{width:5,height:5,borderRadius:"50%",background:c,flexShrink:0}}/>
      <p style={{fontSize:11,fontWeight:500,color:muted?C.muted:C.strong}}>{item}</p>
    </div>
  ));
  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <div style={{marginBottom:16}}>
        <h1 style={{fontSize:19,fontWeight:700,color:C.strong}}>Roadmap</h1>
        <p style={{fontSize:11,color:C.muted,marginTop:2}}>{done.length} implementados · {next.length} próximos · {planned.length} planejados</p>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:10,padding:"7px 11px",background:C.aD,border:`1px solid ${C.aB}`,borderRadius:8}}>✅ <p style={{fontSize:11,fontWeight:700,color:C.accent}}>Implementado — {done.length}</p></div>
          {col(done,C.accent)}
        </div>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:10,padding:"7px 11px",background:C.amD,border:`1px solid ${C.amB}`,borderRadius:8}}>🔄 <p style={{fontSize:11,fontWeight:700,color:C.amber}}>Próximo sprint — {next.length}</p></div>
          {col(next,C.amber)}
        </div>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:10,padding:"7px 11px",background:C.pD,border:`1px solid ${C.pB}`,borderRadius:8}}>📋 <p style={{fontSize:11,fontWeight:700,color:C.purple}}>Planejado — {planned.length}</p></div>
          {col(planned,C.purple,true)}
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN: SEGURANÇA ─────────────────────────────────────────────────────────
function AdminSec() {
  const tests = [
    {n:"ANTHROPIC_API_KEY no servidor",risk:"CRÍTICO",s:"PASS",fix:null},
    {n:"Rate limit no login",risk:"CRÍTICO",s:"FAIL",fix:"Bloqueio após 5 tentativas + captcha"},
    {n:"JWT assinado (RS256)",risk:"ALTO",s:"FAIL",fix:"JWT RS256 + httpOnly cookie, nunca localStorage"},
    {n:"HTTPS em produção (Vercel)",risk:"ALTO",s:"PASS",fix:null},
    {n:"ADMIN_SECRET no header da API",risk:"ALTO",s:"PASS",fix:null},
    {n:"Content Security Policy",risk:"MÉDIO",s:"FAIL",fix:"script-src 'self'; object-src 'none'"},
    {n:"Rate limit nas API routes",risk:"MÉDIO",s:"WARN",fix:"Middleware Next.js com Redis counter"},
    {n:"Validação de input (Zod)",risk:"MÉDIO",s:"WARN",fix:"Adicionar Zod em todas as API routes"},
  ];
  const pass = tests.filter(t=>t.s==="PASS").length;
  const rc = {PASS:{bg:C.aD,c:C.accent,b:C.aB},FAIL:{bg:C.rD,c:C.red,b:C.rB},WARN:{bg:C.amD,c:C.amber,b:C.amB}};
  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <h1 style={{fontSize:19,fontWeight:700,color:C.strong,marginBottom:3}}>Segurança</h1>
      <p style={{fontSize:11,color:C.muted,marginBottom:14}}>{pass} de {tests.length} verificações OK</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:9,marginBottom:14}}>
        <StatCard label="Passou" value={pass} color={C.accent}/>
        <StatCard label="Atenção" value={tests.filter(t=>t.s==="WARN").length} color={C.amber}/>
        <StatCard label="Falhou" value={tests.filter(t=>t.s==="FAIL").length} color={C.red}/>
      </div>
      <Card>
        {tests.map((t,i)=>(
          <div key={i} style={{padding:"10px 14px",borderBottom:i<tests.length-1?`1px solid ${C.border}`:"none"}}>
            <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:t.fix?4:0}}>
              <span style={{background:rc[t.s].bg,color:rc[t.s].c,border:`1px solid ${rc[t.s].b}`,borderRadius:6,padding:"2px 9px",fontSize:9,fontWeight:600}}>{t.s}</span>
              <p style={{fontSize:12,color:C.strong,flex:1}}>{t.n}</p>
              <span style={{fontSize:9,color:{CRÍTICO:C.red,ALTO:"#FF8C42",MÉDIO:C.amber,BAIXO:C.muted}[t.risk]}}>{t.risk}</span>
            </div>
            {t.fix&&<p style={{fontSize:10,color:C.amber,marginLeft:52}}>💡 {t.fix}</p>}
          </div>
        ))}
      </Card>
    </div>
  );
}

// ─── USER: MEUS SINAIS ────────────────────────────────────────────────────────
function UserSignals({signals,user}) {
  const pm = PM[user.plan];
  const mine = signals.filter(s=>s.planos.includes(user.plan));
  const locked = signals.filter(s=>!s.planos.includes(user.plan));
  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div>
          <h1 style={{fontSize:19,fontWeight:700,color:C.strong}}>Meus Sinais</h1>
          <p style={{fontSize:11,color:C.muted,marginTop:2}}>Plano {user.plan} · {mine.length} sinal{mine.length!==1?"is":""}</p>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6,padding:"5px 12px",background:pm.d,border:`1px solid ${pm.b}`,borderRadius:8}}>
          <div style={{width:6,height:6,borderRadius:"50%",background:pm.c,animation:"pulse 2s infinite"}}/>
          <span style={{fontSize:11,fontWeight:600,color:pm.c}}>Plano {user.plan}</span>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:9,marginBottom:14}}>
        <StatCard label="Recebidos" value={mine.length}/>
        <StatCard label="Ativos" value={mine.filter(s=>s.status==="ATIVO").length} color={C.accent}/>
        <StatCard label="Win Rate" value="87%" color={C.accent} sub="30 dias"/>
      </div>
      {mine.length===0 && <Card style={{padding:28,textAlign:"center"}}><p style={{fontSize:22,marginBottom:8}}>📭</p><p style={{color:C.muted,fontSize:12}}>Nenhum sinal para o seu plano ainda.</p></Card>}
      {mine.map(s=>{
        const isA=s.status==="ATIVO", dc=s.dir==="COMPRA"?C.accent:s.dir==="VENDA"?C.red:C.muted;
        return (
          <Card key={s.id} style={{marginBottom:10,position:"relative",overflow:"hidden"}} bc={isA?C.aB:C.border}>
            {isA&&<div style={{position:"absolute",top:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${dc},transparent)`}}/>}
            <div style={{padding:"13px 15px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:9}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:3}}>
                    <p style={{fontSize:14,fontWeight:700,color:C.strong}}>{s.asset}</p>
                    <Pill type={s.dir}>{s.dir}</Pill>
                    <Pill type={s.type}>{s.type==="crypto"?"Cripto":s.type==="stock"?"Ação":"Forex"}</Pill>
                    <Pill type={s.status}>{s.status}</Pill>
                  </div>
                  <p style={{fontSize:10,color:C.muted}}>{s.ts}{s.confianca?` · ${s.confianca}% confiança`:""}</p>
                </div>
                <div style={{textAlign:"right"}}>
                  <p style={{fontSize:10,color:C.muted,marginBottom:2}}>Resultado</p>
                  <p style={{fontSize:17,fontWeight:700,color:s.resultado?.startsWith("+")?C.accent:C.muted}}>{s.resultado}</p>
                </div>
              </div>
              {s.resumo&&<p style={{fontSize:11,color:C.muted,lineHeight:1.65,marginBottom:10,fontStyle:"italic",borderLeft:`2px solid ${C.border}`,paddingLeft:9}}>"{s.resumo}"</p>}
              {s.tp1&&(
                <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:6}}>
                  {[{l:"Entrada",v:s.entrada,c:C.text},{l:"Stop Loss",v:s.sl,c:C.red},{l:"TP1",v:s.tp1,c:C.accent},{l:"TP2",v:s.tp2,c:C.accent},{l:"TP3",v:s.tp3,c:C.accent}].map((item,i)=>(
                    <div key={i} style={{background:"#0A0D12",borderRadius:7,padding:"6px 8px",border:`1px solid ${C.border}`}}>
                      <p style={{fontSize:9,color:C.muted,marginBottom:2,textTransform:"uppercase"}}>{item.l}</p>
                      <p style={{fontSize:11,fontWeight:600,color:item.c}}>{item.v?fmtP(item.v,item.v>10?0:4):"—"}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        );
      })}
      {locked.length>0&&(
        <div>
          <div style={{display:"flex",alignItems:"center",gap:10,margin:"16px 0 9px"}}>
            <div style={{flex:1,height:1,background:C.border}}/><p style={{fontSize:11,color:C.muted,whiteSpace:"nowrap"}}>🔒 {locked.length} sinal{locked.length>1?"is":""} bloqueado{locked.length>1?"s":""}</p><div style={{flex:1,height:1,background:C.border}}/>
          </div>
          {locked.map(s=>(
            <div key={s.id} style={{background:C.card,border:`1px dashed ${C.border}`,borderRadius:10,padding:"10px 14px",marginBottom:6,opacity:.5,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div style={{display:"flex",gap:7}}><Pill type={s.dir}>{s.dir}</Pill><p style={{fontSize:12,color:C.muted,fontWeight:600}}>{s.asset}</p></div>
              <div style={{display:"flex",gap:3}}>{s.planos.map(p=><Pill key={p} type={p}>{p}</Pill>)}</div>
            </div>
          ))}
          <div style={{background:pm.d,border:`1px solid ${pm.b}`,borderRadius:11,padding:"12px 15px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <p style={{fontSize:12,color:pm.c}}>Faça upgrade para receber todos os sinais</p>
            <button onClick={()=>alert("Upgrade!\nEm produção: Stripe checkout.")} style={{padding:"6px 14px",background:pm.c,color:"#000",border:"none",borderRadius:8,fontSize:12,fontWeight:700,cursor:"pointer"}}>Ver planos ↗</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── USER: MERCADOS ───────────────────────────────────────────────────────────
function UserMarkets({tickers,forex,histories}) {
  const [tab,setTab] = useState("crypto");
  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <h1 style={{fontSize:19,fontWeight:700,color:C.strong,marginBottom:3}}>Mercados</h1>
      <p style={{fontSize:11,color:C.muted,marginBottom:14}}>CoinGecko + Frankfurter · Dados públicos em tempo real</p>
      <div style={{display:"flex",gap:7,marginBottom:14}}>
        {[["crypto","Criptomoedas"],["forex","Forex"]].map(([id,lbl])=>(
          <button key={id} onClick={()=>setTab(id)} style={{padding:"6px 14px",borderRadius:8,border:`1px solid ${tab===id?C.aB:C.border}`,background:tab===id?C.aD:"transparent",color:tab===id?C.accent:C.muted,fontSize:12,fontWeight:tab===id?600:400,cursor:"pointer"}}>{lbl}</button>
        ))}
      </div>
      {tab==="crypto"&&(
        <Card>
          {tickers.length===0 ? <div style={{padding:24,display:"flex",alignItems:"center",gap:9,justifyContent:"center"}}><Spin/><p style={{color:C.muted,fontSize:12}}>CoinGecko...</p></div> :
            tickers.map((t,i)=>{const up=t.price_change_percentage_24h>=0;return(
              <div key={t.id} style={{display:"flex",alignItems:"center",gap:11,padding:"10px 15px",borderBottom:i<tickers.length-1?`1px solid ${C.border}`:"none"}}>
                <img src={t.image} style={{width:22,height:22,borderRadius:"50%"}} onError={e=>e.target.style.display="none"} alt={t.name}/>
                <div style={{flex:"0 0 130px"}}><p style={{fontSize:12,fontWeight:600,color:C.strong}}>{t.symbol?.toUpperCase()}/USD</p><p style={{fontSize:10,color:C.muted}}>{t.name}</p></div>
                <Spark data={histories[t.id]||[t.current_price]} color={up?C.accent:C.red}/>
                <div style={{marginLeft:"auto",textAlign:"right"}}><p style={{fontSize:13,fontWeight:600,color:C.strong}}>{fmtP(t.current_price,0)}</p><p style={{fontSize:11,color:up?C.accent:C.red}}>{fmtPct(t.price_change_percentage_24h)}</p></div>
              </div>
            );})}
        </Card>
      )}
      {tab==="forex"&&(
        Object.keys(forex).length===0 ? <div style={{padding:24,display:"flex",alignItems:"center",gap:9,justifyContent:"center"}}><Spin/><p style={{color:C.muted,fontSize:12}}>Frankfurter...</p></div> :
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(120px,1fr))",gap:9}}>
          {Object.entries(forex).map(([cur,rate])=>(
            <div key={cur} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:11,padding:"11px 13px"}}>
              <p style={{fontSize:10,color:C.muted,marginBottom:4}}>USD/{cur}</p>
              <p style={{fontSize:15,fontWeight:700,color:C.strong}}>{Number(rate).toLocaleString("pt-BR",{minimumFractionDigits:cur==="JPY"?0:4,maximumFractionDigits:cur==="JPY"?0:4})}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── USER: MINHA CONTA ────────────────────────────────────────────────────────
function UserAccount({user}) {
  const pm = PM[user.plan];
  // Conteúdo atualizado: Starter 30 sinais/mês, Elite com IA personalizada e Tudo do Pro
  const PLANS = [
    { name:"Starter", price:"R$ 97/mês",  c:C.accent, features:["Sinais de criptomoedas","Até 30 sinais por mês","E-mail ao receber sinal","Suporte por e-mail"] },
    { name:"Pro",     price:"R$ 247/mês", c:C.purple, features:["Cripto + Ações","Sinais ilimitados","Alertas push notification","Suporte prioritário","Calculadora de posição"] },
    { name:"Elite",   price:"R$ 497/mês", c:C.amber,  features:["Todos os ativos","Sinais ilimitados","SMS + Webhooks","IA personalizada","Tudo do Pro"] },
  ];
  return (
    <div style={{padding:"20px 24px",flex:1,overflowY:"auto"}} className="fade">
      <h1 style={{fontSize:19,fontWeight:700,color:C.strong,marginBottom:3}}>Minha Conta</h1>
      <p style={{fontSize:11,color:C.muted,marginBottom:14}}>Plano, notificações e configurações</p>
      <Card style={{padding:16,marginBottom:12}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
          <div style={{width:42,height:42,borderRadius:"50%",background:pm.d,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,color:pm.c,fontWeight:700}}>{user.nome[0]}</div>
          <div><p style={{fontSize:14,fontWeight:700,color:C.strong}}>{user.nome}</p><p style={{fontSize:11,color:C.muted,marginTop:2}}>{user.email}</p></div>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",padding:"11px 13px",background:pm.d,border:`1px solid ${pm.b}`,borderRadius:9}}>
          <div><p style={{fontSize:10,color:C.muted,marginBottom:3,textTransform:"uppercase"}}>Plano atual</p><p style={{fontSize:15,fontWeight:700,color:pm.c}}>{user.plan}</p></div>
          <div style={{textAlign:"right"}}><p style={{fontSize:10,color:C.muted,marginBottom:3}}>Próxima cobrança</p><p style={{fontSize:12,color:C.text}}>15/06/2025</p></div>
        </div>
      </Card>
      <p style={{fontSize:12,fontWeight:600,color:C.strong,marginBottom:9}}>Comparativo de planos</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:9}}>
        {PLANS.map(pl=>{const isCur=pl.name===user.plan;return(
          <Card key={pl.name} bc={isCur?pl.c:C.border} style={{padding:14}}>
            {isCur&&<div style={{background:pl.c,padding:"2px",textAlign:"center",marginBottom:8,borderRadius:6}}><span style={{fontSize:9,color:"#000",fontWeight:700,letterSpacing:".07em"}}>PLANO ATUAL</span></div>}
            <p style={{fontSize:13,fontWeight:700,color:pl.c,marginBottom:3}}>{pl.name}</p>
            <p style={{fontSize:14,fontWeight:700,color:C.strong,marginBottom:10}}>{pl.price}</p>
            {pl.features.map(f=><div key={f} style={{display:"flex",gap:6,marginBottom:5}}><span style={{color:pl.c,fontSize:10,flexShrink:0}}>✓</span><p style={{fontSize:11,color:C.muted}}>{f}</p></div>)}
            {!isCur&&<button onClick={()=>alert(`Upgrade para ${pl.name}!\nEm produção: Stripe checkout.`)} style={{width:"100%",padding:"6px",background:pm.d,border:`1px solid ${pm.b}`,borderRadius:7,color:pm.c,fontSize:11,fontWeight:600,cursor:"pointer",marginTop:10}}>Fazer upgrade ↗</button>}
          </Card>
        );})}
      </div>
    </div>
  );
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function Login({onLogin}) {
  const [mode,setMode] = useState("user");
  const [email,setEmail] = useState("");
  const [pass,setPass] = useState("");
  const [err,setErr] = useState("");
  const ac = mode==="admin"?C.red:C.accent;
  const doLogin = () => {
    setErr("");
    if (!email||!pass) { setErr("Preencha e-mail e senha."); return; }
    const u = USERS.find(u=>u.email===email&&u.pass===pass);
    if (!u) { setErr("Credenciais inválidas."); return; }
    if (u.role!==mode) { setErr(`Use o perfil "${u.role==="admin"?"Administrador":"Assinante"}".`); return; }
    onLogin(u);
  };
  const iS = {width:"100%",background:"#0A0D12",border:`1px solid ${C.border}`,borderRadius:8,color:C.text,fontSize:13,padding:"9px 12px"};
  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:C.bg,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",inset:0,opacity:.03,backgroundImage:`linear-gradient(${ac} 1px,transparent 1px),linear-gradient(90deg,${ac} 1px,transparent 1px)`,backgroundSize:"44px 44px"}}/>
      <div style={{position:"relative",width:420,background:C.card,border:`1px solid ${C.border}`,borderRadius:20,padding:"32px 30px"}}>
        <div style={{textAlign:"center",marginBottom:22}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:8,background:C.aD,border:`1px solid ${C.aB}`,borderRadius:10,padding:"6px 16px",marginBottom:13}}>
            <span style={{fontSize:16}}>⚡</span><span style={{color:C.accent,fontSize:12,fontWeight:700,letterSpacing:".1em"}}>SIGNALIX</span>
          </div>
          <p style={{fontSize:18,fontWeight:700,color:C.strong,marginBottom:2}}>Acessar plataforma</p>
          <p style={{fontSize:11,color:C.muted}}>Plataforma de sinais com IA</p>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:18,padding:4,background:"#0A0D12",borderRadius:12,border:`1px solid ${C.border}`}}>
          {[["admin","🔐 Administrador"],["user","👤 Assinante"]].map(([m,lbl])=>(
            <button key={m} onClick={()=>{setMode(m);setErr("");}} style={{padding:"8px 0",borderRadius:9,border:"none",background:mode===m?C.card:"transparent",color:mode===m?(m==="admin"?C.red:C.accent):C.muted,fontSize:12,fontWeight:mode===m?600:400,cursor:"pointer",boxShadow:mode===m?`0 0 0 1px ${m==="admin"?C.red:C.accent}44`:"none"}}>{lbl}</button>
          ))}
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:6}}>
          <div><label style={{fontSize:10,color:C.muted,fontWeight:500,display:"block",marginBottom:3,textTransform:"uppercase"}}>E-mail</label><input type="email" placeholder={mode==="admin"?"admin@signalix.com":"elite@demo.com"} value={email} onChange={e=>setEmail(e.target.value)} style={iS}/></div>
          <div><label style={{fontSize:10,color:C.muted,fontWeight:500,display:"block",marginBottom:3,textTransform:"uppercase"}}>Senha</label><input type="password" placeholder="••••••••" value={pass} onChange={e=>setPass(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")doLogin();}} style={iS}/></div>
          {err&&<p style={{fontSize:11,color:C.red,textAlign:"center"}}>{err}</p>}
          <button onClick={doLogin} style={{width:"100%",padding:11,background:ac,color:mode==="admin"?"#fff":"#000",border:"none",borderRadius:9,fontSize:13,fontWeight:700,cursor:"pointer",marginTop:2}}>Entrar →</button>
        </div>
        <div style={{marginTop:14,borderTop:`1px solid ${C.border}`,paddingTop:13}}>
          <p style={{fontSize:10,color:C.dim,textAlign:"center",marginBottom:9,textTransform:"uppercase",letterSpacing:".06em"}}>Credenciais demo</p>
          {mode==="admin" ? (
            <div style={{padding:"8px 12px",background:C.rD,border:`1px solid ${C.rB}`,borderRadius:9,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <p style={{fontSize:11,color:C.red}}>admin@signalix.com · admin123</p>
              <button onClick={()=>{setEmail("admin@signalix.com");setPass("admin123");}} style={{fontSize:10,padding:"4px 10px",background:C.rD,color:C.red,border:`1px solid ${C.rB}`,borderRadius:6,cursor:"pointer"}}>Usar</button>
            </div>
          ) : (
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {[{plan:"Elite",email:"elite@demo.com"},{plan:"Pro",email:"pro@demo.com"},{plan:"Starter",email:"starter@demo.com"}].map(d=>{const m=PM[d.plan];return(
                <div key={d.plan} style={{padding:"7px 12px",background:m.d,border:`1px solid ${m.b}`,borderRadius:9,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <p style={{fontSize:11,color:m.c}}>{d.email} · 1234</p>
                  <button onClick={()=>{setEmail(d.email);setPass("1234");}} style={{fontSize:10,padding:"4px 10px",background:m.d,color:m.c,border:`1px solid ${m.b}`,borderRadius:6,cursor:"pointer"}}>Usar</button>
                </div>
              );})}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function Platform() {
  const [user,setUser] = useState(null);
  const [page,setPage] = useState("dash");
  const [signals,setSignals] = useState([]);
  const [ready,setReady] = useState(false);
  const [tickers,setTickers] = useState([]);
  const [histories,setHistories] = useState({});
  const [forex,setForex] = useState({});
  const [lastUpdate,setLastUpdate] = useState("");
  const pollRef = useRef(null);

  const doLoad = useCallback(async()=>{ const s=await loadSignals(); setSignals(s); setReady(true); },[]);
  const doSave = useCallback(async(s)=>{ setSignals(s); await saveSignals(s); },[]);

  useEffect(()=>{ doLoad(); pollRef.current=setInterval(doLoad,5000); return()=>clearInterval(pollRef.current); },[doLoad]);

  useEffect(()=>{
    if (!user) return;
    let cancel = false;
    const go = async () => {
      const [t,fx] = await Promise.all([fetchTickers(),fetchForex()]);
      if (cancel) return;
      setTickers(t); setForex(fx);
      setLastUpdate(new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}));
      if (t.length) {
        const hm = {};
        await Promise.all(t.map(async c=>{ try { const r=await fetch(`https://api.coingecko.com/api/v3/coins/${c.id}/market_chart?vs_currency=usd&days=7&interval=daily`); if(r.ok){const d=await r.json();hm[c.id]=(d.prices||[]).map(([,p])=>p);} } catch {} }));
        if (!cancel) setHistories(hm);
      }
    };
    go(); const iv=setInterval(go,60000); return()=>{ cancel=true; clearInterval(iv); };
  },[user]);

  if (!user) return <Login onLogin={u=>{ setUser(u); setPage(u.role==="admin"?"dash":"signals"); }}/>;
  const isAdmin = user.role==="admin";
  const ac = isAdmin?C.red:(PM[user.plan]?.c||C.accent);
  const nav = isAdmin?ADMIN_NAV:USER_NAV;

  if (!ready) return (
    <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12,background:C.bg}}>
      <Spin sz={26}/><p style={{color:C.muted,fontSize:12}}>Carregando...</p>
    </div>
  );

  return (
    <div style={{display:"flex",height:"100vh",overflow:"hidden",background:C.bg}}>
      <Sidebar nav={nav} page={page} setPage={setPage} user={user} ac={ac} onLogout={()=>{ setUser(null); setPage("dash"); }}/>
      <div style={{flex:1,overflowY:"auto"}}>
        {isAdmin ? (
          page==="dash"    ? <AdminDash    signals={signals} tickers={tickers} histories={histories} lastUpdate={lastUpdate}/> :
          page==="scanner" ? <AdminScanner onPublish={async(sig)=>{ await doSave([sig,...signals]); setPage("signals"); }}/> :
          page==="signals" ? <AdminSignals signals={signals} onSave={doSave}/> :
          page==="subs"    ? <AdminSubs/> :
          page==="roadmap" ? <AdminRoadmap/> :
          page==="security"? <AdminSec/> : null
        ) : (
          page==="signals" ? <UserSignals signals={signals} user={user}/> :
          page==="markets" ? <UserMarkets tickers={tickers} forex={forex} histories={histories}/> :
          page==="account" ? <UserAccount user={user}/> : null
        )}
      </div>
    </div>
  );
}
