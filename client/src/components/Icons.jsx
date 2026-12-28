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

// Four-point Polaris star; stands in as the "o" in the wordmark and sets the mark for the app icons.
export function StarMark({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className} fill="currentColor">
      <path d="M32 8c1.6 13.2 10.8 22.4 24 24-13.2 1.6-22.4 10.8-24 24-1.6-13.2-10.8-22.4-24-24 13.2-1.6 22.4-10.8 24-24Z" />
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
