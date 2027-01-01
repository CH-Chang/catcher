import type { Bank } from '@catcher/core';

const textLogos: Record<string, string> = { '000': '示', '960': '樂天', '975': '運通' };

export const BankLogo = ({ bank, className = 'size-10' }: { bank: Bank; className?: string }) =>
  textLogos[bank.code] ? (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-lg bg-sunken text-xs font-bold ${className}`}>
      {textLogos[bank.code]}
    </span>
  ) : (
    <img src={`/bank-logos/${bank.code}.jpg`} alt="" className={`shrink-0 rounded-lg bg-white object-contain ${className}`} />
  );
