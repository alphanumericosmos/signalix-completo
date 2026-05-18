import dynamic from "next/dynamic";
const Platform = dynamic(() => import("../components/Platform"), {
  ssr: false,
  loading: () => (
    <div style={{ height:"100vh", display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:16, background:"#07080B" }}>
      <div style={{ width:32, height:32, border:"3px solid #1C2330", borderTopColor:"#00C478", borderRadius:"50%", animation:"spin .7s linear infinite" }} />
      <p style={{ color:"#566880", fontSize:14 }}>Carregando SIGNALIX...</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  ),
});
export default function Home() { return <Platform />; }
