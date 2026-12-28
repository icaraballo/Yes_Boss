// Lo propio de la app de Android. copiar-web.mjs lo mete en la copia; la web no lo lleva.
{
const {App, Share} = window.Capacitor?.Plugins || {};
// «Atrás» deja el juego como está, en segundo plano: un gesto sin querer no cierra nada.
App?.addListener('backButton', () => App.minimizeApp());
// Dentro de la app no existe navigator.share: se usa el de Android. Cancelar no es un error.
if (Share) navigator.share = ({text}) => Share.share({text}).catch(e => {
  throw /cancel/i.test(e?.message) ? new DOMException('cancelado', 'AbortError') : e;
});
}
