import { BLEND_NORMAL, Color, Entity, StandardMaterial, type Application } from 'playcanvas';

/**
 * Cheap juice: floating +N text + sparkle burst near the player.
 */
export function floatGatherPopup(kind: string, amount: number) {
  const tip = document.getElementById('resource-tip');
  if (!tip) return;
  tip.textContent = `+${amount} ${kind}`;
  tip.classList.remove('pop');
  void tip.offsetWidth;
  tip.classList.add('show', 'pop');
  window.setTimeout(() => tip.classList.remove('show', 'pop'), 1100);
}

export function sparkBurst(
  app: Application,
  parent: Entity,
  x: number,
  y: number,
  z: number,
  color = new Color(1, 0.85, 0.5),
) {
  const root = new Entity('SparkBurst');
  root.setPosition(x, y, z);
  parent.addChild(root);
  const bits: Array<{ e: Entity; vx: number; vy: number; vz: number }> = [];
  for (let i = 0; i < 8; i++) {
    const e = new Entity(`Spark_${i}`);
    e.addComponent('render', { type: 'sphere' });
    const s = 0.06 + Math.random() * 0.05;
    e.setLocalScale(s, s, s);
    const m = new StandardMaterial();
    m.diffuse = color;
    m.emissive = color;
    m.emissiveIntensity = 1.1;
    m.opacity = 0.9;
    m.blendType = BLEND_NORMAL;
    m.useLighting = false;
    m.update();
    if (e.render?.meshInstances[0]) e.render.meshInstances[0].material = m;
    root.addChild(e);
    bits.push({
      e,
      vx: (Math.random() - 0.5) * 2.4,
      vy: 1.2 + Math.random() * 1.6,
      vz: (Math.random() - 0.5) * 2.4,
    });
  }

  let t = 0;
  const onUpdate = (dt: number) => {
    t += dt;
    for (const b of bits) {
      const p = b.e.getLocalPosition();
      b.e.setLocalPosition(p.x + b.vx * dt, p.y + b.vy * dt, p.z + b.vz * dt);
      b.vy -= 3.2 * dt;
      const fade = Math.max(0, 1 - t / 0.55);
      b.e.setLocalScale(0.08 * fade, 0.08 * fade, 0.08 * fade);
    }
    if (t > 0.55) {
      app.off('update', onUpdate);
      root.destroy();
    }
  };
  app.on('update', onUpdate);
}

export function tweenScaleIn(app: Application, ent: Entity, from: number, to: number, sec: number) {
  ent.setLocalScale(from, from, from);
  return new Promise<void>((resolve) => {
    let t = 0;
    const onUpdate = (dt: number) => {
      t += dt;
      const k = Math.min(1, t / sec);
      const e = 1 - Math.pow(1 - k, 3);
      const s = from + (to - from) * e;
      ent.setLocalScale(s, s, s);
      if (k >= 1) {
        app.off('update', onUpdate);
        resolve();
      }
    };
    app.on('update', onUpdate);
  });
}
