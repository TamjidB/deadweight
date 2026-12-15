/** A small authored icon set: one 16px grid, 1.75 stroke, square caps to match the worksheet's rules. */
const PATHS = {
  check: 'M3 8.5 6.5 12 13 4.5',
  plus: 'M8 3v10M3 8h10',
  minus: 'M3 8h10',
  close: 'M4 4l8 8M12 4l-8 8',
  chevron: 'M4 6l4 4 4-4',
  arrow: 'M2 8h11M9 4l4 4-4 4',
  back: 'M14 8H3M7 4 3 8l4 4',
  download: 'M8 2v8M4.5 6.5 8 10l3.5-3.5M3 13h10',
  open: 'M8 13V5M4.5 8.5 8 5l3.5 3.5M3 3h10',
  copy: 'M5.5 5.5h7v7h-7zM3.5 10.5v-7h7',
  pen: 'M10.5 3.5l2 2-7 7H3.5v-2z',
  alert: 'M8 4.5v4.5M8 11v.5',
  settings: 'M3 5h6M11 5h2M3 11h2M7 11h6M9 3.5v3M5 9.5v3',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={`icon${className ? ` ${className}` : ''}`}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      {name === 'alert' && <circle cx="8" cy="8" r="6.25" />}
      <path d={PATHS[name]} />
    </svg>
  );
}
