// Las reglas del juego, sin nada de pantalla. Lo usan src/game.js y tools/simular.js.
// Todas las funciones reciben la partida (st) y son las únicas que la cambian.
const Motor=(()=>{
const D=typeof DATOS!=="undefined"?DATOS:require("./data.js");

const ESCALONES=[7,8,13,16,18,0];         // por rango; CEO no tiene
// Mérito y peloteo que hacen falta para ascender desde cada rango. CEO no asciende: repite el último.
const PARA_SUBIR=[[7,5],[13,11],[24,20],[37,31],[52,44]];
const NECESITA=r=>{const [m,p]=PARA_SUBIR[Math.min(r,PARA_SUBIR.length-1)];return {m,p}};
// Una respuesta tan mala como esto cuesta un aviso. Cuanto más arriba, menos se perdona.
const PACIENCIA=[4,3,2.5,2,2];
const POR_DIA=8;                          // mensajes por día
const REDONDO=[6,8,9,9,10];                // por rango: mérito y peloteo de un día para «Lo tiene todo controlado»
const BUEN_DIA=6;                         // con esto de mérito y de peloteo, el día quita un aviso, sea cual sea el cargo
const MANIA=-1;                           // saldo de respuestas buenas y malas con alguien para que te tenga manía
const MAX_AVISOS=3;
const TOPE_BARRA=10;                      // lo máximo que cabe en la barra de un duelo
// Quien te examina te escribe unas veces antes del duelo, y cómo le contestes lo pone más fácil o más difícil.
const ANTES=3;                            // mensajes suyos que se buscan antes del duelo
const CADA=2;                             // mientras falten, escribe tras tantos mensajes de otros
const TRATO={min:2,bien:2,mal:-1};        // mensajes para que cuente, y saldo para caerle bien o mal
const RESPIRO=6;                          // mensajes sin duelo después de perder uno
const VUELVE=.3;                          // probabilidad de que salga algo que depende de lo que contestaste
const DEL_CARGO=.4;                     // probabilidad de que salga algo sin estrenar de lo más alto a lo que has llegado
const PESO_CUALQUIERA=8;                  // y cuántas las situaciones que puede escribir cualquier jefe
const PESO_GRUPO=6;                       // cuántas papeletas tiene el chat de grupo en el sorteo
const PISTAS=4;                           // pistas para poder acusar en el caso del yogur
const SE_PASA=.35;                       // probabilidad de que cada persona «de paso» aparezca en una partida
// De cada grupo, en cada partida toca una cosa. Samuel se hace rico una de cada nueve veces.
const SORTEO=[["toca_dani","toca_raquel"],["toca_julian","toca_tarta"],["toca_pilar","toca_nomina"],
  ["victor_persona","victor_planta"],[...Array(8).fill("samuel_pierde"),"samuel_rico"],["toca_rosa","sin_rosa"],["toca_boti","toca_boti","toca_leche"],
  ["silla_marta","silla_papeles","silla_ideas"]];   // cómo empieza lo de la silla
// Lo que sale en todas las partidas al llegar a un cargo (2, Senior; 3, Responsable): de aquí sale la memoria.
// Cada una, tantos días después y tras tantos mensajes.
const SEGURAS={2:[{id:"SE3",dias:0,tras:3}],3:[{id:"RC1",dias:0,tras:2},{id:"AS1",dias:1,tras:2},{id:"AS9",dias:1,tras:2}]};
const SE_CUENTAN=2;                       // cuántas cosas de las que hiciste salen al acabar
const DIA_INVISIBLE=20;                   // si al acabar este día no eres CEO, final «invisible»
const SEMANA=["lunes","martes","miércoles","jueves","viernes"];

const azar=a=>a[Math.floor(Math.random()*a.length)];
const baraja=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// Lo que ya ha salido, en esta partida y en las anteriores: vistas={situación: veces}. Con «Cualquiera» cuenta quién la escribe.
const clave=(s,quien)=>s.quien==="Cualquiera"?s.id+":"+quien:s.id;
const veces=(st,s)=>s.quien==="Cualquiera"?Math.min(...D.jefes.filter(j=>j!==st.ultimoJefe).map(j=>st.vistas[clave(s,j)]||0)):st.vistas[s.id]||0;
const menosVistas=(st,a,cuenta=s=>veces(st,s))=>{const n=Math.min(...a.map(cuenta));return a.filter(s=>cuenta(s)===n)};
const diaSemana=st=>SEMANA[(st.dia-1)%5];

// ---------- El caso del yogur: lo único que pasa de una partida a otra ----------
// caso={n, culpable, pistas:[situaciones], resueltos:[culpables], conocidos:[nombres], tachados:[nombres]}
function nuevoCaso(antes){
  const resueltos=antes?antes.resueltos:[],ultimo=resueltos[resueltos.length-1];
  const quienes=D.sospechosos.filter(s=>s.id!==ultimo).flatMap(s=>Array(s.peso).fill(s.id));
  return {n:resueltos.length+1,culpable:azar(quienes),pistas:[],resueltos,conocidos:antes?antes.conocidos:[],tachados:[]};
}
const temaPista=id=>D.situaciones[id].tema;

// Un caso guardado con otra versión: se quita solo lo que ya no existe; los casos resueltos no se pierden.
function limpiaCaso(c){
  if(!c)return null;
  const hay=id=>D.sospechosos.some(s=>s.id===id),resueltos=c.resueltos.filter(hay);
  if(!hay(c.culpable))return nuevoCaso({...c,resueltos});
  return {...c,n:resueltos.length+1,resueltos,pistas:c.pistas.filter(id=>D.situaciones[id]?.tema)};
}

function empiezaCaso(st,caso){
  st.caso=limpiaCaso(caso)||nuevoCaso(null);
  const {pistas}=D.sospechosos.find(s=>s.id===st.caso.culpable);
  st.recuerdos.push("es_"+st.caso.culpable,...pistas.map(p=>"caso_"+p));
  // Si el culpable es Dani, en esta partida no toca la historia en la que puede irse a otra empresa.
  if(st.caso.culpable==="dani")st.recuerdos=st.recuerdos.map(r=>r==="toca_dani"?"toca_raquel":r);
  if(st.caso.pistas.length>=PISTAS)return convoca(st,2);
  const quedan=Object.values(D.situaciones).filter(s=>s.clase==="pista"&&cumple(st,s)&&!st.caso.pistas.includes(s.id));
  // Una o dos pistas por partida.
  baraja(quedan).sort((a,b)=>veces(st,a)-veces(st,b)).slice(0,azar([1,2])).forEach((s,i)=>st.agenda.push({id:s.id,dia:2+i,tras:1+3*i}));
}
function convoca(st,dia){st.agenda.push({id:Object.values(D.situaciones).find(s=>s.clase==="acusa").id,dia,tras:3})}

// Lo que cambia en el caso al contestar.
function anotaCaso(st,msg,r,hechos){
  const c=st.caso;
  if(msg.clase==="pista"&&!c.pistas.includes(msg.id)){
    c.pistas.push(msg.id);
    hechos.push({tipo:"pista",texto:temaPista(msg.id),n:c.pistas.length,de:PISTAS});
    if(c.pistas.length===PISTAS)convoca(st,st.dia+1);
  }
  if(r.recuerda.includes("caso_cerrado")){c.resueltos.push(c.culpable);st.caso=nuevoCaso(c);hechos.push({tipo:"casoResuelto"})}
  if(r.recuerda.includes("caso_fallo")){c.pistas.splice(Math.floor(Math.random()*c.pistas.length),1);hechos.push({tipo:"casoFallo"})}
}

// A quién se puede acusar: siempre tres sospechosos y uno inesperado, con el culpable dentro.
function acusados(st,rs){
  const quien=r=>D.sospechosos.find(s=>"es_"+s.id===r.lleva.si),es=r=>quien(r).id===st.caso.culpable;
  const elige=(grupo,n)=>baraja(grupo).sort((a,b)=>es(b)-es(a)).slice(0,n);
  return baraja([...elige(rs.filter(r=>quien(r).ficha),3),...elige(rs.filter(r=>!quien(r).ficha),1)]);
}

function nuevaPartida(caso,vistas){
  const st={vistas:{...vistas},rango:0,escalon:0,m:0,p:0,avisos:0,mensajes:0,hoy:0,dia:1,hoyM:0,hoyP:0,
    usos:{},ultimas:[],ultimoJefe:null,recuerdos:[],agenda:[],duelo:null,
    tipos:{},dichos:[],peor:null,fin:null,
    ausentes:Object.keys(D.personajes).filter(n=>D.personajes[n].dePaso&&Math.random()>=SE_PASA)};
  // De cada grupo del sorteo, lo que menos ha tocado en otras partidas. Si hay papeletas repetidas, suerte pura.
  for(const g of SORTEO){
    const x=azar(new Set(g).size<g.length?g:menosVistas(st,g,x=>st.vistas[x]||0));
    st.recuerdos.push(x);st.vistas[x]=(st.vistas[x]||0)+1;
  }
  // Las historias de clase «inicio» empiezan el primer día, tras un par de mensajes y separadas entre sí.
  let tras=2;
  for(const s of Object.values(D.situaciones))if(s.clase==="inicio"&&cumple(st,s)){st.agenda.push({id:s.id,dia:1,tras});tras+=2}
  // Dos detalles seguros por partida, el primero el primer día: hay que acordarse cuando esa persona escriba.
  const detalles=baraja(Object.values(D.situaciones).filter(s=>s.clase==="detalle"));
  detalles.sort((a,b)=>veces(st,a)-veces(st,b));
  detalles.slice(0,2).forEach((s,i)=>st.agenda.push({id:s.id,dia:1+i,tras:6-3*i}));
  empiezaCaso(st,caso);
  examinador(st);
  return st;
}

// Quién decide el próximo ascenso. El trato con él empieza de cero.
function examinador(st){
  const d=D.duelos.filter(d=>d.para===st.rango+1);
  st.examina=d.length?azar(menosVistas(st,d,x=>st.vistas["duelo:"+x.jefe]||0)).jefe:null;st.trato=st.tratados=st.sinVer=st.espera=0;
}
const nivelTrato=st=>st.tratados<TRATO.min?0:st.trato>=TRATO.bien?1:st.trato<=TRATO.mal?-1:0;
// Las reglas del duelo según le caigas: un acierto, un intento o dos puntos de barra, a favor o en contra.
function reglasDe(jefe,nivel){
  const r=D.duelos.find(d=>d.jefe===jefe);
  if(!r||!nivel)return r;
  if(r.barra)return {...r,barra:r.barra+2*nivel};
  if(r.reinicia)return {...r,reinicia:r.reinicia+nivel};
  return {...r,aciertos:r.aciertos-nivel};
}

function cumple(st,s){
  // Lo que depende de algo que contestaste sale aunque esa persona no tocara en esta partida.
  if(!s.si.length&&st.ausentes.includes(s.quien))return false;
  return s.rango<=st.rango&&!(s.unaVez&&st.usos[s.id])&&s.si.every(c=>
    SEMANA.includes(c)?c===diaSemana(st):c[0]==="!"?!st.recuerdos.includes(c.slice(1)):st.recuerdos.includes(c));
}

// Puede salir sin que nada la haya traído: ni es parte de una historia ni está ya apuntada.
const suelta=(st,s)=>(!s.clase||s.clase==="detalle")&&!st.agenda.some(a=>a.id===s.id)&&cumple(st,s);

// Primero lo que menos ha salido, y repartiendo entre quienes escriben para que nadie acapare.
function sortea(st){
  const posibles=Object.values(D.situaciones).filter(s=>suelta(st,s)&&!st.ultimas.includes(s.id));
  const delPasado=posibles.filter(s=>s.unaVez&&s.si.some(c=>st.recuerdos.includes(c)));
  if(delPasado.length&&Math.random()<VUELVE)return azar(menosVistas(st,delPasado));
  const usos=s=>st.usos[s.id]||0;
  const nuevas=posibles.filter(s=>!usos(s)&&s.quien!==st.ultimoJefe),alto=Math.max(0,...nuevas.map(s=>s.rango));
  if(alto&&Math.random()<DEL_CARGO)return azar(menosVistas(st,nuevas.filter(s=>s.rango===alto)));
  const menos=Math.min(...posibles.map(usos));
  const porJefe={};
  for(const s of menosVistas(st,posibles.filter(s=>usos(s)===menos)))(porJefe[s.quien]=porJefe[s.quien]||[]).push(s);
  let quienes=Object.keys(porJefe);
  if(quienes.length>1)quienes=quienes.filter(q=>q!==st.ultimoJefe);
  // «Cualquiera» y el chat de grupo son muchos a la vez: pesan más.
  const peso=q=>q==="Cualquiera"?PESO_CUALQUIERA:D.personajes[q].grupo?PESO_GRUPO:1;
  return azar(porJefe[azar(quienes.flatMap(q=>Array(peso(q)).fill(q)))]);
}

// Lo siguiente que pasa: {tipo:"mensaje"|"dia", …}
function siguiente(st){
  if(st.duelo){
    const {rondas,ronda,reglas:{alterna}}=st.duelo;
    const s=D.situaciones[alterna&&st.recuerdos.includes(alterna.si)&&alterna.rondas[ronda]||rondas[ronda]];
    return mensaje(st,s,st.duelo.reglas.jefe,null);
  }
  // Lo seguro, y las continuaciones con condiciones, dejan de tocar si ya no cuadran (Dani se ha ido, o ya le has ascendido).
  st.agenda=st.agenda.filter(a=>{const s=D.situaciones[a.id];return !(a.segura||s.clase==="seguimiento"&&s.si.length)||cumple(st,s)});
  const toca=st.agenda.findIndex(a=>a.dia<st.dia||(a.dia===st.dia&&st.hoy>=a.tras));
  // Quien te examina se hace ver: un mensaje suyo pasa por delante de las historias que pueden esperar.
  if(st.tratados<ANTES&&st.sinVer>=CADA&&st.ultimoJefe!==st.examina&&st.hoy<POR_DIA&&!(toca>=0&&st.agenda[toca].seguido)){
    const suyas=Object.values(D.situaciones).filter(s=>s.quien===st.examina&&suelta(st,s)&&!st.usos[s.id]);
    if(suyas.length)return mensaje(st,azar(menosVistas(st,suyas)),st.examina,null);
  }
  // Lo que sigue a la respuesta anterior va antes que el fin del día.
  if(st.hoy>=POR_DIA&&!(toca>=0&&st.agenda[toca].seguido))return finDelDia(st);
  if(toca>=0){const [a]=st.agenda.splice(toca,1);const s=D.situaciones[a.id];return mensaje(st,s,s.quien==="Cualquiera"?a.quien:s.quien,a.dicho)}
  const s=sortea(st);
  const jefes=D.jefes.filter(j=>j!==st.ultimoJefe);
  return mensaje(st,s,s.quien==="Cualquiera"?azar(menosVistas(st,jefes,j=>st.vistas[clave(s,j)]||0)):s.quien,null);
}

// Cuatro respuestas al azar; las marcadas con «Siempre» no faltan nunca y las de «Solo si» hay que saberlas.
const cuatro=(st,todas)=>{
  const rs=todas.filter(r=>!r.soloSi||st.recuerdos.includes(r.soloSi));
  return baraja([...rs.filter(r=>r.siempre),...baraja(rs.filter(r=>!r.siempre))].slice(0,4));
};

// Irene cita lo que has dicho de verdad: «{cuando}, a {a}: «{borde}»».
function cita(st,t){
  const m=t.match(/\{(borde|pelota)\}/);if(!m)return t;
  const d=azar(st.dichos.filter(d=>d.tipo.toLowerCase()===m[1]));
  return contrae(t.replace("{cuando}",`El día ${d.dia}`).replace("{a}",d.a)).replace(m[0],d.texto.replace(/\.$/,""));
}

function mensaje(st,s,quien,dicho){
  st.usos[s.id]=(st.usos[s.id]||0)+1;
  const visto=clave(s,quien);st.vistas[visto]=(st.vistas[visto]||0)+1;
  if(!s.clase){st.ultimas.push(s.id);if(st.ultimas.length>8)st.ultimas.shift()}
  st.ultimoJefe=quien;
  if(D.sospechosos.some(x=>x.nombre===quien)&&!st.caso.conocidos.includes(quien))st.caso.conocidos.push(quien);
  const {luego,rol,alias,grupo}=D.personajes[quien],ya=luego&&st.recuerdos.includes(luego.si)?luego:null;
  const rs=s.clase==="acusa"?acusados(st,s.respuestas):cuatro(st,s.respuestas);
  const msg={tipo:"mensaje",id:s.id,clase:s.clase,quien,grupo,nombre:alias&&!st.recuerdos.includes(alias.si)?alias.nombre:ya?.nombre||quien,rol:ya?ya.rol:rol,texto:cita(st,azar((s.versiones?.[quien]||s.variantes).filter(t=>t!==dicho))),
    opciones:rs.map(r=>repite(st,r)?{...valora(r,quien),m:-1,p:0,total:-1,reaccion:"😐",replica:st.duelo.reglas.repetida}:valora(r,quien)),
    segundos:st.duelo?st.duelo.reglas.segundos:0};
  if(st.recuerdos.includes("boti_activo")&&!st.boti&&!s.clase&&quien!=="Boti"&&Math.random()<.5)contestaBoti(st,msg);
  return msg;
}

// Una vez por partida, Boti contesta por ti. Nunca con algo que te cueste un aviso o la partida.
function contestaBoti(st,msg){
  const puede=msg.opciones.filter(r=>!r.aviso&&!r.final&&r.texto[0]!=="("&&r.total>-PACIENCIA[st.rango]);
  if(!puede.length)return;
  st.boti=true;msg.boti=azar(puede);
  const luego=Object.values(D.situaciones).find(s=>s.clase==="boti");
  st.agenda.push({id:luego.id,dia:st.dia,tras:0,seguido:true});
}

// En el duelo de Victoria cada palabra vacía solo vale una vez.
const palabra=(st,r)=>st.duelo&&st.duelo.reglas.palabras.find(p=>r.texto.toLowerCase().includes(p));
// Y a Gorka y a Patricia solo les cuela un halago: el peloteo sin nada de mérito, a partir del segundo, es un fallo.
const halago=r=>r.m<=0&&r.p>0;
const repite=(st,r)=>{
  const p=palabra(st,r),d=st.duelo;
  return !!p&&d.dichas.includes(p)||!!d&&d.reglas.peloteos>0&&halago(r)&&d.halagos>=d.reglas.peloteos;
};

// Lo que vale una respuesta para quien la recibe.
function valora(r,quien){
  const per=D.personajes[quien],v={...r,...(r.jefes[quien]||{})};
  let m=v.m*per.xm,p=v.p*per.xp;
  // Ante RR. HH. o delante de todo el grupo, ser borde cuesta el doble.
  if((quien==="Marta"||per.grupo)&&r.tipo==="Borde"){if(m<0)m*=2;if(p<0)p*=2}
  const reaccion=per.reacciona||!v.reaccion||v.reaccion==="—"?v.reaccion:"Visto";
  return {texto:v.texto,tipo:r.tipo,m,p,total:m+p,energia:v.p,reaccion,replica:v.replica==="—"?"":v.replica,
    lleva:r.lleva,recuerda:r.recuerda,aviso:v.aviso,quita:r.quita,final:r.final};
}

// Aplica la respuesta (null si se ha acabado el tiempo en un duelo) y devuelve lo que ocurre.
function responde(st,msg,r){
  const hechos=[];
  if(st.duelo){if(r){recuerda(st,r.recuerda);apunta(st,msg,r);const p=palabra(st,r);if(p)st.duelo.dichas.push(p);if(halago(r))st.duelo.halagos++;st.enDuelos=(st.enDuelos||0)+1}respondeDuelo(st,msg,r,hechos);return hechos}
  if(!msg.boti)(st.saldo=st.saldo||{})[msg.quien]=(st.saldo[msg.quien]||0)+Math.sign(r.total);
  st.m+=r.m;st.p+=r.p;st.hoyM+=r.m;st.hoyP+=r.p;st.mensajes++;st.hoy++;
  st.tipos[r.tipo]=(st.tipos[r.tipo]||0)+1;
  if(msg.quien===st.examina){
    const top=Math.max(...msg.opciones.map(o=>o.total));
    st.tratados++;st.sinVer=0;st.trato+=r.total>0&&r.total>=top-.5?1:r.total<=0?-1:0;
  }else st.sinVer++;
  // Lo que va entre paréntesis se hace, no se dice. Y lo de Boti no lo has dicho tú.
  const dicho=r.texto[0]!=="("&&!msg.boti;
  if(dicho&&(!st.peor||r.total<st.peor.total))st.peor=frase(msg,r);
  recuerda(st,r.recuerda);
  anotaCaso(st,msg,r,hechos);
  // Lo que se dice se queda dicho.
  if((r.tipo==="Borde"||r.tipo==="Pelota")&&dicho&&msg.quien!=="Irene"){
    st.dichos.push({tipo:r.tipo,texto:r.texto,a:deQuien(msg.nombre||msg.quien),dia:st.dia});
    recuerda(st,["fue_"+r.tipo.toLowerCase()]);
  }
  apunta(st,msg,r);
  if(r.final){acaba(st,r.final,hechos);return hechos}
  if(r.quita)quitaAviso(st,hechos);
  if(r.aviso||r.total<=-PACIENCIA[st.rango]){aviso(st,msg.quien,msg.quien==="Marta"?"marta":"respuesta",hechos,msg.nombre);if(st.fin)return hechos}
  mueve(st,r.total>=3?2:r.total>0?1:r.total<0?-1:0,hechos);
  return hechos;
}

const frase=(msg,r)=>({total:r.total,texto:r.texto,quien:deQuien(msg.nombre||msg.quien)});

function recuerda(st,que){for(const f of que)if(!st.recuerdos.includes(f))st.recuerdos.push(f)}

// Deja apuntado lo que vendrá después de esta respuesta.
function apunta(st,msg,r){
  if(!r.lleva)return;
  // A veces depende de cómo trataste a esa persona.
  const {id,dias}=r.lleva.si&&st.recuerdos.includes(r.lleva.si)?r.lleva.otra:r.lleva;
  // Una promesa hecha en un duelo solo se cobra una vez, aunque se repita el duelo.
  if(st.duelo&&(st.usos[id]||st.agenda.some(a=>a.id===id)))return;
  st.agenda.push({id,quien:msg.quien,dia:st.dia+dias,tras:dias?Math.floor(Math.random()*5):0,seguido:!dias,dicho:r.replica});
}

function mueve(st,delta,hechos){
  const alto=ESCALONES[st.rango];
  if(delta<0&&st.escalon>0){st.escalon--;hechos.push({tipo:"baja"})}
  if(delta<=0)return;
  const llega=st.escalon<alto;
  st.escalon=Math.min(alto,st.escalon+delta);
  if(st.escalon<alto)return;
  const {m,p}=NECESITA(st.rango),faltaM=st.m<m,faltaP=st.p<p;
  // Lo que falta se dice al llegar al rellano, no en cada mensaje.
  if(faltaM||faltaP){if(llega)hechos.push({tipo:"rellano",falta:faltaM&&faltaP?"todo":faltaM?"merito":"peloteo"});return}
  if(!st.examina)return asciende(st,hechos);
  if(st.mensajes<st.espera)return;
  const nivel=nivelTrato(st),reglas=reglasDe(st.examina,nivel);
  st.duelo={reglas,nivel,rondas:reglas.rondas,ronda:0,aciertos:0,barra:reglas.barra,dichas:[],halagos:0,marcas:[],intento:1};
  const d="duelo:"+reglas.jefe;st.vistas[d]=(st.vistas[d]||0)+1;
  hechos.push({tipo:"duelo",quien:reglas.jefe,para:reglas.para,previa:(nivel>0?reglas.bien:nivel<0?reglas.mal:"")||"",texto:reglas.entrada,rondas:reglas.rondas.length,aciertos:reglas.aciertos,barra:reglas.barra,reinicia:reglas.reinicia});
}

function respondeDuelo(st,msg,r,hechos){
  const d=st.duelo;let gana;
  // La peor respuesta del duelo se guarda por si es la que te echa.
  const falla=r&&(d.reglas.barra?r.energia<0:r.total<=0),mide=x=>d.reglas.barra?x.energia:x.total;
  if(falla&&(!d.peor||mide(r)<d.peor.mide))d.peor={...frase(msg,r),mide:mide(r),duelo:true};
  if(d.reglas.barra){
    // Tu respuesta sube o baja la barra y luego cae sola. Si se vacía, se acabó.
    const sube=Math.max(0,Math.min(TOPE_BARRA,d.barra+(r?r.energia:0)));
    d.barra=Math.max(0,sube-d.reglas.cae[d.ronda++]);
    hechos.push({tipo:"barra",sube,barra:d.barra,ronda:d.ronda,rondas:d.rondas.length});
    if(d.barra>0&&d.ronda<d.rondas.length)return;
    gana=d.barra>0;
  }else{
    const bien=!!r&&r.total>0;
    d.ronda++;if(bien)d.aciertos++;d.marcas.push(bien);
    hechos.push({tipo:"ronda",marcas:[...d.marcas]});
    // Con don Fernando, un fallo es volver a empezar, y no hay intentos infinitos.
    if(!bien&&d.reglas.reinicia){
      if(d.intento<d.reglas.reinicia){d.intento++;d.ronda=d.aciertos=0;d.marcas=[];hechos.push({tipo:"reinicio",intento:d.intento,de:d.reglas.reinicia});return}
    }else if(d.ronda<d.rondas.length)return;
    gana=d.aciertos>=d.reglas.aciertos;
  }
  st.duelo=null;
  hechos.push({tipo:"finDuelo",gana,quien:d.reglas.jefe,para:d.reglas.para,aciertos:d.aciertos,rondas:d.rondas.length,barra:!!d.reglas.barra,intento:d.reglas.reinicia?d.intento:0,texto:gana?d.reglas.victoria:d.reglas.derrota});
  if(gana)return asciende(st,hechos);
  st.escalon-=2;
  st.espera=st.mensajes+RESPIRO;
  aviso(st,d.reglas.jefe,"duelo",hechos);
  if(st.fin&&d.peor)st.peor=d.peor;
  if(!st.fin)hechos.push({tipo:"respiro",quien:d.reglas.jefe});
}

function asciende(st,hechos){
  st.rango++;st.escalon=0;
  st.recuerdos.push("soy_"+D.rangos[st.rango].toLowerCase());
  hechos.push({tipo:"ascenso",rango:st.rango});
  if(!ESCALONES[st.rango]){
    // Ya eres CEO: queda un último mensaje, el que mejor cuadre con lo que hiciste, y con él se acaba.
    const [s]=Object.values(D.situaciones).filter(s=>s.clase==="epilogo"&&cumple(st,s)).sort((a,b)=>b.si.length-a.si.length);
    st.agenda=[{id:s.id,dia:st.dia,tras:0,seguido:true}];
    return;
  }
  for(const {id,dias,tras} of SEGURAS[st.rango]||[])st.agenda.push({id,dia:st.dia+dias,tras:dias?tras:st.hoy+tras,segura:true});
  quitaAviso(st,hechos);
  examinador(st);
  if(st.examina)hechos.push({tipo:"examinador",quien:st.examina});
}

function quitaAviso(st,hechos){if(st.avisos>0){st.avisos--;hechos.push({tipo:"quitaAviso",avisos:st.avisos})}}

// Cómo se nombra a alguien dentro de una frase: «el repartidor», «la de la limpieza», «todo el grupo».
const COMUNES={"Repartidor":"el repartidor","Becario nuevo":"el becario nuevo","Técnico":"el técnico","Candidato":"el candidato",
  "Recién llegado":"el recién llegado","Señor Olmedo":"el señor Olmedo","El de la máquina":"el de la máquina","La de la limpieza":"la de la limpieza"};
const deQuien=n=>D.personajes[n]?.grupo?"todo el grupo":COMUNES[n]||n;
const contrae=t=>t.replace(/\ba el /g,"al ").replace(/\bde el /g,"del ");
// Pone el nombre en el texto, con mayúscula si empieza la frase.
const conNombre=(t,n)=>contrae(t.replace(/(^|\. )\{jefe\}/,(_,a)=>a+n[0].toUpperCase()+n.slice(1)).replace("{jefe}",n));
function aviso(st,quien,motivo,hechos,nombre=quien){
  st.avisos++;
  hechos.push({tipo:"aviso",avisos:st.avisos,texto:quien?conNombre(azar(D.avisos[motivo]),deQuien(nombre)):azar(D.avisos[motivo])});
  if(st.avisos<MAX_AVISOS)return;
  acaba(st,carta(st,quien,motivo),hechos);
}

// Qué carta de despido te toca.
function carta(st,quien,motivo){
  const n=t=>st.tipos[t]||0,suya=q=>Object.keys(D.finales).find(id=>D.finales[id].clase==="despido"&&D.finales[id].jefe===q);
  // Si lo que más has hecho es no mojarte, nadie recuerda tu nombre.
  if(["Profesional","Mixto","Pelota","Borde"].every(t=>n("Neutro")>n(t)))return "d_gris";
  // Si te echa un duelo, firma tu examinador o alguien que te tenga manía: antes, quien aún no te haya despedido.
  if(motivo==="duelo"){
    const mania=Object.keys(st.saldo||{}).filter(q=>q!==quien&&st.saldo[q]<=MANIA&&suya(q));
    quien=azar(menosVistas(st,[quien,...mania],q=>st.vistas["fin:"+suya(q)]||0));
  }
  return quien&&suya(quien)||(n("Borde")>=n("Pelota")?"d_borde":"d_pelota");
}

function acaba(st,id,hechos){
  // Como CEO, el final depende de cómo has contestado más veces, y el último mensaje le pone la coda.
  const coda=D.finales[id].clase==="coda"?" "+D.finales[id].texto:"";
  if(coda)id=(st.tipos.Pelota||0)>(st.tipos.Profesional||0)?"pelota":"currante";
  const cuentan=D.memoria.filter(f=>st.recuerdos.includes(f.si)).slice(0,SE_CUENTAN).map(f=>f.texto);
  st.vistas["fin:"+id]=(st.vistas["fin:"+id]||0)+1;
  st.fin=id;hechos.push({tipo:"fin",id,...D.finales[id],texto:D.finales[id].texto+coda,cuentan});
}

function finDelDia(st){
  const m=st.hoyM,p=st.hoyP,hechos=[];let etiqueta;
  if(m<0&&p<0)etiqueta="Bajo sospecha";
  else if(Math.min(m,p)>=REDONDO[st.rango])etiqueta="Lo tiene todo controlado";
  else if(m+p<=0)etiqueta="Uno más de la oficina";
  else if(p>Math.max(1,m)*2)etiqueta="El que siempre dice que sí";
  else if(m>Math.max(1,p)*2)etiqueta="El currante invisible";
  else etiqueta="Va haciéndose un hueco";
  const res={tipo:"dia",dia:st.dia,semana:diaSemana(st),etiqueta,m,p,hechos};
  if(etiqueta==="Bajo sospecha")aviso(st,null,"dia",hechos);
  if(Math.min(m,p)>=BUEN_DIA)quitaAviso(st,hechos);
  if(!st.fin&&st.dia>=DIA_INVISIBLE)acaba(st,"invisible",hechos);
  if(!st.fin)st.dia++;   // si se acaba hoy, no hay día siguiente
  st.hoy=0;st.hoyM=0;st.hoyP=0;
  return res;
}

// La partida a medias, para guardarla: del duelo se guarda el jefe, no sus reglas.
const congela=st=>({...st,duelo:st.duelo&&{...st.duelo,reglas:st.duelo.reglas.jefe,rondas:undefined}});
// Devuelve la partida, o null si lo guardado no vale.
function restaura(g){
  if(!g||!D.rangos[g.rango]||![g.agenda,g.recuerdos,g.ultimas,g.dichos,g.ausentes].every(Array.isArray))return null;
  const hay=id=>!!D.situaciones[id];
  let duelo=null;
  if(g.duelo){
    const reglas=reglasDe(g.duelo.reglas,g.duelo.nivel);
    if(!reglas||!reglas.rondas.every(hay))return null;
    // Un duelo guardado antes de la 0.21 no trae qué rondas acertaste, solo cuántas.
    const marcas=Array.from({length:g.duelo.ronda},(_,i)=>i<g.duelo.aciertos);
    duelo={halagos:0,marcas,...g.duelo,reglas,rondas:reglas.rondas};
  }
  const st={vistas:{},...g,duelo,agenda:g.agenda.filter(a=>hay(a.id)),caso:limpiaCaso(g.caso)||nuevoCaso(null)};
  if(st.examina===undefined)examinador(st);   // partida guardada con la 0.11
  return st;
}

return {D,ESCALONES,NECESITA,MAX_AVISOS,TOPE_BARRA,PISTAS,contrae,temaPista,nivelTrato,nuevaPartida,siguiente,responde,diaSemana,limpiaCaso,congela,restaura};
})();
if(typeof module!=="undefined")module.exports=Motor;
