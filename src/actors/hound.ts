import type { Bone } from 'three';
import type { Pose, Stage } from '../contracts';
import {
  amber,
  bone,
  blue,
  brass,
  bronze,
  dye,
  iron,
  ivory,
  ruby,
  silver,
  soot,
  type Forge,
  type Surface,
} from './forge';
import { sides, type Side } from './rig';

interface Paw {
  upper: Bone;
  lower: Bone;
  ankle: Bone;
  toes: Bone;
  fore: boolean;
  side: Side;
}

interface Beast {
  body: Bone;
  chest: Bone;
  neck: Bone;
  skull: Bone;
  jaw: Bone;
  tail: Bone[];
  paws: Paw[];
  ears: Bone[];
}

interface Hide {
  coat: Surface;
  mane: Surface;
  throat: Surface;
  shadow: Surface;
  ridge: Surface;
  mask: Surface;
  eye: Surface;
  fang: Surface;
  glow: Surface;
  brow: Surface;
}

function coat(stage: Stage): Hide {
  switch (stage) {
    case 0:
      return {
        coat: dye(0x402c28),
        mane: dye(0x241f23),
        throat: dye(0x835346),
        shadow: dye(0x2c1c20),
        ridge: bronze,
        mask: iron,
        eye: amber,
        fang: ivory,
        glow: ruby,
        brow: dye(0x69503e),
      };
    case 1:
      return {
        coat: dye(0x41596d),
        mane: dye(0x263647),
        throat: dye(0xb6cecf),
        shadow: dye(0x232938),
        ridge: silver,
        mask: dye(0x35445e, 0.42, 0.32),
        eye: blue,
        fang: dye(0xcfe8ff),
        glow: blue,
        brow: dye(0x8aa8bc),
      };
    case 2:
      return {
        coat: dye(0x332228),
        mane: dye(0x231c26),
        throat: dye(0x633332),
        shadow: dye(0x180f15),
        ridge: brass,
        mask: dye(0x462935, 0.52, 0.34),
        eye: ruby,
        fang: bone,
        glow: dye(0xff5b16, 0, 0.34, 1.82),
        brow: dye(0x512d27),
      };
  }
}

function makeRig(f: Forge): Beast {
  const body = f.base;
  const chest = f.joint(body, 'withers', [0, 0.016, -0.226]);
  const neck = f.joint(chest, 'ruff', [0, 0.083, -0.157]);
  const skull = f.joint(neck, 'head', [0, 0.127, -0.221]);
  const jaw = f.joint(skull, 'jaw', [0, -0.086, -0.048]);
  const paws: Paw[] = [];
  for (const side of sides) {
    const edge = side === 1 ? 'right' : 'left';
    for (const fore of [true, false]) {
      const label = edge + (fore ? ' fore' : ' hind');
      const x = (fore ? 0.145 : 0.134) * side;
      const upper = f.joint(fore ? chest : body, label + ' shoulder', [
        x,
        -0.026,
        fore ? -0.069 : 0.307,
      ]);
      const lower = f.joint(upper, label + ' elbow', [
        0,
        -0.242,
        fore ? 0.071 : -0.129,
      ]);
      const ankle = f.joint(lower, label + ' hock', [
        0,
        -0.217,
        fore ? -0.087 : 0.154,
      ]);
      const toes = f.joint(ankle, label + ' foot', [
        0,
        fore ? -0.141 : -0.125,
        -0.052,
      ]);
      paws.push({ upper, lower, ankle, toes, fore, side });
    }
  }
  const tail = [f.joint(body, 'tail base', [0, 0.12, 0.441])];
  for (let i = 1; i < 6; i++) {
    tail.push(f.joint(tail[i - 1], 'tail ' + i, [0, -0.044, 0.117]));
  }
  const ears = sides.map((side) =>
    f.joint(skull, 'ear ' + side, [0.103 * side, 0.118, 0.021]),
  );
  return { body, chest, neck, skull, jaw, paws, tail, ears };
}

