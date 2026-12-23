/** All paths share a 64-unit view box so the same illustration can act as a glyph or a plate. */
const ink = '#171619';
const bronze = '#915023';
const gold = '#e6b561';
const light = '#fff2c2';
const steel = '#acc3ca';
const shine = '#e3f1ee';
const slate = '#465462';
const dark = '#283039';
const scarlet = '#a32e25';

function shape(path: string, fill: string, stroke = ink, width = 1.1) {
  return `<path d="${path}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
}
function glint(path: string, stroke = light, width = 1.1) {
  return shape(path, 'none', stroke, width);
}
function gem(x: number, y: number, r: number, color = 'currentColor') {
  return (
    shape(`M${x - r} ${y}l${r} ${-r} ${r} ${r} ${-r} ${r}Z`, color, gold, 1.3) +
    glint(`M${x - r * 0.56} ${y}l${r * 0.56} ${-r * 0.56}`)
  );
}

function ring(
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke: string,
  width = 1.2,
) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}

function turn(content: string, angle: number) {
  return `<g transform="rotate(${angle} 32 32)">${content}</g>`;
}
function paired(content: string) {
  return content + `<g transform="translate(64,0) scale(-1,1)">${content}</g>`;
}
function radial(content: string, count: number) {
  return Array.from({ length: count }, (_, i) =>
    turn(content, (i * 360) / count),
  ).join('');
}

function blade(profile: number) {
  const faces = [
    'M32 -5L38 6L37 41H27L26 6Z',
    'M32 -5L35 9L35 24L39 27L35 41H29L25 27L29 24V9Z',
    'M32 -5L42 11L38 23L40 27L36 34L38 41H26L28 34L24 27L26 23L22 11Z',
  ];
  const guards = [
    'M14 36L24 37L32 41L40 37L50 36L41 42L32 45L23 42Z',
    'M12 30L17 36L26 37L32 42L38 37L47 36L52 30L51 42L41 41L32 47L23 41L13 42Z',
    'M10 34L20 38L16 29L26 36L32 41L38 36L48 29L44 38L54 34L49 44L42 43L32 48L22 43L15 44Z',
  ];
  return turn(
    shape(faces[profile], steel) +
      shape(
        [
          'M32 -4L37 6L36 40H32Z',
          'M32 -4L34 9V25L38 27L34 40H32Z',
          'M32 -4L41 11L37 23L39 27L35 34L37 40H32Z',
        ][profile],
        slate,
        'none',
      ) +
      glint('M32 -2V40', shine, 1.5) +
      shape('M32 3L34 26L32 40L30 26Z', 'currentColor', 'none') +
      shape('M29 43V60H35V43Z', bronze) +
      glint('M30 46L34 48M30 50L34 52M30 54L34 56', gold) +
      shape(guards[profile], gold) +
      glint('M17 38L26 40L32 43L38 40L47 38') +
      gem(32, 41, 4) +
      gem(32, 62, 3),
    45,
  );
}

function cuirass(profile: number) {
  const face = [slate, bronze, slate][profile];
  const trim = [steel, gold, gold][profile];
  return (
    shape('M11 52L16 21L28 12H36L48 21L53 52L32 60Z', scarlet) +
    paired(
      shape('M32 54L16 50L19 35L14 21L18 14L26 14L32 17Z', face) +
        shape('M32 46L18 41L19 37L32 42Z', dark) +
        shape('M32 53L16 48L18 45L32 49Z', trim) +
        shape('M32 40L16 34L12 21L19 13L32 19Z', face) +
        shape('M17 32L13 22L19 18L28 23L22 25Z', steel, 'none') +
        shape('M32 38L17 32L16 28L32 33Z', trim, 'none') +
        shape('M20 11L10 13L4 22L12 28L23 17Z', face) +
        glint('M6 22L12 15L20 13M11 25L19 17', trim, 2) +
        glint('M16 16L11 22M20 33L29 36', shine),
    ) +
    shape('M20 8Q32 15 44 8L42 14L32 21L22 14Z', dark) +
    glint('M21 9Q32 16 43 9M23 14L32 19L41 14', trim, 1.8) +
    (profile === 2 ? paired(shape('M10 18L6 6L15 12L20 5L21 14Z', gold)) : '') +
    gem(32, 26, profile === 2 ? 7 : 5)
  );
}
function pendant() {
  return (
    paired(glint('M12 6Q13 18 32 25M16 7Q19 18 32 21', gold, 1.3)) +
    ring(32, 23, 5, 'none', gold, 2) +
    ring(32, 39, 15, dark, bronze, 3.5) +
    ring(32, 39, 13.5, 'none', light) +
    paired(shape('M23 29L13 32L21 37L15 43L24 46L32 56V25Z', gold)) +
    gem(32, 39, 11)
  );
}
function seal() {
  return (
    ring(32, 32, 23, ink, bronze, 2) +
    ring(32, 32, 22, 'none', gold) +
    ring(32, 32, 17, 'currentColor', light) +
    radial(shape('M28 14L32 3L36 14L32 22Z', gold), 8) +
    ring(32, 32, 10, ink, bronze) +
    gem(32, 32, 7)
  );
}

function vial() {
  return (
    shape('M26 7H38L37 18H27Z', bronze) +
    glint('M27 9H37', gold) +
    shape('M25 14H39L38 22Q57 40 45 54Q32 61 19 54Q7 40 26 22Z', slate) +
    shape('M21 32Q32 36 43 31Q56 55 32 55Q10 55 21 32Z', 'currentColor') +
    glint('M20 33Q30 37 44 32', '#fff4de') +
    shape('M23 13H41V18H23Z', gold) +
    glint('M25 15H39M27 20L27 23Q15 35 18 41M20 47L22 50', shine, 2.2) +
    glint('M26 23L36 20L32 28L43 32L32 40L21 32L32 28', gold, 1.9) +
    gem(32, 35, 4, scarlet) +
    ring(26, 43, 1.7, light, 'none') +
    ring(31, 47, 1, shine, 'none')
  );
}
function geode() {
  return (
    shape('M6 21L19 24L32 6L44 21L59 16L51 49L28 58L12 47Z', 'currentColor') +
    shape('M19 24L32 6L29 28L22 44Z', shine, 'none') +
    shape('M8 24L19 29L25 50L18 43Z', steel, 'none') +
    shape('M29 28L32 6L43 24L34 44Z', '#162234', 'none') +
    shape('M30 55L44 21L58 18L49 34Z', steel, 'none') +
    shape('M30 55L51 31L50 47Z', slate, 'none') +
    glint('M9 23L22 43M32 8L23 43M56 19L33 50', shine, 1.4) +
    glint('M14 46L29 55L46 48', gold)
  );
}
function ore() {
  return (
    shape('M6 33L28 13L50 16L59 30L34 52L11 49Z', slate) +
    shape('M8 33L29 14L48 17L27 36Z', steel) +
    shape('M10 35L27 37L33 50L12 47Z', dark) +
    shape('M30 37L50 18L56 30L34 49Z', 'currentColor') +
    glint('M10 33L26 35L47 17M32 36L36 46', shine, 1.8) +
    paired(glint('M21 21L25 25M16 27L19 30', dark))
  );
}
function sprig() {
  return (
    shape('M14 56Q34 38 35 6Q48 31 14 56Z', '#659784') +
    shape('M23 47Q22 32 8 27Q28 21 26 45Z', 'currentColor') +
    shape('M32 36Q42 18 58 26Q48 38 32 36Z', 'currentColor') +
    shape('M30 31Q17 24 20 11Q33 18 30 31Z', '#649477') +
    shape('M22 48Q45 37 52 44Q38 57 22 48Z', '#519e77') +
    glint(
      'M14 56Q33 39 36 12M32 36L52 27M24 46L14 31M30 30L22 16M24 48L45 46',
      '#cfde9a',
    ) +
    ring(42, 13, 5, scarlet, gold) +
    ring(48, 19, 4, scarlet, gold) +
    glint('M41 11L42 10M47 18L48 17')
  );
}
function cinder() {
  return (
    shape(
      'M14 28Q18 31 22 31Q16 18 32 4Q32 16 43 26L46 17Q65 43 37 58L27 57Q6 48 14 28Z',
      scarlet,
    ) +
    shape(
      'M32 57Q11 47 21 36L26 42Q23 27 32 21L38 34L44 30Q52 47 32 57Z',
      'currentColor',
      'none',
    ) +
    shape('M32 56Q24 48 32 36Q42 50 32 56Z', light, 'none') +
    glint('M31 11Q22 23 24 28M46 23L48 32M19 44Q20 49 25 51', gold)
  );
}
function scroll() {
  return turn(
    shape('M16 7H44Q50 7 49 13H45V54H16Z', gold) +
      shape('M16 7Q21 7 22 14H47Q40 20 45 52H19Z', light) +
      shape('M17 15Q11 7 18 7L43 7Q38 9 41 15Z', '#e4be84') +
      shape('M13 47Q19 45 20 51H46Q46 57 41 57H18Q12 57 13 47Z', '#c88d54') +
      glint('M25 21H36M25 25H40M25 29H33M25 36H32M26 40H29', bronze, 1.2) +
      ring(39, 39, 6, scarlet, bronze, 2) +
      glint('M36 39L39 37L41 40', gold),
    16,
  );
}
function crown() {
  return (
    shape('M10 45L5 14L20 30L32 8L44 30L59 14L54 45L32 53Z', bronze) +
    shape('M12 41L8 24L21 35L32 15L43 35L56 24L52 41L32 49Z', gold) +
    paired(glint('M12 42L31 49M12 32L15 38', light, 1.6)) +
    gem(32, 37, 8) +
    gem(6, 15, 3) +
    gem(58, 15, 3) +
    gem(32, 8, 4)
  );
}
function skull() {
  return (
    paired(
      shape('M32 11Q10 9 14 33L12 40L21 44L23 53L32 57Z', steel) +
        shape('M20 29L29 33L28 39L19 37Z', dark) +
        shape('M17 28L8 21L5 6L17 17L23 21Z', slate) +
        glint('M7 11L10 19L18 24', gold) +
        glint('M21 33L26 35', 'currentColor', 2) +
        glint('M27 47V53', dark, 2),
    ) +
    shape('M29 45L32 38L35 45Z', ink) +
    gem(32, 20, 4)
  );
}
function aegis() {
  return (
    shape('M32 5L54 12L51 39L32 59L13 39L10 12Z', bronze) +
    shape('M32 10L49 15L47 37L32 53L17 37L15 15Z', slate) +
    shape('M32 13L46 17L44 36L32 49Z', dark, 'none') +
    glint('M13 14L32 7L51 14M16 39L32 55L48 39', light, 1.4) +
    glint('M32 10V52M15 27H49', gold, 2) +
    gem(32, 27, 8)
  );
}
function leaf() {
  return turn(
    shape(
      'M32 5Q50 14 43 28L37 32L41 32Q38 47 30 49L24 47L20 43L18 29L24 28L19 25Q20 13 32 5Z',
      steel,
    ) +
      shape('M32 7Q49 15 41 27L33 34L39 34L32 46Z', slate, 'none') +
      glint('M32 6Q32 45 24 57M30 33L24 24M31 23L38 15M29 43L23 37', gold, 2),
    35,
  );
}

const pictures = {
  sword: () => blade(0),
  sabre: () => blade(1),
  greatsword: () => blade(2),
  plate: () => cuirass(0),
  brass: () => cuirass(1),
  aegis: () => cuirass(2),
  pendant,
  seal,
  vial,
  geode,
  ore,
  sprig,
  cinder,
  scroll,
  crown,
  skull,
  shield: aegis,
  wing: leaf,
};

export type Picture = keyof typeof pictures;
const illustrations = new Map<Picture, string>();

export function icon(name: Picture) {
  if (!illustrations.has(name)) {
    illustrations.set(
      name,
      `<svg aria-hidden="true" viewBox="0 0 64 64" class="ar-art">${pictures[name]()}</svg>`,
    );
  }
  return illustrations.get(name)!;
}
