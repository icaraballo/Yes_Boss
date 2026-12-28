// La pantalla: pinta lo que dice el motor (src/motor.js) y le pasa lo que elige el jugador.
{
const {D,ESCALONES,NECESITA,MAX_AVISOS,TOPE_BARRA,PISTAS}=Motor;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ini=n=>n.split(" ").map(w=>w[0]).join("").slice(0,2);
const fmt=x=>(Math.round(x*10)/10).toString().replace(".",",");
const MARTA="Marta";
let st,dev=false;

// Espera ms; si entretanto ha empezado otra partida, lo que venía detrás no llega a ocurrir.
// Tocar el chat salta las esperas hasta las siguientes respuestas (o hasta el siguiente despacio()).
let rapido=false,salta=null,elegida=0;
const despacio=()=>{rapido=false};
const espera=ms=>{const esta=st;return new Promise(ok=>{
  const sigue=()=>{clearTimeout(reloj);if(salta===sigue)salta=null;if(st===esta)ok()},reloj=setTimeout(sigue,rapido?0:ms);
  salta=sigue;
})};
const PULSO=350; // un segundo toque sin querer no cuenta
function acelera(e){
  if(!salta||e.target.closest("button")||Date.now()-elegida<PULSO)return;
  rapido=true;salta();
}

// ---------- Finales conseguidos (en este navegador) ----------
const CLAVE="yesboss_finales";
function leeFinales(){try{const v=JSON.parse(localStorage.getItem(CLAVE));return Array.isArray(v)?v:[]}catch{return []}}
function guardaFinal(id){
  const v=leeFinales();if(v.includes(id))return true;
  try{localStorage.setItem(CLAVE,JSON.stringify([...v,id]));return true}catch{return false}
}
function pintaFinales(){
  const v=leeFinales(),ids=Object.keys(D.finales).filter(i=>D.finales[i].clase!=="coda");
  $("nfin").textContent=`${ids.filter(i=>v.includes(i)).length} de ${ids.length}`;
  $("finales").innerHTML=ids.map(i=>{const f=D.finales[i],si=v.includes(i);
    return `<li class="${si?"":"no"}">${f.clase==="final"?"🏢":"📦"} ${si?esc(f.titulo):"???"}</li>`}).join("");
}

// ---------- El caso del yogur (también en este navegador) ----------
const CLAVE_CASO="yesboss_yogur";
function leeCaso(){
  try{
    const c=JSON.parse(localStorage.getItem(CLAVE_CASO)),listas=["pistas","resueltos","conocidos","tachados"];
    return c&&listas.every(k=>Array.isArray(c[k]))?Motor.limpiaCaso(c):null;
  }catch{return null}
}
function guardaCaso(){
  let ok=true;try{localStorage.setItem(CLAVE_CASO,JSON.stringify(st.caso))}catch{ok=false}
  pintaCaso(ok);
}
function pintaCaso(guardado=true){
  const c=st.caso,nombre=id=>D.sospechosos.find(s=>s.id===id).nombre;
  $("ncaso").textContent=`· ${c.pistas.length} de ${PISTAS} pistas`;
  $("pistas").innerHTML=c.pistas.map(id=>`<li>🔎 ${esc(Motor.temaPista(id))}</li>`).join("")||`<li class="no">Aún no hay pistas</li>`;
  $("sosp").innerHTML=D.sospechosos.filter(s=>s.ficha).map(s=>`<button data-n="${esc(s.nombre)}" aria-pressed="${c.tachados.includes(s.nombre)}"><b>${esc(s.nombre)}</b><small>${c.conocidos.includes(s.nombre)?esc(s.ficha):"Aún no te ha escrito"}</small></button>`).join("");
  $("sosp").querySelectorAll("button").forEach(b=>b.onclick=()=>{
    const n=b.dataset.n;c.tachados=c.tachados.includes(n)?c.tachados.filter(x=>x!==n):[...c.tachados,n];guardaCaso();
  });
  $("resueltos").textContent=(c.resueltos.length?`🏅 Casos resueltos: ${c.resueltos.length} (${c.resueltos.map(nombre).join(", ")}). `:"")+(guardado?"":"No se ha podido guardar en tu navegador.");
}

// ---------- La partida a medias (también en este navegador) ----------
const CLAVE_PARTIDA="yesboss_partida";
// Cuántas veces ha salido cada cosa, contando las partidas anteriores: sale primero lo que no has visto.
const CLAVE_VISTAS="yesboss_vistas";
function leeVistas(){try{const v=JSON.parse(localStorage.getItem(CLAVE_VISTAS));return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}catch{return {}}}
// Los finales conseguidos antes de que se contaran también valen como vistos.
const conFinales=v=>({...Object.fromEntries(leeFinales().map(id=>["fin:"+id,1])),...v});
let diario=[],cab=null,sinGuardar=false; // el chat y su cabecera, para volver a pintarlos al recargar
const apunta=(...e)=>{diario.push(e);if(diario.length>60)diario.shift()};
// «pendiente» es lo que hay en pantalla a medio hacer: un mensaje, tu respuesta o el fin del día.
function guardaPartida(pendiente){
  try{
    localStorage.setItem(CLAVE_PARTIDA,JSON.stringify({st:Motor.congela(st),pendiente,diario,cab}));
    localStorage.setItem(CLAVE_VISTAS,JSON.stringify(st.vistas));
  }
  catch{if(!sinGuardar){sinGuardar=true;sys("No se puede guardar en tu navegador: si recargas, se pierde la partida","bad")}}
}
function recupera(){
  try{
    const g=JSON.parse(localStorage.getItem(CLAVE_PARTIDA)),partida=g&&Motor.restaura(g.st);
    if(!partida||!g.pendiente||!Array.isArray(g.diario))return false;
    st=partida;st.vistas=conFinales(st.vistas);st.caso=leeCaso()||st.caso;   // lo que hayas tachado después está en el caso
    for(const [k,...a] of g.diario)PIEZAS[k]?.(...a);
    pinta();pintaFinales();guardaCaso();
    if(D.personajes[g.cab?.[0]])cabecera(...g.cab);
    pintaBarra(st.duelo?.reglas.barra?st.duelo.barra:null);
    const p=g.pendiente,m=p.tipo==="respuesta"?p.s:p.tipo==="mensaje"?p:null;
    if(m&&!(D.situaciones[m.id]&&D.personajes[m.quien]))turno();else sigue(p);
    return true;
  }catch{return false}
}

// ---------- Piezas ----------
function avatar(n,nombre=n){return `<div class="av" style="background:${(D.personajes[n]||{}).color||"var(--acc)"}">${esc(ini(nombre))}</div>`}
function add(html){const f=$("feed");f.insertAdjacentHTML("beforeend",html);while(f.children.length>60)f.firstElementChild.remove();f.scrollTop=f.scrollHeight;return f.lastElementChild}
function sys(t,cls=""){apunta("s",t,cls);add(`<div class="sys ${cls}">${esc(t)}</div>`)}
function burbuja(n,t,nombre=n){apunta("b",n,t,nombre);return add(`<div class="msg">${avatar(n,nombre)}<div><div class="who">${esc(nombre)}</div><div class="bub">${esc(t)}</div></div></div>`)}
// Tu respuesta. La reacción llega un momento después, con reacciona().
function mia(texto,reaccion){
  const e=["y",texto,""];apunta(...e);
  const t=esc(texto),bub=add(`<div class="msg me"><div class="av" style="background:#f2a93b">Tú</div><div><div class="bub">${texto.startsWith("(")?`<i>${t}</i>`:t}</div></div></div>`).querySelector(".bub");
  const yo=diario[diario.length-1];
  const reacciona=r=>{
    yo[2]=r;
    if(r==="Visto")bub.insertAdjacentHTML("afterend",`<div class="seen">Visto</div>`);
    else if(r&&r!=="—")bub.insertAdjacentHTML("beforeend",`<span class="reac">${esc(r)}</span>`);
  };
  if(reaccion)reacciona(reaccion);
  return {bub,reacciona};
}
function tarjetaDia(dia,semana,etiqueta,extra=""){
  apunta("d",dia,semana,etiqueta);
  return add(`<div class="day"><h3>Fin del día ${dia} · ${esc(semana)}</h3><p>Hoy en la oficina te ven como…</p><div class="tag">${esc(etiqueta)}</div>${extra}</div>`);
}
const PIEZAS={s:sys,b:burbuja,y:mia,d:tarjetaDia};
function cabecera(n,rol=D.personajes[n].rol,nombre=n){
  cab=[n,rol,nombre];
  $("hav").outerHTML=avatar(n,nombre).replace('class="av"','class="av" id="hav"');
  $("hname").textContent=nombre;$("hrole").textContent=rol;
}
async function escribe(n,t,ms,nombre=n){
  // En el grupo, y cuando en un chat contesta otro («Ramírez: ¡Gracias!»), cada trozo dice de quién es.
  if(D.personajes[n].grupo||D.personajes[t.match(/^([^:]+): /)?.[1]])return escribeGrupo(t,ms);
  $("typing").textContent=`${nombre} está escribiendo…${st.mensajes<4?" (toca el chat para no esperar)":""}`;
  await espera(ms);
  $("typing").textContent="";burbuja(n,t,nombre);
}
// En el grupo hablan varios: «Andrés: Gracias. // Nacho: 🐸». Lo que no tiene autor es un aviso del chat.
async function escribeGrupo(t,ms){
  for(const trozo of t.split(" // ")){
    const [,quien,texto]=trozo.match(/^([^:]+): (.*)$/s)||[];
    if(!D.personajes[quien]){await espera(ms*.6);sys(trozo);continue}
    await escribe(quien,texto,ms*.8);
  }
}

function pinta(){
  const alto=ESCALONES[st.rango],nombre=D.rangos[st.rango];
  $("rank").textContent=nombre;$("hrank").textContent=nombre;
  $("examina").textContent=st.examina?`Tu próximo ascenso lo decide ${st.examina}`+(dev?` · trato ${st.trato} en ${st.tratados}`:""):"";
  let h="";
  if(!alto)h=`<div class="st done" style="height:100%"><div class="me"></div></div>`;
  else for(let i=0;i<=alto;i++){const cls=i===0||i<=st.escalon?"done":(i===alto?"land":"");h+=`<div class="st ${cls}" style="height:${8+92*i/alto}%">${i===st.escalon?'<div class="me"></div>':""}</div>`}
  $("stairs").innerHTML=h;$("stmini").innerHTML=h;
  $("ladder").innerHTML=D.rangos.map((r,i)=>`<span class="${i===st.rango?"on":""}">${esc(r)}</span>`).join("");
  const nec=NECESITA(st.rango);
  for(const k of ["m","p"]){
    for(const id of [k+"fi",k+"mini"])$(id).style.width=Math.max(0,Math.min(100,st[k]/nec[k]*100))+"%";
    $(k+"txt").textContent=dev?`${fmt(st[k])} / ${nec[k]}`:"";
  }
  const s=$("sobres");
  s.setAttribute("aria-label",`${st.avisos} de ${MAX_AVISOS} avisos`);s.title=`${st.avisos} de ${MAX_AVISOS} avisos`;
  s.innerHTML=Array.from({length:MAX_AVISOS},(_,i)=>`<span class="${i<st.avisos?"":"off"}">✉️</span>`).join("");
}

// La barra de los duelos con barra (Sonia). Con null se esconde.
function pintaBarra(n){
  const b=$("barra");b.hidden=n===null;if(n===null)return;
  $("barrafi").style.width=n/TOPE_BARRA*100+"%";b.classList.toggle("poco",n<=3);
  $("barratxt").textContent=dev?`${n} / ${TOPE_BARRA}`:"";
}

// ---------- La partida ----------
function turno(){
  const s=Motor.siguiente(st);
  guardaCaso();guardaPartida(s);
  return sigue(s);
}
async function sigue(s){
  if(s.tipo==="dia")return dia(s);
  if(s.tipo==="respuesta")return muestra(s);
  cabecera(s.quien,s.rol,s.nombre);
  await escribe(s.quien,s.texto,s.segundos?450:600+Math.random()*500,s.nombre);
  const r=s.boti?await porBoti(s):await elige(s);
  await contesta(s,r);
}

// Boti no pregunta: contesta.
async function porBoti(s){
  await espera(1200);sys("🤖 Boti ha contestado por ti");await espera(500);
  return s.boti;
}

// Enseña las cuatro respuestas y espera. En un duelo con reloj devuelve null si se acaba el tiempo.
function elige(s){
  return new Promise(ok=>{
    const o=$("opts"),esta=st,desde=rapido?Date.now():0;let hecho=false,crono;
    despacio();
    const fin=r=>{
      if(hecho||st!==esta||r&&Date.now()-desde<PULSO)return; // salen bajo el dedo de quien venía acelerando
      hecho=true;elegida=Date.now();crono?.cancel();document.removeEventListener("visibilitychange",pausa);
      $("reloj").hidden=true;o.innerHTML="";ok(r);
    };
    // El reloj es la propia animación de la barra: fuera de la pantalla se para.
    const pausa=()=>{if(st!==esta)document.removeEventListener("visibilitychange",pausa);else if(document.hidden)crono.pause();else crono.play()};
    o.innerHTML=s.opciones.map((r,i)=>`<button data-i="${i}">${esc(r.texto)}${dev?`<small>${esc(r.tipo)} · mérito ${fmt(r.m)} · peloteo ${fmt(r.p)}</small>`:""}</button>`).join("");
    o.querySelectorAll("button").forEach(b=>b.onclick=()=>fin(s.opciones[+b.dataset.i]));
    const barra=$("reloj");barra.hidden=!s.segundos;
    $("feed").scrollTop=$("feed").scrollHeight; // las respuestas encogen el chat: que se siga viendo la pregunta
    if(!s.segundos)return;
    barra.firstElementChild.replaceWith(document.createElement("i"));
    crono=barra.firstElementChild.animate([{width:"100%"},{width:"0%"}],{duration:s.segundos*1000,fill:"forwards"});
    crono.onfinish=()=>fin(null);
    document.addEventListener("visibilitychange",pausa);if(document.hidden)pausa();
  });
}

// Primero se aplica y se guarda, y luego se enseña: recargar a media animación no la contesta dos veces.
function contesta(s,r){
  const p={tipo:"respuesta",s,r,hechos:Motor.responde(st,s,r)};
  guardaCaso();guardaPartida(p);
  return muestra(p);
}

async function muestra({s,r,hechos}){
  cabecera(s.quien,s.rol,s.nombre);
  if(!r){
    sys("Has tardado demasiado","bad");
    await escribe(s.quien,"¿?",500);
  }else{
    const {bub,reacciona}=mia(r.texto);
    await espera(500);
    reacciona(r.reaccion);
    if(dev)bub.insertAdjacentHTML("afterend",`<div class="dbg">${esc(r.tipo)} · mérito ${fmt(r.m)} · peloteo ${fmt(r.p)}</div>`);
    $("feed").scrollTop=$("feed").scrollHeight;
    await espera(s.segundos?200:600);
    if(r.replica)await escribe(s.quien,r.replica,s.segundos?450:700,s.nombre);
  }
  await cuenta(hechos);
  if(st.fin)return;
  await espera(s.segundos?500:900);
  turno();
}

const RELLANO={
  todo:"Estás en el rellano, pero aún no te ven preparado.",
  merito:"Caes bien arriba… pero faltan resultados para ascender.",
  peloteo:"Trabajas mucho, pero nadie se fija en ti. Te falta hacerte ver.",
};
const anunciaExaminador=q=>sys(`📋 Tu próximo ascenso lo decide ${q}`);
async function cuenta(hechos){
  for(const h of hechos){
    if(h.tipo==="baja")sys("Bajas un escalón","bad");
    else if(h.tipo==="rellano")sys(RELLANO[h.falta]);
    else if(h.tipo==="ascenso")sys(`¡Ascenso! Ahora eres ${D.rangos[h.rango]}`,"up");
    else if(h.tipo==="examinador")anunciaExaminador(h.quien);
    else if(h.tipo==="respiro")sys(`⏳ ${h.quien} no volverá a examinarte hasta dentro de unos mensajes`);
    else if(h.tipo==="ronda")sys(`${h.bien?"✔":"✘"} ${h.ronda} de ${h.rondas} · aciertos: ${h.aciertos}`,h.bien?"":"bad");
    else if(h.tipo==="reinicio")sys(`↩️ Vuelta a empezar · intento ${h.intento} de ${h.de}`,"bad");
    else if(h.tipo==="barra"){
      pintaBarra(h.sube);await espera(700);pintaBarra(h.barra);
      sys(h.barra?`${h.ronda} de ${h.rondas} · ${h.barra<=3?"El entusiasmo está por los suelos":"El entusiasmo aguanta"}`:"Se ha acabado el entusiasmo",h.barra>3?"":"bad");
    }
    else if(h.tipo==="pista")sys(`🔎 Pista del yogur: ${h.texto.toLowerCase()} (${h.n} de ${h.de})`);
    else if(h.tipo==="casoResuelto")sys("🏅 Has resuelto el caso del yogur","up");
    else if(h.tipo==="casoFallo")sys("🥄 El caso del yogur sigue abierto. Con el lío se ha perdido una pista","bad");
    else if(h.tipo==="quitaAviso")sys("RRHH rompe uno de tus avisos ✂️");
    else if(h.tipo==="duelo"){
      // Aquí cada toque salta una sola espera: las reglas hay que leerlas, y detrás puede venir un reloj.
      despacio();await espera(700);despacio();cabecera(h.quien);
      sys(h.barra?`⚔️ Duelo por el ascenso contra ${h.quien}: que la barra de entusiasmo aguante ${h.rondas} mensajes. Baja sola, y cada vez más`:h.reinicia?`⚔️ Duelo por el ascenso contra ${h.quien}: ${h.rondas} respuestas seguidas sin un fallo. Tienes ${h.reinicia} intentos`:`⚔️ Duelo por el ascenso contra ${h.quien}: ${h.aciertos} aciertos de ${h.rondas}${st.duelo.reglas.segundos?`, con ${st.duelo.reglas.segundos} segundos por respuesta`:""}`,"up");
      if(h.barra)pintaBarra(h.barra);
      if(h.previa){await escribe(h.quien,h.previa,900);despacio();await espera(900);despacio()}
      await escribe(h.quien,h.texto,900);despacio();await espera(h.barra?2500:1500);despacio();
    }
    else if(h.tipo==="finDuelo"){await espera(400);await escribe(h.quien,h.texto,800);pintaBarra(null)}
    else if(h.tipo==="aviso"){
      await espera(800);cabecera(MARTA);
      await escribe(MARTA,h.texto,1000);
      sys(`✉️ Aviso ${h.avisos} de ${MAX_AVISOS}`,"bad");
    }
    else if(h.tipo==="fin"){await espera(900);final(h)}
  }
  pinta();
}

async function dia(d){
  despacio();
  const el=tarjetaDia(d.dia,d.semana,d.etiqueta,dev?`<p>Día: mérito ${fmt(d.m)} · peloteo ${fmt(d.p)}</p>`:"");
  await cuenta(d.hechos);
  if(st.fin)return;
  const b=document.createElement("button");b.textContent=`Empezar el día ${st.dia}`;
  (d.hechos.length?add(`<div class="day"></div>`):el).append(b);
  $("feed").scrollTop=$("feed").scrollHeight;
  b.onclick=()=>{b.disabled=true;sys(`Día ${st.dia} · ${Motor.diaSemana(st)}`);turno()};
}

function final(f){
  const guardado=guardaFinal(f.id);
  const despido=f.clase==="despido",rango=D.rangos[st.rango];
  const datos=`${rango} · ${st.dia} ${st.dia===1?"día":"días"} · ${st.mensajes+(st.enDuelos||0)} mensajes`;
  const peor=st.peor&&(st.peor.total<0||st.peor.duelo)?st.peor:null;
  const el=add(`<div class="day"><h3>${despido?"Estás en la calle":ESCALONES[st.rango]?"Fin de la partida":"Eres CEO"}</h3>
    <div class="carta"><small>${despido?"Carta de despido":"Expediente"}</small><h4>${esc(f.titulo)}</h4><p>${esc(f.texto)}</p>
    ${peor?`<p>Tu peor frase, ${esc(Motor.contrae("a "+peor.quien))}: «${esc(peor.texto)}»</p>`:""}${f.cuentan?.length?`<small>Lo que se cuenta de ti</small>${f.cuentan.map(c=>`<p>${esc(c)}</p>`).join("")}`:""}<small>${esc(datos)}</small></div>
    ${guardado?"":"<p>No se ha podido guardar este final en tu navegador.</p>"}
    <button class="share">Compartir</button> <button class="again">Volver a empezar</button></div>`);
  el.querySelector(".again").onclick=empieza;
  el.querySelector(".share").onclick=async e=>{
    const b=e.target,texto=`${despido?"Me han despedido":"He acabado mi carrera"} en «Yes, boss?»: ${f.titulo}.\n${f.texto}\n${peor?`Mi peor frase, ${Motor.contrae("a "+peor.quien)}: «${peor.texto}»\n`:""}${datos}\nhttps://icaraballo.github.io/Yes_Boss/`;
    try{
      if(navigator.share)await navigator.share({text:texto});
      else{await navigator.clipboard.writeText(texto);b.textContent="Copiado"}
    }catch(err){if(err.name!=="AbortError")b.textContent="No se ha podido compartir"}
  };
  pintaFinales();
}

function empieza(){
  st=Motor.nuevaPartida(st?st.caso:leeCaso(),conFinales(st?st.vistas:leeVistas()));
  for(const id of ["feed","opts"])$(id).innerHTML="";
  diario=[];cab=null;
  $("typing").textContent="";$("reloj").hidden=true;pintaBarra(null);despacio();
  sys("Día 1 · lunes · Te acabas de incorporar como becario");
  anunciaExaminador(st.examina);
  pinta();pintaFinales();guardaCaso();scrollTo(0,0);turno();
}

$("ppl").innerHTML=Object.entries(D.personajes).filter(([,p])=>!p.grupo).map(([n,p])=>`<span title="${esc(p.rol)}">${esc(p.alias?p.alias.nombre:n)}</span>`).join("");
$("dev").onclick=()=>{dev=!dev;$("dev").setAttribute("aria-pressed",dev);pinta()};
// Con una partida a medias, «Reiniciar» pide un segundo toque.
let seguro;
function pideReinicio(){
  const b=$("reset"),vuelve=()=>{clearTimeout(seguro);seguro=0;b.textContent="Reiniciar"};
  if(seguro||st.fin||!st.mensajes){vuelve();return empieza()}
  b.textContent="¿Seguro?";seguro=setTimeout(vuelve,3000);
}
$("reset").onclick=pideReinicio;
$("feed").onclick=$("typing").onclick=acelera;
if(!recupera())empieza();
}