function trunk(f: Forge, r: Beast, h: Hide) {
  f.on(r.body);
  f.orb(h.coat, [0, 0.008, 0.108], [0.182, 0.202, 0.321], 12, 7);
  f.orb(h.coat, [0, 0.029, 0.311], [0.209, 0.22, 0.212], 12, 7);
  f.orb(h.throat, [0, -0.097, 0.085], [0.123, 0.128, 0.216], 8, 5);
  f.sweep(
    h.mane,
    [
      [0, 0.161, -0.171],
      [0, 0.207, -0.053],
      [0, 0.212, 0.127],
      [0, 0.231, 0.316],
      [0, 0.161, 0.473],
    ],
    [0.079, 0.065, 0.041, 0.046, 0.017],
  );
  for (const side of sides) {
    f.reflect(side);
    f.sweep(
      h.mane,
      [
        [0.121, 0.141, 0.174],
        [0.192, 0.101, 0.261],
        [0.196, 0.017, 0.371],
        [0.184, -0.054, 0.452],
      ],
      [0.046, 0.043, 0.033, 0.001],
      5,
    );
    f.sweep(
      h.brow,
      [
        [0.148, 0.126, 0.251],
        [0.191, 0.089, 0.364],
        [0.149, 0.027, 0.506],
      ],
      [0.021, 0.039, 0.001],
      5,
    );
    for (let j = 0; j < 3; j++) {
      const z = -0.021 + 0.099 * j;
      f.sweep(
        h.ridge,
        [
          [0.064, 0.193, z],
          [0.148, 0.103, z + 0.028],
          [0.19, -0.014, z + 0.045],
          [0.137, -0.126, z + 0.061],
        ],
        [0.006, 0.021, 0.016, 0.002],
        5,
      );
    }
  }
  f.on(r.chest);
  f.orb(h.mane, [0, 0, 0.029], [0.23, 0.266, 0.286], 12, 7);
  f.orb(h.throat, [0, -0.092, -0.09], [0.171, 0.229, 0.196], 10, 6);
  f.orb(h.coat, [0, 0.093, -0.082], [0.223, 0.221, 0.198], 12, 6);
  for (const side of sides) {
    f.reflect(side);
    for (let j = 0; j < 5; j++) {
      const z = j * 0.061 - 0.128;
      const y = 0.232 - j * 0.041;
      f.sweep(
        j % 2 ? h.coat : h.mane,
        [
          [0.089, y, z],
          [0.182, y + 0.014, z + 0.033],
          [0.211, y + 0.009, z + 0.154],
          [0.221, y - 0.028, z + 0.227],
        ],
        [0.055, 0.071, 0.034, 0.001],
        5,
      );
    }
    f.sweep(
      h.brow,
      [
        [0.111, 0.081, -0.193],
        [0.21, 0.097, -0.128],
        [0.233, 0.057, -0.019],
        [0.242, -0.043, 0.048],
      ],
      [0.045, 0.071, 0.046, 0.002],
      5,
    );
    f.sweep(
      h.mask,
      [
        [0.071, 0.266, -0.081],
        [0.154, 0.223, -0.039],
        [0.225, 0.143, -0.002],
        [0.252, 0.047, 0.031],
        [0.21, -0.064, 0.071],
      ],
      [0.032, 0.049, 0.053, 0.034, 0.009],
      6,
    );
    f.sweep(
      h.ridge,
      [
        [0.052, 0.287, -0.073],
        [0.163, 0.249, -0.054],
        [0.25, 0.15, -0.022],
        [0.269, 0.031, 0.028],
        [0.214, -0.093, 0.068],
      ],
      [0.012, 0.018, 0.024, 0.016, 0.002],
      5,
    );
    f.rivet(h.glow, 0.269, 0.143, -0.026, 0.021);
  }
  for (let j = 0; j < 5; j++) {
    const z = -0.159 + j * 0.099;
    const y = 0.264 - Math.max(0, j - 2) * 0.023;
    f.sweep(
      h.mask,
      [
        [0, y - 0.061, z],
        [0, y + 0.046, z + 0.02],
        [0, y + 0.138 - j * 0.013, z + 0.096],
        [0, y + 0.176 - j * 0.023, z + 0.173],
      ],
      [0.073, 0.061, 0.024, 0.001],
      5,
    );
    f.sweep(
      h.glow,
      [
        [0, y + 0.007, z - 0.04],
        [0, y + 0.051, z - 0.023],
        [0, y + 0.143 - j * 0.014, z + 0.079],
      ],
      [0.007, 0.013, 0.001],
      5,
    );
  }
}

