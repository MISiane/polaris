import { StarMark } from './Icons.jsx'

export default function Header({ right = null }) {
  return (
    <header className="flex shrink-0 items-center justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-2">
      <div className="flex items-center gap-2">
        <StarMark className="h-[18px] w-[18px] text-accent" />
        <span className="font-serif text-[21px] leading-none font-semibold tracking-tight">
          Polaris
        </span>
        <span className="font-script mt-1.5 text-[14px] leading-none font-semibold text-ink-soft">
          by eyan
        </span>
      </div>
      {right}
    </header>
  )
}
