import { PerspectiveCamera, Vector3 } from 'three';
import type { Battle } from '../game/battle';
import { clamp, delta, heading, segmentDist, translate } from '../game/math';
import type { Point } from '../contracts';

export class FollowCamera {
  readonly lens = new PerspectiveCamera(53, 1, 0.055, 220);
  yaw = 0;
  pitch = 0.252;
  zoom = 5.05;
  private reach = 5;
  private shake = 0;
  private tracked = new Vector3();
  private settling = true;
  private lastTurn = -10;
  private screen = new Vector3();
  resize(w: number, h: number) {
    this.lens.aspect = w / h;
    this.lens.updateProjectionMatrix();
  }
  reset() {
    this.yaw = 0;
    this.pitch = 0.252;
    this.shake = 0;
    this.reach = this.zoom;
    this.lastTurn = -10;
    this.settling = true;
  }
  rotate(dx: number, dy: number, time: number) {
    this.yaw -= dx * 0.0053;
    this.pitch = clamp(this.pitch + dy * 0.0033, -0.05, 0.96);
    this.lastTurn = time;
  }
  impulse(amount: number) {
    this.shake = Math.max(this.shake, amount);
  }
  title(time: number) {
    const camera = this.lens;
    const narrow = camera.aspect < 1;
    const drift = 0.12 * Math.sin(time * 0.13);
    const distance = narrow ? 4.4 : 3.14;
    camera.position.set(
      narrow ? -0.36 : -1.24 + drift,
      1.32 + 0.025 * Math.sin(time * 0.34),
      17 + distance,
    );
    camera.lookAt(narrow ? 0 : -1.1, narrow ? 1.72 : 1.51, 14);
    camera.updateMatrixWorld();
    this.settling = true;
  }
  follow(game: Battle, dt: number, assist: boolean) {
    const p = game.player;
    const target = game.focused;
    if (target) {
      this.yaw += delta(this.yaw, heading(p, target)) * (1 - Math.exp(-7.9 * dt));
    } else if (
      assist &&
      game.time - this.lastTurn > 1.5 &&
      p.speed > 1 &&
      Math.abs(delta(this.yaw, p.yaw)) < 0.7
    ) {
      this.yaw += delta(this.yaw, p.yaw) * (1 - Math.exp(-1.2 * dt));
    }
    const camera = this.lens;
    const focus = 1.34;
    const ideal = this.zoom * (camera.aspect < 1 ? 1.21 : 1);
    const rear = translate(p, this.yaw, -ideal * Math.cos(this.pitch));
    let available = ideal;
    for (const rock of [...game.obstacles, { x: 0, z: -28, radius: 2.7 }]) {
      const radius = rock.radius + 0.31;
      if (segmentDist(p, rear, rock) >= radius) continue;
      const dot =
        (rock.x - p.x) * Math.sin(this.yaw) + (rock.z - p.z) * Math.cos(this.yaw);
      if (dot <= 0) continue;
      const side =
        (rock.x - p.x) * Math.cos(this.yaw) - (rock.z - p.z) * Math.sin(this.yaw);
      const t = dot - Math.sqrt(Math.max(0, radius * radius - side * side));
      available = Math.min(available, Math.max(1.06, t / Math.cos(this.pitch)));
    }
    this.reach = Math.min(available, this.reach + dt * 6.4);
    if (this.settling) this.tracked.set(p.x, focus, p.z);
    else
      this.tracked.lerp(this.screen.set(p.x, focus, p.z), 1 - Math.exp(-22 * dt));
    this.settling = false;
    const shift = clamp((ideal - this.reach) / ideal, 0, 1);
    const pitch = this.pitch + shift * 0.46;
    const length = Math.cos(pitch) * this.reach;
    const at = translate(this.tracked, this.yaw, -length);
    camera.position.set(
      at.x,
      focus + Math.sin(pitch) * this.reach + shift * 0.31,
      at.z,
    );
    if (this.shake > 0) {
      camera.position.x += this.shake * (Math.random() - 0.5);
      camera.position.y += this.shake * (Math.random() - 0.5);
      this.shake = Math.max(0, this.shake - dt * 1.25);
    }
    camera.lookAt(this.tracked);
    camera.updateMatrixWorld();
  }
  project(point: Point, height: number) {
    const pos = this.screen.set(point.x, height, point.z).project(this.lens);
    if (
      pos.z < 0 ||
      pos.z > 1 ||
      Math.abs(pos.x) > 1.04 ||
      Math.abs(pos.y) > 1.15
    )
      return null;
    return {
      x: (0.5 + pos.x * 0.5) * innerWidth,
      y: (0.5 - pos.y * 0.5) * innerHeight,
    };
  }
}