function muzzle(f: Forge, r: Beast, h: Hide) {
  f.on(r.neck);
  f.sweep(
    h.throat,
    [
      [0, -0.097, -0.027],
      [0, 0.017, -0.08],
      [0, 0.081, -0.176],
      [0, 0.124, -0.233],
    ],
    [0.146, 0.198, 0.176, 0.147],
    10,
  );
  f.sweep(
    h.mane,
    [
      [0, 0.147, 0.061],
      [0, 0.169, -0.098],
      [0, 0.194, -0.209],
      [0, 0.147, -0.299],
    ],
    [0.159, 0.162, 0.113, 0.061],
    8,
  );
  for (const side of sides) {
    f.reflect(side);
    f.sweep(
      h.ridge,
      [
        [0, 0.297, -0.063],
        [0.121, 0.269, -0.063],
        [0.212, 0.135, -0.097],
        [0.221, 0.034, -0.112],
        [0.158, -0.093, -0.138],
        [0, -0.174, -0.151],
      ],
      [0.022, 0.027, 0.022, 0.016, 0.024, 0.023],
    );
    f.sweep(
      h.mane,
      [
        [0.145, 0.064, -0.131],
        [0.217, 0.039, -0.047],
        [0.239, -0.039, 0.031],
        [0.228, -0.186, 0.127],
      ],
      [0.063, 0.068, 0.061, 0.001],
      5,
    );
    f.sweep(
      h.brow,
      [
        [0.152, 0.026, -0.199],
        [0.204, -0.018, -0.139],
        [0.217, -0.081, -0.073],
        [0.195, -0.166, -0.038],
      ],
      [0.047, 0.062, 0.041, 0.002],
      5,
    );
  }

  f.on(r.skull);
  f.orb(h.coat, [0, 0.031, -0.031], [0.171, 0.175, 0.173], 12, 7);
  f.sweep(
    h.coat,
    [
      [0, 0.019, -0.06],
      [0, 0.011, -0.143],
      [0, -0.006, -0.247],
      [0, 0.005, -0.304],
    ],
    [0.123, 0.113, 0.082, 0.064],
    9,
  );
  f.orb(soot, [0, 0.021, -0.319], [0.069, 0.047, 0.047], 9, 5);
  f.orb(h.throat, [0, -0.036, -0.237], [0.105, 0.069, 0.102], 9, 5);
  f.orb(soot, [0, -0.074, -0.191], [0.113, 0.035, 0.113], 9, 5);
  for (const side of sides) {
    f.reflect(side);
    f.rod(h.mane, [0.067, 0.014, -0.34], [0.012, 0.034, -0.36], 0.011, 0.013);
    f.orb(h.brow, [0.112, -0.004, -0.09], [0.093, 0.098, 0.092], 8, 5);
    f.sweep(
      h.mane,
      [
        [0.099, 0.072, -0.078],
        [0.176, 0.046, -0.018],
        [0.232, 0.021, 0.061],
        [0.253, -0.013, 0.148],
      ],
      [0.057, 0.063, 0.038, 0.001],
      6,
    );
    f.sweep(
      h.brow,
      [
        [0.115, 0.033, -0.083],
        [0.171, 0.01, -0.031],
        [0.192, -0.061, 0.054],
        [0.19, -0.125, 0.17],
      ],
      [0.037, 0.051, 0.039, 0.001],
      5,
    );
    f.orb(soot, [0.097, 0.061, -0.163], [0.065, 0.044, 0.037], 8, 4);
    f.sweep(
      h.eye,
      [
        [0.051, 0.043, -0.201],
        [0.099, 0.059, -0.197],
        [0.149, 0.089, -0.154],
      ],
      [0.004, 0.019, 0.002],
      6,
    );
    f.rod(soot, [0.098, 0.046, -0.219], [0.099, 0.072, -0.219], 0.003, 0.004, 4);
    f.sweep(
      h.brow,
      [
        [0.016, 0.052, -0.187],
        [0.062, 0.09, -0.181],
        [0.117, 0.114, -0.138],
        [0.171, 0.121, -0.069],
        [0.199, 0.134, 0.012],
      ],
      [0.017, 0.036, 0.032, 0.019, 0.001],
      6,
    );
    f.sweep(
      h.ridge,
      [
        [0.022, 0.081, -0.189],
        [0.101, 0.143, -0.153],
        [0.16, 0.134, -0.102],
        [0.212, 0.174, 0.017],
      ],
      [0.008, 0.019, 0.026, 0.001],
      5,
    );
    f.sweep(
      h.mask,
      [
        [0.038, 0.101, -0.161],
        [0.056, 0.173, -0.092],
        [0.076, 0.206, -0.063],
        [0.125, 0.242, -0.011],
      ],
      [0.022, 0.023, 0.019, 0.001],
      5,
    );
    for (let i = 0; i < 4; i++) {
      const z = -0.275 + i * 0.045;
      const x = 0.073 + i * 0.009;
      const d = i === 0 ? 0.082 : 0.044;
      f.rod(
        h.fang,
        [x, -0.071, z],
        [x + 0.006, -0.072 - d, z + 0.02],
        0.014,
        0.001,
        5,
      );
    }
  }
  f.reflect(1);
  f.gem(h.ridge, [0, 0.117, -0.183], 0.041, 0.072, 0.024);
  f.gem(h.glow, [0, 0.116, -0.201], 0.021, 0.041, 0.014);

  f.on(r.jaw);
  f.sweep(
    h.throat,
    [
      [0, -0.014, 0],
      [0, -0.023, -0.097],
      [0, -0.037, -0.194],
      [0, -0.029, -0.257],
    ],
    [0.079, 0.081, 0.063, 0.04],
    8,
  );
  f.orb(h.glow, [0, 0.008, -0.132], [0.054, 0.018, 0.127], 8, 5);
  for (const side of sides) {
    f.reflect(side);
    f.rod(
      h.fang,
      [0.053, -0.024, -0.226],
      [0.059, 0.029, -0.247],
      0.014,
      0.001,
      5,
    );
    f.rod(
      h.fang,
      [0.081, -0.023, -0.139],
      [0.094, 0.024, -0.159],
      0.013,
      0.001,
      5,
    );
    f.rod(
      h.fang,
      [0.07, -0.021, -0.177],
      [0.082, 0.011, -0.191],
      0.011,
      0.001,
      5,
    );
  }
  for (const [i, ear] of r.ears.entries()) {
    f.on(ear).reflect(sides[i]);
    f.loft(
      h.mane,
      [
        [-0.021, 0.054, 0.073, 0, 0],
        [0.047, 0.068, 0.059, 0.014, 0.018],
        [0.118, 0.046, 0.042, 0.042, 0.037],
        [0.202, 0.004, 0.004, 0.076, 0.072],
      ],
      6,
    );
    f.tri(
      [-0.019, 0.019, -0.062],
      [0.07, 0.031, -0.029],
      [0.063, 0.171, 0.048],
      h.throat,
    );
    f.rod(h.ridge, [0.078, 0.061, 0.019], [0.083, 0.084, 0.028], 0.014, 0.009, 5);
  }
}

