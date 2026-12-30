interface PulseMarkProps {
  className?: string;
}

/** The heartbeat line used as the Playtest Pulse mark. */
export default function PulseMark({ className }: PulseMarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 48"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMinYMid meet"
    >
      <path
        d="M3 26h34l8-17 13 32 12-27 8 12h105"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
