{
const RANKS=[["Becario",5],["Junior",6],["Senior",7],["Responsable",8],["Director",9],["CEO",0]];
const NEED=r=>[4+3*r,3+3*r];
const TURNS_PER_DAY=8;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ini=n=>n.split(" ").map(w=>w[0]).join("").slice(0,2);
const fmt=x=>(Math.round(x*10)/10).toString().replace(".",",");
let st,dev=false,busy=false;
function fresh(){st={rank:0,step:0,m:0,p:0,turn:0,today:0,day:1,dm:0,dp:0,recent:[],queue:null,over:false}}
// Como setTimeout, pero no hace nada si entretanto ha empezado otra partida.
function later(fn,ms){const game=st;setTimeout(()=>{if(st===game)fn()},ms)}
function avatar(n){const c=(P[n]||[])[3]||"var(--acc)";return `<div class="av" style="background:${c}">${esc(ini(n))}</div>`}
function scroll(){const f=$("feed");f.scrollTop=f.scrollHeight}
function add(html){const f=$("feed");f.insertAdjacentHTML("beforeend",html);while(f.children.length>60)f.firstElementChild.remove();scroll();return f.lastElementChild}
function sys(t,cls=""){add(`<div class="sys ${cls}">${esc(t)}</div>`)}
function head(n){$("hav").outerHTML=avatar(n).replace('class="av"','class="av" id="hav"');$("hname").textContent=n;$("hrole").textContent=(P[n]||[""])[0]}
function drawSide(){
  const [name,steps]=RANKS[st.rank];
  $("rank").textContent=name;
  const s=$("stairs");
  if(!steps){s.innerHTML=`<div class="st done" style="height:100%"><div class="me"></div></div>`}
  else{let h="";for(let i=0;i<=steps;i++){const cls=i===0||i<=st.step?"done":(i===steps?"land":"");h+=`<div class="st ${cls}" style="height:${8+92*i/steps}%">${i===st.step?'<div class="me"></div>':""}</div>`}s.innerHTML=h}
  $("ladder").innerHTML=RANKS.map((r,i)=>`<span class="${i===st.rank?"on":""}">${esc(r[0])}</span>`).join("");
  const [nm,np]=NEED(st.rank);
  $("mfi").style.width=Math.max(0,Math.min(100,st.m/nm*100))+"%";
  $("pfi").style.width=Math.max(0,Math.min(100,st.p/np*100))+"%";
  $("mtxt").textContent=dev?`${fmt(st.m)} / ${nm}`:"";
  $("ptxt").textContent=dev?`${fmt(st.p)} / ${np}`:"";
}
function pool(){
  const lvl=Math.min(st.rank,1);
  return S.filter(s=>!s[6]&&(lvl>=1||s[1]==="Becario")&&!st.recent.includes(s[0]));
}
function next(){
  // Si hay un seguimiento pendiente, el día acaba cuando se conteste.
  if(st.today>=TURNS_PER_DAY&&!st.queue)return endDay();
  let sit,who,said;
  if(st.queue){sit=S.find(s=>s[0]===st.queue.id);who=st.queue.who;said=st.queue.said;st.queue=null}
  else{let pl=pool();if(!pl.length){st.recent=[];pl=pool()}sit=rnd(pl);who=sit[2]==="Cualquiera"?rnd(JEFES):sit[2]}
  st.recent.push(sit[0]);if(st.recent.length>8)st.recent.shift();
  const txt=rnd(sit.slice(3,6).filter(t=>t!==said)); // sin repetir lo que acaba de decir
  head(who);
  $("typing").textContent=`${who} está escribiendo…`;
  later(()=>{
    $("typing").textContent="";
    add(`<div class="msg">${avatar(who)}<div><div class="who">${esc(who)}</div><div class="bub">${esc(txt)}</div></div></div>`);
    showOpts(sit,who);
  },600+Math.random()*500);
}
function showOpts(sit,who){
  const rs=R.filter(r=>r[0]===sit[0]);
  const pick=shuffle(rs).slice(0,4);
  const [ ,mM,mP]=P[who];
  $("opts").innerHTML=pick.map((r,i)=>{
    let d="";if(dev){const [m,p]=score(r,who);d=`<small>${esc(r[2])} · mérito ${fmt(m)} · peloteo ${fmt(p)}</small>`}
    return `<button data-i="${i}">${esc(r[1])}${d}</button>`}).join("");
  $("opts").querySelectorAll("button").forEach(b=>b.onclick=()=>choose(pick[+b.dataset.i],sit,who));
  busy=false;
}
function score(r,who){
  const [ ,mM,mP]=P[who];let m=r[3]*mM,p=r[4]*mP;
  if(who==="Marta"&&r[2]==="Borde"){if(m<0)m*=2;if(p<0)p*=2}
  return [m,p];
}
function reply(r,sit,who){
  if(sit[2]==="Cualquiera"){const k=RJ[sit[0]+"|"+r[1]];const i=JEFES.indexOf(who);if(k&&i>=0)return k[i]}
  return r[6];
}
function choose(r,sit,who){
  if(busy)return;busy=true;$("opts").innerHTML="";
  const silent=r[1].startsWith("(");
  const me=add(`<div class="msg me"><div class="av" style="background:#f2a93b">Tú</div><div><div class="bub">${silent?"<i>"+esc(r[1])+"</i>":esc(r[1])}</div></div></div>`);
  const [m,p]=score(r,who);
  st.m+=m;st.p+=p;st.dm+=m;st.dp+=p;st.turn++;st.today++;
  const tot=m+p;const delta=tot>=3?2:tot>0?1:tot<0?-1:0;
  later(()=>{
    const bub=me.querySelector(".bub");
    if(r[5]==="Visto")bub.insertAdjacentHTML("afterend",`<div class="seen">Visto</div>`);
    else if(r[5]&&r[5]!=="—")bub.insertAdjacentHTML("beforeend",`<span class="reac">${esc(r[5])}</span>`);
    if(dev)bub.insertAdjacentHTML("afterend",`<div class="dbg">${esc(r[2])} · mérito ${fmt(m)} · peloteo ${fmt(p)} · escalones ${delta>0?"+":""}${delta}</div>`);
    scroll();
  },500);
  const rep=reply(r,sit,who);
  later(()=>{
    if(rep&&rep!=="—"){
      $("typing").textContent=`${who} está escribiendo…`;
      later(()=>{$("typing").textContent="";add(`<div class="msg">${avatar(who)}<div><div class="who">${esc(who)}</div><div class="bub">${esc(rep)}</div></div></div>`);after()},700);
    }else after();
  },1100);
  function after(){
    move(delta);
    if(st.over)return;
    if(r[7])st.queue={id:r[7],who,said:rep};
    later(next,900);
  }
}
function move(delta){
  const steps=RANKS[st.rank][1];
  if(!steps)return;
  if(delta<0){if(st.step>0){st.step--;sys("Bajas un escalón","bad")}}
  else if(delta>0){
    st.step=Math.min(steps,st.step+delta);
    if(st.step>=steps){
      const [nm,np]=NEED(st.rank);
      if(st.m>=nm&&st.p>=np){st.rank++;st.step=0;sys(`¡Ascenso! Ahora eres ${RANKS[st.rank][0]}`,"up");if(!RANKS[st.rank][1])return win()}
      else if(st.m<nm&&st.p<np)sys("Estás en el rellano, pero aún no te ven preparado.");
      else if(st.m<nm)sys("Caes bien arriba… pero faltan resultados para ascender.");
      else sys("Trabajas mucho, pero nadie se fija en ti. Te falta hacerte ver.");
    }
  }
  drawSide();
}
function endDay(){
  st.today=0;
  const dm=st.dm,dp=st.dp;let tag;
  if(dm<0&&dp<0)tag="Bajo sospecha";
  else if(dm>=4&&dp>=4)tag="Lo tiene todo controlado";
  else if(dp>Math.max(1,dm)*2)tag="El que siempre dice que sí";
  else if(dm>Math.max(1,dp)*2)tag="El currante invisible";
  else if(dm<=0&&dp<=0)tag="Uno más de la oficina";
  else tag="Va haciéndose un hueco";
  const el=add(`<div class="day"><h3>Fin del día ${st.day}</h3><p>Hoy en la oficina te ven como…</p><div class="tag">${esc(tag)}</div>${dev?`<p>Día: mérito ${fmt(dm)} · peloteo ${fmt(dp)}</p>`:""}<button>Empezar el día ${st.day+1}</button></div>`);
  el.querySelector("button").onclick=e=>{e.target.disabled=true;st.day++;st.dm=0;st.dp=0;sys(`Día ${st.day}`);next()};
}
function win(){
  st.over=true;
  $("opts").innerHTML="";
  add(`<div class="day"><h3>Eres CEO</h3><p>Lo has conseguido en ${st.day} días y ${st.turn} mensajes.</p><div class="tag">Fin de la partida</div><button>Volver a empezar</button></div>`).querySelector("button").onclick=start;
  drawSide();
}
function start(){
  fresh();$("feed").innerHTML="";$("opts").innerHTML="";$("typing").textContent="";
  $("ppl").innerHTML=Object.keys(P).map(n=>`<span title="${esc(P[n][0])}">${esc(n)}</span>`).join("");
  sys("Día 1 · Te acabas de incorporar como becario");
  drawSide();next();
}
$("dev").onclick=()=>{dev=!dev;$("dev").setAttribute("aria-pressed",dev);drawSide()};
$("reset").onclick=start;
start();}
