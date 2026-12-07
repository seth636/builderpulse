/** Line-style brand glyphs (lucide dropped brand icons). 1.75 stroke to match the icon standard. */
export function SocialIcon({ network, size = 18 }: { network: 'instagram' | 'facebook' | 'youtube'; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (network === 'instagram')
    return (<svg {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" /></svg>);
  if (network === 'facebook')
    return (<svg {...p}><path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5.5v4H8v7h4v-7h3l1-4h-4V7.5A1 1 0 0 1 13 6.5h2z" /></svg>);
  return (<svg {...p}><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 5 3-5 3z" /></svg>);
}
