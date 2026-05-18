import Head from "next/head";
export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <title>SIGNALIX — Plataforma de Sinais com IA</title>
        <meta name="description" content="Plataforma de sinais de trading com inteligência artificial" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <style jsx global>{`
        *{box-sizing:border-box;margin:0;padding:0;}
        html,body,#__next{height:100%;background:#07080B;color:#C8D6E8;font-family:system-ui,sans-serif;font-size:13px;}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#1C2330;border-radius:4px}
        input,button,select,textarea{font-family:system-ui,sans-serif;outline:none;}
        .fade{animation:fadeIn .3s ease}
      `}</style>
      <Component {...pageProps} />
    </>
  );
}
