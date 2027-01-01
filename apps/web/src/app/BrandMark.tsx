export const BrandMark = ({ moving = false }: { moving?: boolean }) => (
  <svg viewBox="30 30 50 48" aria-hidden className="w-20">
    <circle cx="63" cy="54" r="14.5" className={`fill-accent ${moving ? 'seal-press' : ''}`} />
    <path d="M67.5 41.6A17.3 17.3 0 1 0 67.5 66.4" className="fill-none stroke-current stroke-[9.5]" />
  </svg>
);
