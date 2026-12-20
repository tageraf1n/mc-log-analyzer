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

// GitHub Invertocat from https://brand.github.com/foundations/logo
export function GitHubMark() {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 98 96" fill="white">
    <path d="M41.4395 69.3848C28.8066 67.8535 19.9062 58.7617 19.9062 46.9902C19.9062 42.2051 21.6289 37.0371 24.5 33.5918C23.2559 30.4336 23.4473 23.7344 24.8828 20.959C28.7109 20.4805 33.8789 22.4902 36.9414 25.2656C40.5781 24.1172 44.4062 23.543 49.0957 23.543C53.7852 23.543 57.6133 24.1172 61.0586 25.1699C64.0254 22.4902 69.2891 20.4805 73.1172 20.959C74.457 23.543 74.6484 30.2422 73.4043 33.4961C76.4668 37.1328 78.0937 42.0137 78.0937 46.9902C78.0937 58.7617 69.1934 67.6621 56.3691 69.2891C59.623 71.3945 61.8242 75.9883 61.8242 81.252L61.8242 91.2051C61.8242 94.0762 64.2168 95.7031 67.0879 94.5547C84.4102 87.9512 98 70.6289 98 49.1914C98 22.1074 75.9883 6.69539e-07 48.9043 4.309e-07C21.8203 1.92261e-07 -1.9479e-07 22.1074 -4.3343e-07 49.1914C-6.20631e-07 70.4375 13.4941 88.0469 31.6777 94.6504C34.2617 95.6074 36.75 93.8848 36.75 91.3008L36.75 83.6445C35.4102 84.2188 33.6875 84.6016 32.1562 84.6016C25.8398 84.6016 22.1074 81.1563 19.4277 74.7441C18.375 72.1602 17.2266 70.6289 15.0254 70.3418C13.877 70.2461 13.4941 69.7676 13.4941 69.1934C13.4941 68.0449 15.4082 67.1836 17.3223 67.1836C20.0977 67.1836 22.4902 68.9063 24.9785 72.4473C26.8926 75.2227 28.9023 76.4668 31.2949 76.4668C33.6875 76.4668 35.2187 75.6055 37.4199 73.4043C39.0469 71.7773 40.291 70.3418 41.4395 69.3848Z" />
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
