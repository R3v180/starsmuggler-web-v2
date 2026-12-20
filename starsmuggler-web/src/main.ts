/* ============================================================
   StarSmuggler Web — Arranque
   ============================================================ */
import { Game } from './game';
import { audio } from './audio';

async function main() {
  const juego = new Game();
  ;(window as unknown as { __game: Game }).__game = juego;
  ;(window as unknown as { __audio: typeof audio }).__audio = audio;
  await juego.init();

  // el contexto de audio necesita un gesto del usuario
  const activarAudio = async () => {
    await audio.init();
    audio.reanudar();
    audio.musica('menu');
    const est = audio.estado();
    console.info(`[audio] activado al primer gesto: ctx=${est.ctxState} · buffers=${est.buffers} · voces=${est.voces}`);
    window.removeEventListener('pointerdown', activarAudio);
    window.removeEventListener('keydown', activarAudio);
  };
  window.addEventListener('pointerdown', activarAudio);
  window.addEventListener('keydown', activarAudio);

  juego.menuPrincipal();

  // quitar pantalla de carga
  const loading = document.getElementById('loading')!;
  const fill = document.getElementById('loading-fill')!;
  fill.style.width = '100%';
  setTimeout(() => {
    loading.style.transition = 'opacity .6s';
    loading.style.opacity = '0';
    setTimeout(() => loading.remove(), 700);
  }, 350);
}

main().catch((err) => {
  console.error(err);
  const loading = document.getElementById('loading-txt');
  if (loading) loading.textContent = 'Error al iniciar: ' + err.message;
});
