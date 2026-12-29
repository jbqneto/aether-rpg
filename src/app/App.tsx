import { useEffect, useMemo, useRef, useState } from 'react';
import { InputBuffer } from '../game/application/input';
import { DesktopInputStrategy } from '../game/adapters/DesktopInputStrategy';
import { MobileInputStrategy } from '../game/adapters/MobileInputStrategy';
import { createGame } from '../game/game';
import { names } from '../game/content/world';
import { MobileControls } from '../ui/MobileControls';
import { art } from '../ui/art';
import { secondTap } from '../ui/tap';
import { useDevice } from './useDevice';
import { useSessionStore } from './sessionStore';

function shellElement(host: HTMLDivElement | null): HTMLElement { return host?.parentElement ?? document.documentElement; }

const portraits: Record<string, string> = { Maela: 'maela', Tomas: 'tomas', Iren: 'iren' };
const interactKey = ['interact', 'Interagir', 'E'] as const;
const guardKey = ['defend', 'Defender', 'Shift'] as const;
const attackKey = ['attack', 'Atacar', 'Espaço'] as const;

function Bar({ kind, label, value, max, text }: {
  kind: string; label: string; value: number; max: number; text?: string;
}) {
  return (
    <div className={'bar ' + kind} role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemax={max}>
      <i style={{ width: Math.min(100, (100 * value) / max) + '%' }} />
      <span>
        {label} <b>{text ?? value + '/' + max}</b>
      </span>
    </div>
  );
}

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
  const action = hud?.action ?? 'none';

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
    <main className="game-shell" onContextMenu={(e) => e.preventDefault()}>
      <div className="game-canvas" ref={host} data-testid="game-host" />
      {!blocked && fullscreenAvailable && <button className="fullscreen-button" aria-label={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'} onClick={() => {
        if (fullscreen) { if (document.exitFullscreen) document.exitFullscreen(); else (document as Document & { webkitExitFullscreen?: () => void }).webkitExitFullscreen?.(); }
        else { const el = shellElement(host.current); if (el.requestFullscreen) el.requestFullscreen(); else (el as HTMLElement & { webkitRequestFullscreen?: () => void }).webkitRequestFullscreen?.(); }
      }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={fullscreen ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6' : 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6'} /></svg></button>}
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
              <section className="stats" aria-label="Aventureiro">
                <div className="portrait">
                  <img src={art('hero')} alt="" />
                  <b>Nv. {hud.level}</b>
                </div>
                <div className="bars">
                  <Bar kind="hp" label="Vida" value={hud.hp} max={100} />
                  <Bar kind="vigor" label={hud.guard ? 'Guarda' : 'Vigor'} value={hud.stamina} max={100} />
                  <Bar kind="xp" label="XP" value={hud.next ? hud.xp : 1} max={hud.next || 1}
                    text={hud.next ? hud.xp + '/' + hud.next : 'Máx.'} />
                </div>
                <div className="purse">
                  <span className="coins">{hud.coins}<span className="sr"> moedas</span></span>
                  <button
                    className="tonic"
                    disabled={!!dialog || !hud.potions || hud.hp >= 100 || !hud.hp}
                    onPointerUp={secondTap(() => input.drink())}
                    onClick={(e) => {
                      input.drink();
                      e.currentTarget.blur();
                    }}
                  >
                    <img src={art('tonic', 'svg')} alt="" />
                    <span className="sr">Tônico </span>
                    <b>×{hud.potions}</b>
                    {!device.mobile && <kbd aria-hidden="true">H</kbd>}
                  </button>
                </div>
              </section>
              <section className="tracker">
                <strong>{names[hud.area]}</strong>
                <span>
                  {hud.quest && <small>{hud.quest}</small>}
                  {hud.objective}
                </span>
                {hud.warning && <span role="alert">{hud.warning}</span>}
              </section>
            </header>
          )}
          {dialog ? (
            <div className="veil">
              <section role="dialog" aria-modal="true" aria-label={dialog.speaker}>
                {portraits[dialog.speaker] && <img src={art(portraits[dialog.speaker]!)} alt="" />}
                <strong>{dialog.speaker}</strong>
                <p>{dialog.text}</p>
                <button autoFocus onClick={() => input.reply('yes')}>
                  {dialog.confirm}
                  {!device.mobile && <kbd aria-hidden="true">E</kbd>}
                </button>
                {dialog.cancel && (
                  <button onClick={() => input.reply('no')}>
                    Agora não
                    {!device.mobile && <kbd aria-hidden="true">Esc</kbd>}
                  </button>
                )}
              </section>
            </div>
          ) : (
            <>
              {(hud?.prompt || hud?.notice) && (
                <div className="prompt" role="status">
                  {hud.prompt ? (
                    <>
                      {action === 'interact' &&
                        (device.mobile ? <img src={art('interact')} alt="" /> : <kbd>E</kbd>)}
                      {hud.prompt}
                    </>
                  ) : (
                    hud.notice
                  )}
                </div>
              )}
              {device.mobile ? (
                <MobileControls strategy={mobile} action={action} />
              ) : (
                <>
                  <footer className="control-hint">WASD ou setas para andar</footer>
                  <div className="hotkeys">
                    {(action === 'interact' ? [guardKey, interactKey] : [guardKey, attackKey]).map(([icon, label, key]) => (
                      <span key={icon} className={action === 'none' && icon === 'attack' ? 'off' : ''}>
                        <img src={art(icon)} alt={label} title={label} />
                        <kbd>{key}</kbd>
                      </span>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
