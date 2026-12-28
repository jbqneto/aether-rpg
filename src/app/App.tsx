import { useEffect, useMemo, useRef, useState } from 'react';
import { InputBuffer } from '../game/application/input';
import { DesktopInputStrategy } from '../game/adapters/DesktopInputStrategy';
import { MobileInputStrategy } from '../game/adapters/MobileInputStrategy';
import { createGame } from '../game/game';
import { names } from '../game/content/world';
import { MobileControls } from '../ui/MobileControls';
import { useDevice } from './useDevice';
import { useSessionStore } from './sessionStore';

function shellElement(host: HTMLDivElement | null): HTMLElement { return host?.parentElement ?? document.documentElement; }

export function App() {
  const host = useRef<HTMLDivElement>(null);
  const input = useMemo(() => new InputBuffer(), []);
  const desktop = useMemo(() => new DesktopInputStrategy(input), [input]);
  const mobile = useMemo(() => new MobileInputStrategy(input), [input]);
  const device = useDevice();
  const [fullscreen, setFullscreen] = useState(false);
  const fullscreenAvailable = typeof document !== 'undefined' &&
    (!!document.documentElement.requestFullscreen || !!(document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }).webkitRequestFullscreen) &&
    (!!document.exitFullscreen || !!(document as Document & { webkitExitFullscreen?: () => void }).webkitExitFullscreen);
  const blocked = device.mobile && device.portrait;
  const { x, y, started, hud } = useSessionStore();
  const dialog = hud?.dialogue;

  useEffect(() => {
    if (!host.current) return;
    const parent = host.current;
    const shell = parent.parentElement!;
    const viewport = window.visualViewport;
    function fitShell() {
      shell.style.width = Math.round(viewport?.width ?? window.innerWidth) + 'px';
      shell.style.height = Math.round(viewport?.height ?? window.innerHeight) + 'px';
    }
    fitShell();
    const game = createGame(parent, input, {
      publish: (value) => useSessionStore.getState().publish(value)
    });
    let frame = 0;
    function resize() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        fitShell();
        if (game.isBooted) game.scale.setParentSize(parent.clientWidth, parent.clientHeight);
      });
    }
    const syncFullscreen = () => {
      setFullscreen(!!(document.fullscreenElement || (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement));
      resize();
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    viewport?.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      viewport?.removeEventListener('resize', resize);
      game.destroy(true);
      input.reset();
    };
  }, [input]);

  useEffect(() => {
    input.reset();
    input.setEnabled(!blocked);
    if (blocked) return;
    if (dialog) {
      function reply(e: KeyboardEvent) {
        if (e.repeat) return;
        if (e.code === 'Escape') input.reply('no');
        if (e.code === 'KeyE') input.reply('yes');
      }
      window.addEventListener('keydown', reply);
      return () => window.removeEventListener('keydown', reply);
    }
    const strategy = device.mobile ? mobile : desktop;
    strategy.activate();
    return () => strategy.deactivate();
  }, [device.mobile, desktop, mobile, input, blocked, dialog]);

  return (
    <main className="game-shell">
      <div className="game-canvas" ref={host} data-testid="game-host" />
      {!blocked && fullscreenAvailable && <button className="fullscreen-button" aria-label={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'} onClick={() => {
        if (fullscreen) { if (document.exitFullscreen) document.exitFullscreen(); else (document as Document & { webkitExitFullscreen?: () => void }).webkitExitFullscreen?.(); }
        else { const el = shellElement(host.current); if (el.requestFullscreen) el.requestFullscreen(); else (el as HTMLElement & { webkitRequestFullscreen?: () => void }).webkitRequestFullscreen?.(); }
      }}>{fullscreen ? 'Sair' : 'Tela cheia'}</button>}
      {blocked ? (
        <section className="orientation-overlay" role="status" data-testid="orientation-overlay">
          <div className="rotate-symbol" aria-hidden="true">
            ↻
          </div>
          <h1>Vire o celular</h1>
          <p>Jogue com o aparelho na horizontal.</p>
        </section>
      ) : (
        <>
          <span className="coordinates" data-testid="coordinates">
            {started ? x + ', ' + y : 'Carregando…'}
          </span>
          {hud && (
            <header className="game-header">
              <section className="stats">
                <strong>Aventureiro · Nv. {hud.level}</strong>
                <label>
                  Vida <progress max={100} value={hud.hp} /> {hud.hp}
                </label>
                <label>
                  {hud.guard ? 'Guarda' : 'Vigor'} <progress max={100} value={hud.stamina} />{' '}
                  {hud.stamina}
                </label>
                <label>
                  XP <progress max={hud.next || 1} value={hud.next ? hud.xp : 1} />{' '}
                  {hud.next ? hud.xp + '/' + hud.next : 'Máx.'}
                </label>
              </section>
              <section className="tracker">
                <strong>{names[hud.area]}</strong>
                <span>{hud.objective}</span>
                <div>
                  {hud.coins} moedas ·{' '}
                  <button
                    disabled={!!dialog || !hud.potions || hud.hp >= 100 || !hud.hp}
                    onClick={(e) => {
                      input.drink();
                      e.currentTarget.blur();
                    }}
                  >
                    Tônico ×{hud.potions}
                    {!device.mobile && ' [H]'}
                  </button>
                </div>
                {hud.warning && <span role="alert">{hud.warning}</span>}
              </section>
            </header>
          )}
          {dialog ? (
            <div className="veil">
              <section role="dialog" aria-modal="true" aria-label={dialog.speaker}>
                <strong>{dialog.speaker}</strong>
                <p>{dialog.text}</p>
                <button autoFocus onClick={() => input.reply('yes')}>
                  {dialog.confirm}
                </button>
                {dialog.cancel && <button onClick={() => input.reply('no')}>Agora não</button>}
              </section>
            </div>
          ) : (
            <>
              {(hud?.prompt || hud?.notice) && (
                <div className="prompt" role="status">
                  {hud.prompt ? (device.mobile ? 'Interagir' : 'E') + ' · ' + hud.prompt : hud.notice}
                </div>
              )}
              {device.mobile ? (
                <MobileControls strategy={mobile} />
              ) : (
                <footer className="control-hint">
                  WASD / setas · Mover　 E · Interagir　 Espaço · Atacar　 Shift · Defender
                </footer>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
