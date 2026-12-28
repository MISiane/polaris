import { StarMark } from './Icons.jsx'

export default function Header({ right = null }) {
  return (
    <header className="flex shrink-0 items-center justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-2">
      <div className="flex items-center gap-2">
        <h1 className="font-serif text-[21px] leading-none font-semibold tracking-tight">
          <span className="sr-only">Polaris</span>
          <span aria-hidden="true" className="inline-flex items-center">
            P
            <StarMark className="mx-[0.04em] h-[0.58em] w-[0.58em] translate-y-[0.06em] text-accent" />
            laris
          </span>
        </h1>
        <span className="font-script mt-1.5 text-[14px] leading-none font-semibold text-ink-soft">
          by eyan
        </span>
      </div>
      {right}
    </header>
  )
}
