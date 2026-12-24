// Iconografía lineal consistente (estilo Lucide), sin dependencias externas.
const PATHS = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></>,
  board:     <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></>,
  tasks:     <><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/></>,
  calendar:  <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></>,
  backlog:   <><path d="M4 6h16M4 12h16M4 18h11"/><circle cx="18" cy="18" r="2"/></>,
  teams:     <><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3 3 0 0 1 0 5"/><path d="M17 14a5 5 0 0 1 4 5"/></>,
  settings:  <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9c.66.28 1.1.92 1.1 1.64S19.04 12 19.4 12z" transform="translate(-2 -2) scale(0.85)"/></>,
  bolt:      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>,
  check:     <path d="m5 13 4 4L19 7"/>,
  plus:      <path d="M12 5v14M5 12h14"/>,
  close:     <path d="M18 6 6 18M6 6l12 12"/>,
  edit:      <><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></>,
  trash:     <><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/></>,
  search:    <><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></>,
  chevronL:  <path d="m15 18-6-6 6-6"/>,
  chevronR:  <path d="m9 18 6-6-6-6"/>,
  menu:      <path d="M4 7h16M4 12h16M4 17h16"/>,
  user:      <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  lock:      <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  mail:      <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
  logout:    <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></>,
  arrowR:    <path d="M5 12h14m-6-6 6 6-6 6"/>,
  arrowL:    <path d="M19 12H5m6-6-6 6 6 6"/>,
  alert:     <><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></>,
  clock:     <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  layers:    <path d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5M3 17l9 5 9-5"/>,
  filter:    <path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>,
  spark:     <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>,
  shield:    <><path d="M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-4Z"/><path d="m9 12 2 2 4-4"/></>,
  folder:    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>,
  users:     <><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3 3 0 0 1 0 5"/><path d="M17 14a5 5 0 0 1 4 5"/></>,
  sliders:   <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></>,
  book:      <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h13"/></>,
  bug:       <><path d="M8 7a4 4 0 0 1 8 0M6 13h12M7 9l-2 2M17 9l2 2M7 17l-2 2M17 17l2 2"/><rect x="7" y="9" width="10" height="10" rx="5"/><path d="M12 9v10"/></>,
  flag:      <><path d="M5 21V4M5 5h12l-2.5 4L17 13H5"/></>,
  grip:      <><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></>,
  refresh:   <><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></>,
  eye:       <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
  eyeOff:    <><path d="M3 3l18 18M10.6 6.2A10 10 0 0 1 12 6c6.4 0 10 6 10 6a16 16 0 0 1-3.1 3.6M6.6 6.6C3.9 8.4 2 12 2 12s3.6 6 10 6a9.7 9.7 0 0 0 3.4-.6"/><path d="M9.5 9.5a2.5 2.5 0 0 0 3.5 3.5"/></>,
  send:      <><path d="M21 3 10 14M21 3l-6.5 18-4.5-7-7-4.5L21 3Z"/></>,
  crown:     <><path d="M3 18h18l-1.5-10-4.5 4L12 6 9 12 4.5 8 3 18Z"/></>,
  target:    <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></>,
  box:       <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></>,
  code:      <><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></>,
  list:      <><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></>,
  grid:      <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  play:      <path d="M7 4.5v15l12-7.5-12-7.5Z"/>,
  checkCircle: <><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></>,
  info:      <><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></>,
  save:      <><path d="M5 3h11l3 3v15H5V3Z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/></>,
  arrowUp:   <path d="M12 19V5m-6 6 6-6 6 6"/>,
  arrowDown: <path d="M12 5v14m-6-6 6 6 6-6"/>,
  minus:     <path d="M5 12h14"/>,
}

export default function Icon({ name, size = 16, className, style, strokeWidth = 1.8, ...rest }) {
  const content = PATHS[name] || PATHS.spark
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ flexShrink:0, display:'inline-block', verticalAlign:'middle', ...style }}
      {...rest}
    >
      {content}
    </svg>
  )
}
