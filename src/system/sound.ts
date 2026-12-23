import score from '../../assets/score.mp3';
import battle from '../../assets/battle.mp3';
import type { Impact } from '../game/model';
import type { Preferences } from './storage';

const sounds = {
  swish: [0, 0.55],
  hit: [1.98, 0.62],
  ring: [3.77, 1.64],
  spell: [5.98, 1.98],
  reward: [8.01, 1.82],
  roar: [9.99, 1.98],
} as const;
type Clip = keyof typeof sounds;
const cues: Partial<Record<Impact, Clip>> = {
  sword: 'swish',
  blood: 'hit',
  parry: 'ring',
  guard: 'ring',
  magic: 'spell',
  heal: 'reward',
  gold: 'reward',
  level: 'reward',
  rage: 'roar',
  shock: 'spell',
  roll: 'swish',
};
export class Sound {
  private context?: AudioContext;
  private effects?: AudioBuffer;
  private track?: AudioBuffer;
  private music?: AudioBufferSourceNode;
  private mix?: GainNode;
  private master?: GainNode;
  private last = new Map<Clip, number>();
  private idle = false;
  constructor(private prefs: Preferences) {}
  private async decode(url: string) {
    const response = await fetch(url);
    return this.context!.decodeAudioData(await response.arrayBuffer());
  }
  async start() {
    if (!window.AudioContext) return;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.mix = this.context.createGain();
        this.master = this.context.createGain();
        this.mix.connect(this.master);
        this.master.connect(this.context.destination);
        this.configure();
        await this.context.resume();
        const [short, long] = await Promise.all([
          this.decode(battle),
          this.decode(score),
        ]);
        this.effects = short;
        this.track = long;
        this.music = this.context.createBufferSource();
        this.music.buffer = this.track;
        this.music.loop = true;
        this.music.connect(this.mix);
        this.music.start();
      } else if (this.context.state === 'suspended') await this.context.resume();
    } catch (error) {
      console.warn('Audio unavailable', error);
    }
  }
  configure() {
    const now = this.context?.currentTime ?? 0;
    this.mix?.gain.setTargetAtTime(this.prefs.music * 0.55, now, 0.08);
    this.master?.gain.setTargetAtTime(
      this.prefs.muted || this.idle ? 0 : 1,
      now,
      0.06,
    );
  }
  background(idle: boolean) {
    this.idle = idle;
    this.configure();
  }
  play(id: Clip, volume = 1, rate = 1) {
    const ctx = this.context;
    if (
      !ctx ||
      !this.effects ||
      !this.master ||
      this.prefs.muted ||
      !this.prefs.effects
    )
      return;
    const now = ctx.currentTime;
    if (now - (this.last.get(id) ?? -1) < 0.065) return;
    this.last.set(id, now);
    const player = ctx.createBufferSource();
    const amp = ctx.createGain();
    player.buffer = this.effects;
    player.playbackRate.value = rate;
    const [offset, duration] = sounds[id];
    const end = now + duration / rate;
    amp.gain.value = volume * this.prefs.effects;
    amp.gain.setValueAtTime(amp.gain.value, Math.max(now, end - 0.09));
    amp.gain.linearRampToValueAtTime(0, end);
    player.connect(amp);
    amp.connect(this.master);
    player.start(now, offset, duration);
    player.onended = () => {
      player.disconnect();
      amp.disconnect();
    };
  }
  impact(kind: Impact) {
    const id = cues[kind];
    if (!id) return;
    this.play(
      id,
      kind === 'roll' ? 0.31 : 0.91,
      kind === 'roll' ? 0.7 : kind === 'guard' ? 0.84 : 1,
    );
  }
}
