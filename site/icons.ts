const shapes = {
  aurora: '<path d="M2 17c3-9 4 1 8-7S16 12 22 3M3 13V8m4 5V5m4 3V2m4 5V1m4 6V2M2 21l6-5 3 3 5-6 6 8"/>',
  trails: '<path d="M2 18a10 10 0 0 1 15-12M6 20a7 7 0 0 1 10-9m-6 6a3 3 0 0 1 5-2"/><circle cx="19" cy="7" r="1.4"/><circle cx="18" cy="12" r="1.2"/>',
  find: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8m-4-4v8"/>',
  jove: '<circle cx="12" cy="12" r="8"/><path d="M4 10q8 2 16 0M5 7q7 2 14 0M5 15q7 2 14 0M1 13h1m20-2h1"/><ellipse cx="14" cy="13.5" rx="1.6" ry=".8"/>',
  orbit: '<circle cx="12" cy="12" r="7"/><path d="M5.5 10C2.7 12.8 1 15.8 2 17.2c1.7 2.4 20.8-7.4 20-10.4-.4-1.3-3-1.4-6-.7"/><circle cx="5" cy="5" r="1"/>',
  sound: '<path d="M2 10v4m4-8v12m4-15v18m4-13v8m4-11v14m4-9v4"/>',
  map: '<path d="m4 16 4-8 7 6 5-10"/><circle cx="4" cy="16" r="2"/><circle cx="8" cy="8" r="2"/><circle cx="15" cy="14" r="2"/><circle cx="20" cy="4" r="2"/>',
  print: '<rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="10" r="5"/><path d="M9 18h6"/>',
  moon: '<path d="M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z"/>',
  stars: '<path d="M10 4c1.3 6 2 7 8 8-6 1.3-6.7 2-8 8-1.2-6-2-6.7-8-8 6-1 6.8-2 8-8Zm9-2v6m-3-3h6m-3 12v4m-2-2h4"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18"/>',
  book: '<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',
  eye: '<path d="M1.5 12C6 3 18 3 22.5 12 18 21 6 21 1.5 12Z"/><circle cx="12" cy="12" r="3.1"/>',
  send: '<path d="m21.5 2.5-7.1 19-4-8-8-4Z M10.4 13.5 21.5 2.5"/>',
  prev: '<path fill="currentColor" d="M18 5 8 12l10 7Z"/><path d="M5.5 5v14" stroke-width="2.4"/>',
  next: '<path fill="currentColor" d="m6 5 10 7-10 7Z"/><path d="M18.5 5v14" stroke-width="2.4"/>',
  play: '<path fill="currentColor" d="M7 4.5v15l12-7.5Z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  peak: '<path d="m2 18 6-10 4 7 5-11 5 14Z"/>',
  info: '<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5m0-8h.01" stroke-width="2.2"/>',
  clock: '<circle cx="12" cy="12" r="9.4"/><path d="M12 6.5V12l3.5 2"/>',
  arrowUpRight: '<path d="M5 19 19 5M6 5h13v13"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
};
export function icon(name: keyof typeof shapes) {
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`;
}
for (const tag of document.querySelectorAll<HTMLElement>("[data-icon]")) {
  tag.innerHTML = icon(tag.dataset.icon as keyof typeof shapes);
}
