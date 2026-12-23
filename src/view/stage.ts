import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from 'three';
import { buildActor } from '../actors';
import type { Actor, Realm } from '../contracts';
import { buildWorld } from '../world';
import type { Battle } from '../game/battle';
import type { Feedback } from '../game/model';
import { Enemy, Player } from '../game/model';
import { distance, clamp } from '../game/math';
import type { Preferences } from '../system/storage';
import { FollowCamera } from './camera';
import { Effects } from './effects';

function contactTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const g = canvas.getContext('2d')!;
  const shade = g.createRadialGradient(48, 48, 4, 48, 48, 48);
  shade.addColorStop(0, 'rgba(18,9,9,0.74)');
  shade.addColorStop(0.47, 'rgba(18,9,9,0.51)');
  shade.addColorStop(1, 'rgba(18,9,9,0)');
  g.fillStyle = shade;
  g.fillRect(0, 0, 96, 96);
  const texture = new CanvasTexture(canvas);
  return new MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
}
interface Puppet {
  actor: Actor;
  shadow: Mesh;
  offset: number;
}
export class StageView {
  renderer: WebGLRenderer;
  camera = new FollowCamera();
  scene = new Scene();
  effects = new Effects(this.scene);
  world?: Realm;
  private cast = new Map<string, Puppet>();
  private contact = contactTexture();
  private plane = new PlaneGeometry(1, 1);
  private stage = -1;
  private time = 0;
  private resolution = 1;
  private samples: number[] = [];
  private shadowEnabled = true;
  private fence: WebGLSync | null = null;

  // Avoid queuing another costly scene while a previous GPU pass is still running.
  ready() {
    if (!this.fence) return true;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const status = gl.clientWaitSync(this.fence, 0, 0);
    return status !== gl.TIMEOUT_EXPIRED;
  }
  constructor(
    canvas: HTMLCanvasElement,
    private settings: Preferences,
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.shadowMap.type = PCFShadowMap;
    this.apply();
    window.addEventListener('resize', this.resize);
  }
  apply() {
    this.resolution =
      this.settings.quality === 'high'
        ? Math.min(devicePixelRatio, 1.75)
        : this.settings.quality === 'low'
          ? 0.7
          : 1;
    this.shadowEnabled = this.settings.shadows && this.settings.quality !== 'low';
    this.renderer.shadowMap.enabled = this.shadowEnabled;
    this.samples = [];
    this.resize();
  }
  private resize = () => {
    const w = innerWidth,
      h = innerHeight;
    this.camera.resize(w, h);
    const cap = this.settings.quality === 'high' ? 4000000 : 2250000;
    this.renderer.setPixelRatio(
      Math.min(this.resolution, Math.sqrt(cap / (w * h))),
    );
    this.renderer.setSize(w, h, false);
  };
  sample(dt: number) {
    if (this.settings.quality !== 'balanced' || dt <= 0) return;
    dt = Math.min(0.25, dt);
    this.samples.push(dt);
    const slow = this.samples.length >= 10 && this.samples.every((n) => n > 0.08);
    if (!slow && this.samples.length < 60) return;
    const average =
      this.samples.reduce((sum, n) => sum + n, 0) / this.samples.length;
    this.samples = [];
    if (average > 0.034 && this.resolution > 0.68) {
      this.resolution = Math.max(0.68, this.resolution - 0.16);
      this.resize();
    } else if (average > 0.055 && this.shadowEnabled) {
      this.shadowEnabled = false;
      this.renderer.shadowMap.enabled = false;
    } else if (average < 0.018 && this.resolution < 1) {
      this.resolution = Math.min(1, this.resolution + 0.08);
      this.resize();
    }
  }
  mount(game: Battle, preview = false) {
    this.camera.reset();
    this.effects.clear();
    this.cast.forEach(({ actor, shadow }) => {
      actor.dispose();
      shadow.removeFromParent();
    });
    this.cast.clear();
    if (this.stage !== game.stage) {
      this.stage = game.stage;
      this.world?.dispose();
      this.world = buildWorld(this.scene, game.stage, game.props);
    }
    game.setTerrain(this.world!.obstacles);
    this.add(game.player, game);
    if (!preview) for (const e of game.enemies) if (e.alive) this.add(e, game);
    this.sync(game);
  }
  sync(game: Battle) {
    this.world?.sync(game.props, game.cleared);
    this.cast.get('hero')?.actor.equip(game.stats.weapon, game.stats.armor);
  }
  private add(unit: Player | Enemy, game: Battle) {
    const actor = buildActor(
      unit instanceof Enemy ? unit.kind : 'hero',
      game.stage,
    );
    const shadow = new Mesh(this.plane, this.contact);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(4.3 * unit.radius, 3.45 * unit.radius, 1);
    this.scene.add(actor.root, shadow);
    this.cast.set(unit.id, {
      actor,
      shadow,
      offset: unit instanceof Enemy ? unit.index * 0.483 : 0,
    });
  }
  private pose(body: Player | Enemy, hero: Player, preview: boolean) {
    const puppet = this.cast.get(body.id);
    if (!puppet) return;
    const { actor, shadow, offset } = puppet;
    const dead = body instanceof Enemy && !body.alive;
    if (dead && body.timer <= 0) {
      actor.dispose();
      shadow.removeFromParent();
      this.cast.delete(body.id);
      return;
    }
    const progress =
      body instanceof Player && body.motion === 'guard'
        ? clamp(body.guardTime / 0.28, 0, 1)
        : body.progress;
    const fade = dead ? Math.pow(progress, 5) * 1.24 : 0;
    shadow.visible = !dead;
    shadow.position.set(body.x, 0.074, body.z);
    actor.root.position.set(body.x, -fade, body.z);
    actor.root.rotation.y = preview
      ? -0.22 + Math.sin(this.time * 0.3) * 0.045
      : body.yaw;
    const far = distance(body, hero) > 24;
    if (
      far &&
      Math.floor((this.time + offset) * 30) % 3 !== 0 &&
      body.motion !== 'death'
    )
      return;
    actor.animate({
      time: this.time + offset,
      progress,
      speed: body.speed,
      motion: body.motion,
      combo: body.combo,
      flash: body.flash,
    });
  }
  impact(event: Extract<Feedback, { type: 'spark' }>) {
    this.effects.event(event, this.time, this.settings.particles);
    if (!this.settings.shake) return;
    switch (event.effect) {
      case 'parry':
      case 'magic':
      case 'rage':
        this.camera.impulse(0.14);
        break;
      case 'blood':
        this.camera.impulse(0.075);
        break;
      case 'shock':
        this.camera.impulse(0.17);
        break;
    }
  }
  draw(game: Battle, dt: number, preview: boolean) {
    this.time += dt;
    if (preview) this.camera.title(this.time);
    else this.camera.follow(game, dt, this.settings.assist);
    this.world?.update(this.time, dt, game.player);
    this.pose(game.player, game.player, preview);
    if (!preview) for (const e of game.enemies) this.pose(e, game.player, false);
    this.effects.update(game, this.time);
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (this.fence) gl.deleteSync(this.fence);
    this.renderer.render(this.scene, this.camera.lens);
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
}
