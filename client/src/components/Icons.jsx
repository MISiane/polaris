function Svg({ children, className = 'h-5 w-5', strokeWidth = 1.8, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  )
}

// Hand-drawn rangefinder camera with the Polaris star as its lens. One color via currentColor.
export function StarMark({ className = 'h-5 w-5' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="3.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8.6 24.2 C11.8 22.3 18 21.4 26 21.3 C35 21.2 45 21.4 52.6 22.1 C56.3 22.4 58.2 24.6 58.5 28.4 C58.9 34.4 58.9 41 58.3 46.6 C57.9 51.6 55.6 54.1 50.6 54.5 C42 55.1 33 55.3 24.6 55 C17 54.7 11.8 54.1 9.8 51.2 C8 48.5 7.6 43 7.7 37 C7.8 31.6 7.4 26.6 8.6 24.2 Z" />
      <path d="M24.8 21.8 C25.4 18.6 26.1 14.6 27.6 12.8 C28.6 11.6 30.3 11.4 32.6 11.3 C34.6 11.2 36.3 11.3 37.5 11.7 C39.1 12.3 40 14.2 40.4 16.8 C40.7 18.6 40.9 20.3 41 21.7" />
      <path d="M32.6 26.9 C38.9 26.8 43.9 31.9 43.9 38.2 C43.9 44.4 38.8 49.5 32.6 49.5 C26.4 49.5 21.3 44.5 21.3 38.2 C21.3 32 26.4 27 32.6 26.9 Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="M32.6 32 c0.4 2.8 2.8 5.3 6.2 6.2 -3.4 0.4 -5.8 2.8 -6.2 6.2 -0.4 -3.4 -2.8 -5.8 -6.2 -6.2 3.4 -0.9 5.8 -3.4 6.2 -6.2 Z"
      />
    </svg>
  )
}

export function SettingsIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </Svg>
  )
}

export function FlipIcon(props) {
  return (
    <Svg {...props}>
      <path d="M20 11a8 8 0 0 0-14.6-3.5" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.6 3.5" />
      <path d="M20 20v-4h-4" />
    </Svg>
  )
}

export function MirrorIcon(props) {
  return (
    <Svg {...props}>
      <path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3" />
      <path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3" />
      <path d="M12 2v2M12 8v2M12 14v2M12 20v2" />
    </Svg>
  )
}

export function TorchIcon(props) {
  return (
    <Svg {...props}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </Svg>
  )
}

export function DateIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </Svg>
  )
}

export function DownloadIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 3v12" />
      <path d="m8 11 4 4 4-4" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </Svg>
  )
}

export function ShareIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 15V3" />
      <path d="m8 7 4-4 4 4" />
      <path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
    </Svg>
  )
}

export function PrintIcon(props) {
  return (
    <Svg {...props}>
      <path d="M6 9V3h12v6" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="7" rx="1" />
    </Svg>
  )
}

export function TrashIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
    </Svg>
  )
}

export function CloseIcon(props) {
  return (
    <Svg {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Svg>
  )
}

export function ChevronDownIcon(props) {
  return (
    <Svg {...props}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  )
}

export function AlertIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16h.01" />
    </Svg>
  )
}

export function LayoutGlyph({ id, className = 'h-[18px] w-[18px]' }) {
  if (id === 'polaroid') {
    return (
      <Svg className={className} strokeWidth={1.6}>
        <rect x="5" y="3" width="14" height="18" rx="1.2" />
        <rect x="7.2" y="5.2" width="9.6" height="9.8" rx="0.6" />
      </Svg>
    )
  }
  if (id === 'strip3') {
    return (
      <Svg className={className} strokeWidth={1.6}>
        <rect x="7" y="2.5" width="10" height="19" rx="1.2" />
        <rect x="9" y="4.6" width="6" height="4.1" rx="0.5" />
        <rect x="9" y="9.9" width="6" height="4.1" rx="0.5" />
        <rect x="9" y="15.2" width="6" height="4.1" rx="0.5" />
      </Svg>
    )
  }
  if (id === 'strip4') {
    return (
      <Svg className={className} strokeWidth={1.6}>
        <rect x="7" y="2.5" width="10" height="19" rx="1.2" />
        <rect x="9" y="4.4" width="6" height="3.2" rx="0.4" />
        <rect x="9" y="8.6" width="6" height="3.2" rx="0.4" />
        <rect x="9" y="12.8" width="6" height="3.2" rx="0.4" />
        <rect x="9" y="17" width="6" height="3.2" rx="0.4" />
      </Svg>
    )
  }
  if (id === 'grid4') {
    return (
      <Svg className={className} strokeWidth={1.6}>
        <rect x="4" y="4" width="7" height="7" rx="1" />
        <rect x="13" y="4" width="7" height="7" rx="1" />
        <rect x="4" y="13" width="7" height="7" rx="1" />
        <rect x="13" y="13" width="7" height="7" rx="1" />
      </Svg>
    )
  }
  return (
    <Svg className={className} strokeWidth={1.6}>
      <rect x="6" y="3" width="12" height="18" rx="1.5" />
    </Svg>
  )
}