function feet(f: Forge, p: Paw, h: Hide) {
  f.on(p.upper).reflect(p.side);
  if (p.fore) {
    f.sweep(
      h.coat,
      [
        [0, 0.114, 0],
        [0.039, 0.023, -0.011],
        [0.029, -0.093, 0.02],
        [0, -0.249, 0.071],
      ],
      [0.076, 0.099, 0.072, 0.053],
      8,
    );
    f.sweep(
      h.mane,
      [
        [0.024, 0.076, 0.031],
        [0.071, -0.031, 0.084],
        [0.067, -0.143, 0.139],
        [0.036, -0.173, 0.188],
      ],
      [0.052, 0.048, 0.029, 0.001],
      5,
    );
    f.sweep(
      h.mask,
      [
        [0.015, 0.046, -0.084],
        [0.088, 0.014, -0.064],
        [0.116, -0.082, -0.027],
        [0.072, -0.181, 0.033],
      ],
      [0.021, 0.046, 0.029, 0.001],
      5,
    );
  } else {
    f.sweep(
      h.coat,
      [
        [0, 0.121, 0.017],
        [0.012, 0.016, 0.002],
        [0.027, -0.125, -0.06],
        [0, -0.242, -0.129],
      ],
      [0.068, 0.119, 0.093, 0.057],
      9,
    );
    f.sweep(
      h.shadow,
      [
        [0.012, 0.042, 0.057],
        [0.018, -0.083, 0.073],
        [0.033, -0.191, 0.032],
      ],
      [0.071, 0.073, 0.002],
      5,
    );
    f.sweep(
      h.brow,
      [
        [0.079, 0.061, 0.004],
        [0.116, -0.017, -0.019],
        [0.117, -0.143, -0.071],
      ],
      [0.027, 0.028, 0.002],
      5,
    );
  }
  f.on(p.lower).reflect(p.side);
  const z = p.fore ? -0.087 : 0.154;
  f.sweep(
    h.coat,
    [
      [0, 0, 0],
      [0, -0.058, z * 0.16],
      [0, -0.147, z * 0.73],
      [0, -0.217, z],
    ],
    [0.058, 0.062, 0.042, 0.038],
    7,
  );
  f.orb(h.shadow, [0, 0, 0], [0.063, 0.068, 0.061], 8, 5);
  f.rod(h.ridge, [0, -0.121, z * 0.64], [0, -0.157, z * 0.78], 0.057, 0.051, 7);
  f.rod(h.glow, [0, -0.128, z * 0.664], [0, -0.137, z * 0.696], 0.058, 0.057, 7);
  f.on(p.ankle).reflect(p.side);
  f.rod(h.shadow, [0, 0.017, 0.011], [0, -0.136, -0.052], 0.046, 0.036);
  f.orb(h.coat, [0, 0, 0], [0.048, 0.048, 0.051], 7, 5);
  f.on(p.toes).reflect(p.side);
  f.orb(h.shadow, [0, 0, -0.019], [0.074, 0.053, 0.077], 8, 4);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.043;
    const tip = -0.083 + 0.012 * Math.abs(i);
    f.orb(h.coat, [x, -0.013, tip], [0.033, 0.034, 0.047], 6, 4);
    f.rod(
      h.fang,
      [x, -0.014, tip - 0.029],
      [x, -0.038, tip - 0.079],
      0.016,
      0.001,
      5,
    );
  }
}

