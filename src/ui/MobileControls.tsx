import { useRef, useState, useEffect } from 'react';
import type { PointerEvent } from 'react';
import { art } from './art';
import { secondTap } from './tap';
import type { Action } from '../game/application/session';
import type { MobileInputStrategy } from '../game/adapters/MobileInputStrategy';

const RADIUS = 40;

export function MobileControls({ strategy, action }: { strategy: MobileInputStrategy; action: Action }) {
  const pressed = useRef<Action>('none');
  const pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const guard = useRef<number | null>(null);
  useEffect(() => {
    function clear() {
      pointer.current = guard.current = null;
      setKnob({ x: 0, y: 0 });
      strategy.stop();
    }
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
    };
  }, [strategy]);
  function release(e: PointerEvent<HTMLButtonElement>) {
    if (guard.current !== e.pointerId) return;
    guard.current = null;
    strategy.defend(false);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - rect.left - rect.width / 2) / RADIUS;
    const dy = (event.clientY - rect.top - rect.height / 2) / RADIUS;
    const divisor = Math.max(1, Math.hypot(dx, dy));
    const direction = { x: dx / divisor, y: dy / divisor };
    strategy.move(direction);
    setKnob({ x: direction.x * RADIUS, y: direction.y * RADIUS });
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== null) return;
    event.preventDefault();
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    move(event);
  }

  function stop(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    strategy.move({ x: 0, y: 0 });
    setKnob({ x: 0, y: 0 });
  }

  return (
    <div className="mobile-controls" aria-label="Controles touch" data-testid="mobile-controls">
      <div
        className="joystick"
        role="group"
        aria-label="Joystick de movimento"
        data-testid="joystick"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
      >
        <span className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
      </div>
      <div className="actions">
        <button
          className="action-button"
          aria-label="Defender"
          onPointerDown={(e) => {
            if (guard.current !== null) return;
            guard.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            strategy.defend(true);
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onKeyDown={(e) => {
            if (e.key === ' ') strategy.defend(true);
          }}
          onKeyUp={() => strategy.defend(false)}
          onBlur={() => {
            if (guard.current === null) strategy.defend(false);
          }}
        >
          <img src={art('defend')} alt="" draggable={false} />
        </button>
        <button
          className="action-button primary"
          aria-label={action === 'interact' ? 'Interagir' : 'Atacar'}
          disabled={action === 'none'}
          onPointerDown={() => {
            pressed.current = action;
            if (action === 'attack') strategy.attack();
          }}
          onPointerUp={secondTap(() => {
            if (pressed.current === 'interact') strategy.action();
          })}
          onClick={(e) => {
            // O botão pode trocar de função com o dedo apoiado: vale a função do início do toque.
            const kind = e.detail ? pressed.current : action;
            if (kind === 'interact') strategy.action();
            else if (!e.detail && kind === 'attack') strategy.attack();
          }}
        >
          <img src={art(action === 'interact' ? 'interact' : 'attack')} alt="" draggable={false} />
        </button>
      </div>
    </div>
  );
}
