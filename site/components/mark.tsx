/** The site's own mark: two tilted cards of the banner. Not Mantine's logo. */
export function Mark({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden focusable="false">
      <rect width={32} height={32} rx={8} fill="#1c7ed6" />
      <g transform="rotate(-9 16 16)">
        <rect x={5} y={6} width={13} height={9} rx={2.4} fill="#a5d8ff" />
        <rect x={20} y={6} width={9} height={9} rx={2.4} fill="#fff" opacity={0.55} />
        <rect x={5} y={17} width={8} height={9} rx={2.4} fill="#fff" opacity={0.55} />
        <rect x={15} y={17} width={14} height={9} rx={2.4} fill="#fff" />
        <circle cx={19.6} cy={21.5} r={2.2} fill="#1c7ed6" />
        <rect x={23} y={20.6} width={4} height={1.8} rx={0.9} fill="#74c0fc" />
      </g>
    </svg>
  );
}
