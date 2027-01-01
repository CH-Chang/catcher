import { formatStampDay } from './format';

export const DateStamp = ({ date, className = 'size-14' }: { date: Date; className?: string }) => (
  <svg viewBox="0 0 64 64" role="img" aria-label="登錄完成" className={`stamp shrink-0 text-accent ${className}`}>
    <g className="fill-none stroke-current stroke-[1.8]">
      <circle cx="32" cy="32" r="29.5" />
      <path d="M4.5 22.5H59.5M4.5 41.5H59.5" />
    </g>
    <g textAnchor="middle" className="fill-current font-bold">
      <text x="32" y="17.5" fontSize="10">
        登錄
      </text>
      <text x="32" y="37.5" fontSize="16" className="font-figure">
        {formatStampDay(date)}
      </text>
      <text x="32" y="53" fontSize="10">
        完成
      </text>
    </g>
  </svg>
);
