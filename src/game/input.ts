export function movementAxes(keys: ReadonlySet<string>, stick: {x: number; y: number}) {
  const down = (key: string, arrow: string) => Number(keys.has(key) || keys.has(arrow));
  return {
    forward: stick.y + down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
    right: stick.x + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
  };
}

export class FireBuffer {
  private remaining = 0;
  press() { this.remaining = 0.12; }
  reset() { this.remaining = 0; }
  consume(dt: number, ready: boolean) {
    const active = this.remaining > 0;
    this.remaining = ready ? 0 : Math.max(0, this.remaining - dt);
    return active;
  }
}

export const actions = [
  ['KeyW','Naprzód','Forward'], ['KeyS','Wstecz','Back'], ['KeyA','W lewo','Left'], ['KeyD','W prawo','Right'],
  ['KeyR','Przeładuj','Reload'], ['KeyF','Egzekucja','Execute'], ['KeyE','Drugi atak','Alt fire'],
  ['KeyQ','Specjalny','Special'], ['KeyL','Latarnia','Lantern'], ['KeyT','Podnieś','Pick up'],
  ['KeyG','Portal','Portal'], ['KeyB','Ołtarz','Altar'], ['KeyH','Dzwon','Bell'],
  ['Space','Skok','Jump'], ['ShiftLeft','Unik','Dodge'],
] as const;

export function resolveKey(code: string, bindings: Record<string,string> = {}) {
  const match = actions.find(([action]) => (bindings[action] ?? action) === code);
  if (match) return match[0];
  return actions.some(([action]) => action === code) ? '' : code;
}
