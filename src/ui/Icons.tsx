const paths = {
  upload: 'M12 16V3m-6 6 6-6 6 6M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM12 14v3',
  text: 'M4 5h16M4 10h12M4 15h16M4 20h8',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 12h8M8 16h6',
  crash: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 11v4m0 3h.01',
  archive: 'M3 3h18v5H3zM5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4',
  terminal: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 9l3 3-3 3m6 0h4',
  folder: 'M3 7V5a1 1 0 0 1 1-1h5l3 3h8a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  play: 'M6 4a1 1 0 0 1 1.5-.85l13 8a1 1 0 0 1 0 1.7l-13 8A1 1 0 0 1 6 20z',
  down: 'm6 9 6 6 6-6',
  jump: 'M19 5v8a2 2 0 0 1-2 2H5m5 5-5-5 5-5',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  close: 'M6 6l12 12M18 6 6 18',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
    <path d={paths[name]} />
  </svg>
}

export function PromptMark() {
  return <svg aria-hidden="true" width="28" height="24" viewBox="0 0 28 24" fill="currentColor">
    <path d="M1 2h5v4h4v4h4v4h-4v4H6v4H1v-5h4v-3h4v-4H5V7H1zm13 16h13v4H14z"/>
  </svg>
}

// Pixel-aligned open folder with a log sheet and terminal prompt.
export function LogFolder() {
  return <svg width="104" height="88" viewBox="0 0 26 22" fill="none" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#0b0e10" d="M1 6h1V5h3V2h2V1h11v1h1v1h1v1h1v2h2v1h1v3h2v4h-1v3h-1v3h-1v1H2v-1H1z" />
    <path fill="#2f816a" d="M1 6h8v1h2v1h10V7h2v13H1z" />
    <path fill="#a2edd3" d="M1 6h7v1H2v10H1z"/>
    <path fill="#17483e" d="M3 8h19v10H3z"/>
    <path fill="#a5b5b9" d="M5 3h12v1h1v1h1v1h1v9H5z"/>
    <path fill="#eff3ed" d="M7 1h10v1h1v1h1v1h1v1h1v10H7z"/>
    <path fill="#9baeb0" d="M17 1h1v1h1v1h1v1h1v1h-4z"/>
    <path fill="#75888b" d="M9 4h5v1H9zm0 2h8v1H9zm0 2h3v1H9zm4 0h5v1h-5z"/>
    <path fill="#183c33" d="M3 11h10v-1h2V9h10v5h-1v3h-1v3H2v-2h1v-3h1v-3H3z"/>
    <path fill="#49b38f" d="M4 12h10v-1h1v-1h10v4h-1v3h-1v3H2v-2h1v-3h1z"/>
    <path fill="#78e5b9" d="M4 12h10v-1h1v-1h10v2h-1v3h-1v3h-1v1H3v-4h1z"/>
    <path fill="#acfade" d="M4 12h10v1H5v2H4zm11-2h10v1H15z"/>
    <path fill="#164b40" d="M10 14h2v1h1v2h-1v1h-2v-1h1v-2h-1zm4 3h3v1h-3z" />
    <path fill="#4fc49e" d="M20 15h2v1h-2zm-2 1h2v2h-2zm2 2h2v1h-2zM5 17h1v1H5z"/>
  </svg>
}
