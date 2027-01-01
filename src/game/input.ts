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
