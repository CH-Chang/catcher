import type { Bank } from '@catcher/core';

export const BankLogo = ({ bank, className = 'size-10' }: { bank: Bank; className?: string }) =>
  bank.code === '000' ? (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-lg bg-sunken text-xs font-bold ${className}`}>
      示
    </span>
  ) : (
    <img src={`/bank-logos/${bank.code}.jpg`} alt="" className={`shrink-0 rounded-lg bg-white object-contain ${className}`} />
  );
