type SealProps = { party?: boolean; className?: string }

export function SealIllustration({ party = false, className = '' }: SealProps) {
  return (
    <svg className={className} viewBox="0 0 180 150" role="img" aria-label="Niedliche Robbe">
      {party && <><path d="M72 42 91 3l22 43z" fill="#ffde75" stroke="#3c7e94" strokeWidth="5"/><circle cx="91" cy="3" r="7" fill="#ff88a8"/><path d="m80 23 22 10m-30 3 35-18" stroke="#fff" strokeWidth="5" strokeLinecap="round"/></>}
      <ellipse cx="90" cy="95" rx="62" ry="47" fill="#a9d8df" stroke="#3c7e94" strokeWidth="5"/>
      <circle cx="58" cy="65" r="5" fill="#3c4d62"/><circle cx="122" cy="65" r="5" fill="#3c4d62"/>
      <path d="M73 76q17 19 34 0" fill="none" stroke="#3c4d62" strokeWidth="4" strokeLinecap="round"/>
      <ellipse cx="90" cy="79" rx="8" ry="6" fill="#3c4d62"/>
      <path d="M82 88q8 8 16 0" fill="none" stroke="#3c4d62" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="44" cy="82" r="7" fill="#ffb9b9" opacity=".8"/><circle cx="136" cy="82" r="7" fill="#ffb9b9" opacity=".8"/>
      <path d="M41 119q-24 12-31 3m129-3q24 12 31 3" fill="none" stroke="#3c7e94" strokeWidth="8" strokeLinecap="round"/>
      <path d="m54 133-14 9m86-9 14 9" stroke="#3c7e94" strokeWidth="7" strokeLinecap="round"/>
    </svg>
  )
}
