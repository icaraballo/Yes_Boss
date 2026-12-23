// Juega miles de partidas con las reglas de verdad, para medir el equilibrio.
// Uso:  node tools/simular.js [partidas]
const M=require("../src/motor.js");
const N=+process.argv[2]||2000;
const azar=a=>a[Math.floor(Math.random()*a.length)];
const mejor=o=>o.reduce((a,b)=>b.total>a.total?b:a);
const tipo=t=>o=>o.find(r=>r.tipo===t)||azar(o);
// Ve venir la mejor respuesta unas veces sí y otras no; cuando no, contesta lo que sea.
const persona=acierto=>o=>Math.random()<acierto?mejor(o):azar(o);
const FORMAS={"Al azar":azar,"Acierta el 30 %":persona(.3),"Acierta el 50 %":persona(.5),"Acierta el 70 %":persona(.7),"Acierta el 85 %":persona(.85),"Siempre la mejor":mejor,
  "Siempre profesional":tipo("Profesional"),"Siempre pelota":tipo("Pelota"),"Siempre borde":tipo("Borde"),"Siempre mixta":tipo("Mixto")};

let caso=null; // el caso del yogur pasa de una partida a otra, como en el juego
function juega(elige){
  const st=M.nuevaPartida(caso);let duelos=0,ganados=0,repes=0,vistos=new Set(),dichos=0;
  for(let i=0;i<5000&&!st.fin;i++){
    const s=M.siguiente(st);if(s.tipo==="dia")continue;
    if(!s.opciones||s.opciones.length!==4)throw new Error("Sin 4 opciones");
    if(!st.duelo){dichos++;const k=s.quien+s.texto;if(vistos.has(k))repes++;vistos.add(k)}
    for(const h of M.responde(st,s,s.boti||elige(s.opciones)))if(h.tipo==="finDuelo"){duelos++;if(h.gana)ganados++}
  }
  if(!st.fin)throw new Error("Partida sin fin");
  caso=st.caso;
  return {fin:st.fin,mensajes:st.mensajes,dia:st.dia,duelos,ganados,repes,dichos};
}
const med=a=>a.sort((x,y)=>x-y)[a.length>>1],pc=(a,b)=>b?Math.round(100*a/b)+" %":"—";
for(const [n,f] of Object.entries(FORMAS)){
  const r=Array.from({length:N},()=>juega(f)),c={};
  for(const x of r)c[x.fin]=(c[x.fin]||0)+1;
  const ceo=(c.currante||0)+(c.pelota||0),s=k=>r.reduce((a,x)=>a+x[k],0);
  console.log(`${n}: CEO ${pc(ceo,N)} · mensajes ${med(r.map(x=>x.mensajes))} · días ${med(r.map(x=>x.dia))} · duelos ganados ${pc(s("ganados"),s("duelos"))} · frases repetidas ${pc(s("repes"),s("dichos"))}`);
  console.log("   "+Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} ${pc(v,N)}`).join(" · "));
}