function brush(f: Forge, r: Beast, h: Hide) {
  for (let i = 0; i < r.tail.length; i++) {
    const t = i / (r.tail.length - 1);
    const width = 0.061 + 0.032 * Math.sin(Math.PI * t) - 0.022 * t;
    const tip = i === r.tail.length - 1;
    f.on(r.tail[i]);
    f.sweep(
      i > 3 ? h.brow : h.mane,
      [
        [0, 0.014, -0.028],
        [0, -0.013, 0.044],
        [0, -0.054, 0.144],
      ],
      [width * 0.88, width, tip ? 0.001 : width * 0.92],
      7,
    );
    for (const side of sides) {
      f.reflect(side);
      f.sweep(
        h.coat,
        [
          [width * 0.47, 0.003, 0.001],
          [width * 0.81, -0.017, 0.066],
          [width * 1.13, -0.013, 0.154],
        ],
        [0.017, 0.027, 0.001],
        5,
      );
    }
  }
}

export function hound(f: Forge, stage: Stage) {
  const rig = makeRig(f);
  const h = coat(stage);
  trunk(f, rig, h);
  muzzle(f, rig, h);
  brush(f, rig, h);
  for (const paw of rig.paws) feet(f, paw, h);
  return beastMotion(rig);
}

function smooth(start: number, end: number, t: number) {
  const q = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return q * q * (3 - 2 * q);
}

