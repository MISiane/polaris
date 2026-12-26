// Small frame preview: theme gradient disc with a photo block and an ink title bar.
export default function ThemeSwatch({ theme, className = 'h-12 w-12' }) {
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-full ${className}`}
      style={{ background: `linear-gradient(135deg, ${theme.from}, ${theme.to})` }}
    >
      <span className="absolute top-[23%] left-1/2 h-[42%] w-[48%] -translate-x-1/2 rounded-[3px] bg-[#8a857c]/75" />
      <span
        className="absolute bottom-[15%] left-1/2 h-[9%] w-[42%] -translate-x-1/2 rounded-full"
        style={{ background: theme.ink }}
      />
    </span>
  )
}
