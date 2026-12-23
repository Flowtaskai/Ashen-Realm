const artwork = {
  sound: 'M3 9h4l6-5v16l-6-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  mute: 'M3 9h4l6-5v16l-6-5H3z M17 9l5 6m0-6-5 6',
  expand: 'M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6',
  close: 'M5 5l14 14M19 5 5 19',
  bag: 'M6 8 4 20l8 2 8-2-2-12zM9 8V6a3 3 0 1 1 6 0v2M5.5 10 12 14l6.5-4M12 13v3',
  sword: 'M3 21l6-6 M4 13l7 7 M8 14 17 4l4-1-1 4-10 9 M4 18l2 2',
  heavy:
    'M4 21 10 15 M4 12l8 8 M8 14 16 3h5v5l-11 8 M7 5l-4 4 M10 3l-3 4 M18 14l-4 4',
  cross:
    'M3 3l4 1 12 14 M3 3l1 4 14 12 M13 19l6-6M21 21l-3-3M3 21l8-8M5 13l6 6M14 9l4-5 3-1-1 4-4 4',
  guard: 'M12 2 3 6q0 12 9 16 9-4 9-16z M12 6v12M6 8l6-2 6 2',
  roll: 'M4 10a8 8 0 1 1 1 7M2 5l2 6 6-2M9 14l3-4 4 3',
  magic:
    'M12 1l2.4 7.6L22 12l-7.6 2.5L12 23l-2.4-8.5L2 12l7.6-3.4zM5 5l2 2m10 0 2-2M5 19l2-2m10 0 2 2',
  potion: 'M9 3h6v3H9zM10 6v3a7 7 0 1 0 4 0V6M6 15q3-2 6 0t6 0M10 18h3',
  book: 'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14M5 9l4 1M5 13l4 1M16 6v6l1-1 2 1V5',
  map: 'M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8 3V6',
  focus: 'M12 2l10 10-10 10L2 12zM9 12l3-3 3 3-3 3z',
  pause: 'M7 5v14m10-14v14M4 5h6M4 19h6M14 5h6m-6 14h6',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  back: 'M21 12H4m7-7-7 7 7 7',
  gold: 'M12 2l8 4v12l-8 4-8-4V6zM12 6l4 6-4 6-4-6z',
  helm: 'M4 19V9l3-5 5-2 5 2 3 5v10l-5 2v-7l3-3-6 2-6-2 3 3v7z M12 2v8',
  camp: 'M3 20h18M7 17c-3-6 4-9 4-15 4 2 4 8 4 8l2-3q5 6 0 10M12 12q-4 4 0 6 3-1 0-6',
  crown: 'M2 6l6 5 4-8 4 8 6-5-3 12H5zM5 21h14M12 12l2 2-2 2-2-2z',
  aim: 'M3 12a9 9 0 1 1 9 9 9 9 0 0 1-9-9M1 12h6m10 0h6M12 1v6m0 10v6',
  use: 'M5 12h14m-5-5 5 5-5 5M6 6V3h15v18H6v-3',
  skill:
    'M12 2l4 4-4 4-4-4zM6 13l4 4-4 4-4-4zM18 13l4 4-4 4-4-4zM12 10v2l-6 1m6-1 6 1',
  help: 'M8 8a4 4 0 1 1 6 3.46q-2 1-2 3M12 17v1M2 12a10 10 0 1 1 10 10A10 10 0 0 1 2 12',
  settings: 'M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-6 0v6',
  clock: 'M12 5v7l4 2M3 12a9 9 0 1 1 9 9 9 9 0 0 1-9-9',
};
export type Icon = keyof typeof artwork;
export function icon(key: Icon, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${artwork[key]}"/></svg>`;
}
export function crest() {
  const rays = Array.from(
    { length: 24 },
    (_, i) =>
      `<path transform="rotate(${i * 15} 110 50)" d="M110 19v-${i % 3 ? 5 : 12}"/>`,
  ).join('');
  return `<svg class="crest" viewBox="0 0 220 110" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
 <circle cx="110" cy="50" r="30"/><circle cx="110" cy="50" r="25" stroke-dasharray="25 2 9 3"/>
 ${rays}
 <path fill="currentColor" stroke="none" d="M110 0l5 21-5 9-5-9zM110 31l6 24-6 47-6-47zM99 50 73 47 58 36l28 5zM99 56l-17 1-26-10 15 2zM98 62l-16 5-16-8 14 2zM121 50l26-3 15-11-28 5zM121 56l17 1 26-10-15 2zM122 62l16 5 16-8-14 2z"/>
 <path d="M0 48h51m118 0h51M30 48l6-3 6 3-6 3zM178 48l6-3 6 3-6 3zM94 81l16 21 16-21M98 49l12-13 12 13-12 16z"/>
 <path stroke="#623e16" d="M110 39v47"/>
 </svg>`;
}
export function iconButton(action: string, label: string, name: Icon) {
  return `<button class="symbol" aria-label="${label}" title="${label}" data-action="${action}">${icon(name)}</button>`;
}
export function action(id: string, text: string, primary = false) {
  return `<button data-action="${id}" class="choice ${primary ? 'primary' : ''}"><span>${text}</span></button>`;
}
export function bind(root: HTMLElement, listener: (action: string) => void) {
  root.onclick = (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-action]');
    if (button?.dataset.action) listener(button.dataset.action);
  };
}