function beastMotion(r: Beast) {
  let last = 0;
  let speed = 0;
  let phase = 0;
  return (pose: Pose) => {
    const { motion, time, progress } = pose;
    const dt = Math.max(0, Math.min(0.099, time - last));
    last = time;
    const moving = motion === 'run' ? Math.min(1, pose.speed * 0.252) : 0;
    speed += (moving - speed) * (1 - Math.exp(-dt * 19));
    phase = (phase + dt * (6 + 8 * speed)) % (Math.PI * 2);

    const striking =
      motion === 'attack' || motion === 'heavy' || motion === 'cast';
    const p = striking ? progress : 0;
    const crouch = smooth(0.04, 0.32, p) * (1 - smooth(0.34, 0.51, p));
    const leap = smooth(0.32, 0.49, p) * (1 - smooth(0.54, 0.76, p));
    const settle = smooth(0.6, 0.75, p) * (1 - smooth(0.76, 0.99, p));
    const bite = smooth(0.12, 0.39, p) * (1 - smooth(0.44, 0.535, p));
    const hurt = motion === 'hurt' ? Math.sin(progress * Math.PI) : 0;
    const fall = motion === 'death' ? smooth(0.12, 0.8, progress) : 0;
    const breath = Math.sin(time * 3.7) * (1 - fall);
    const spring = Math.sin(phase * 2) * speed;
    const bend = Math.cos(phase) * speed;
    const pulse = Math.sin(time * 1.93) * 0.03;

    r.body.position.set(
      0.016 * bend + 0.071 * hurt + 0.146 * fall,
      0.671 +
        0.009 * breath +
        0.04 * spring -
        0.083 * crouch +
        0.214 * leap -
        0.063 * settle -
        0.344 * fall,
      -0.143 * leap + 0.121 * hurt + 0.086 * crouch,
    );
    r.body.rotation.set(
      0.076 * bend - 0.16 * crouch + 0.184 * leap - 0.083 * settle,
      0.061 * spring + 0.094 * hurt,
      0.039 * bend + 1.52 * fall,
    );
    r.chest.rotation.set(
      0.054 * spring +
        0.026 * breath -
        0.147 * crouch -
        0.093 * leap -
        0.16 * settle +
        0.25 * hurt,
      -0.04 * spring,
      -0.27 * hurt,
    );
    r.neck.rotation.set(
      -0.138 * speed - 0.037 * breath + 0.21 * bite - 0.31 * leap + 0.149 * hurt,
      0.037 * bend + pulse,
      0.094 * hurt,
    );
    r.skull.rotation.set(
      -0.149 +
        0.116 * speed -
        0.16 * crouch +
        0.042 * spring +
        0.21 * leap +
        0.303 * hurt -
        0.4 * fall,
      -0.026 * bend + 0.057 * Math.sin(time * 0.97) + 0.36 * hurt,
      0.067 * breath - 0.131 * leap,
    );
    r.jaw.rotation.x =
      -0.084 -
      0.034 * breath -
      0.079 * speed -
      0.59 * bite -
      0.144 * hurt -
      0.21 * fall;
    for (const [i, ear] of r.ears.entries()) {
      const flick = Math.pow(Math.max(0, Math.cos(time * 2.7 + i * 7.4)), 13);
      ear.rotation.x = 0.21 * flick + 0.36 * speed + 0.53 * bite + 0.19 * hurt;
      ear.rotation.z = -sides[i] * (0.06 + 0.13 * flick + 0.26 * fall);
    }
    for (const [i, segment] of r.tail.entries()) {
      const wave = Math.sin(time * 5.21 - i * 0.55);
      segment.rotation.x =
        0.034 + 0.083 * wave - 0.108 * speed + 0.051 * spring + 0.094 * hurt;
      segment.rotation.y =
        0.113 * Math.sin(time * 3.74 - i * 0.61) + 0.071 * bend + 0.176 * fall;
    }

    for (const paw of r.paws) {
      const offset =
        (paw.side === 1 ? 0.81 : 0) + (paw.fore ? 0 : Math.PI * 1.08);
      const angle = phase + offset;
      const drive = Math.sin(angle) * speed;
      const lift = Math.max(0, Math.cos(angle)) * speed;
      const sign = paw.fore ? 1 : -1;
      const curl =
        -(crouch * 0.484 + settle * 0.343 + lift * 0.356 + hurt * 0.095) *
        (paw.fore ? 1 : 0.67);
      const shoulder = drive * 0.81 + sign * (curl + leap * 0.95) + fall * 0.32;
      const elbow = sign * (-curl * 1.83 - 0.084) + lift * 0.19;
      const ankle = sign * (0.83 * curl + 0.079) - 0.156 * drive + 0.34 * leap;
      paw.upper.rotation.x = shoulder;
      paw.upper.rotation.z =
        paw.side * (0.062 * crouch + 0.091 * leap + 0.114 * fall);
      paw.lower.rotation.x = elbow;
      paw.ankle.rotation.x = ankle;
      paw.toes.rotation.x =
        -(shoulder + elbow + ankle) * 0.84 - 0.21 * lift + 0.2 * leap;
    }
  };
}
