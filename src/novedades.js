// Lo que cambia en cada versión: lo ve quien juega al abrir una nueva.
// «+ » añadido, «~ » cambiado, «- » quitado; [] si no hay nada que contar. Al cerrar una versión se cambian VERSION, su
// entrada aquí, version.json, los ?v= y el pie de index.html y la de app-android (lo comprueba app-android/copiar-web.mjs).
// Usa la pieza común avisos-version.js, copia exacta de Vault_Proyectos/Comun/ (no se edita aquí). Va antes que game.js:
// tiene que mirar si ya se había jugado antes de que el juego guarde nada.
{
const VERSION="0.23";
const NOVEDADES={
  "0.23":[
    "+ Al abrir una versión nueva, aquí verás lo que ha cambiado.",
    "+ La app se actualiza desde Google Play: si hay una versión nueva, te la pide al abrir.",
    "+ Página de Privacidad, al final, junto a la versión."
  ]
};
AvisosVersion.iniciar({
  app:"yes-boss",nombre:"Yes, boss?",version:VERSION,novedades:NOVEDADES,
  usuarioPrevio:()=>["yesboss_partida","yesboss_finales","yesboss_yogur","yesboss_vistas"].some(k=>localStorage.getItem(k)),
  // A mitad de un duelo no se tapa el chat (hay reloj): se espera a que acabe.
  cuando:()=>new Promise(ok=>{const mira=()=>document.getElementById("reu").hidden?ok():setTimeout(mira,500);mira()})
});
}
