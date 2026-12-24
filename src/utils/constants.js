export const STATUS_CONFIG = {
  todo:        { label: 'To Do',       dot: '#9AA8BC', badge: '#1C2534', border: '#2C384C', text: '#B4C0D2' },
  in_progress: { label: 'In Progress', dot: '#668CFF', badge: '#1A2747', border: '#2C457E', text: '#9DB7FF' },
  done:        { label: 'Done',        dot: '#34C795', badge: '#123128', border: '#1F5544', text: '#6CE0B3' },
}
export const PRIORITY_CONFIG = {
  low:    { color: '#9AA8BC', label: 'Low',    icon: 'arrowDown', badge: '#1C2534', border: '#2C384C' },
  medium: { color: '#E5AE4C', label: 'Medium', icon: 'minus',     badge: '#332816', border: '#57431F' },
  high:   { color: '#E86373', label: 'High',   icon: 'arrowUp',   badge: '#361C24', border: '#5C2A37' },
}
export const NAV_ITEMS = [
  { id: 'dashboard', path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { id: 'board',     path: '/board',     icon: 'board',     label: 'Board'     },
  { id: 'tasks',     path: '/tasks',     icon: 'tasks',     label: 'Tasks'     },
  { id: 'calendar',  path: '/calendar',  icon: 'calendar',  label: 'Calendar'  },
  { id: 'backlog',   path: '/backlog',   icon: 'backlog',   label: 'Backlog'   },
  { id: 'teams',     path: '/teams',     icon: 'teams',     label: 'Teams'     },
  { id: 'settings',  path: '/settings',  icon: 'settings',  label: 'Settings'  },
]
