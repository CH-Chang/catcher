import { cancelRun, useCatcher } from '@catcher/client';
import type { Bank } from '@catcher/core';
import { useEffect, useState } from 'react';
import { PageTitle } from '../../app/PageTitle';
import { BankBoard } from './BankBoard';
import { BankWheel } from './BankWheel';

const cancelInlineRun = () => {
  if (useCatcher.getState().run?.isInline) cancelRun();
};

export function BanksPage() {
  const [{ banks, start }] = useState(() => {
    const { banks, plans } = useCatcher.getState();
    const isRelevant = (bank: Bank) => bank.assisted || Boolean(bank.presets) || plans.some(({ bankId }) => bankId === bank.id);
    const others = banks.filter((bank) => !isRelevant(bank));
    const start = Math.floor(others.length / 2);
    return { banks: [...others.slice(0, start), ...banks.filter(isRelevant), ...others.slice(start)], start };
  });
  const [index, setIndex] = useState(start);
  const bank = banks[index];

  useEffect(() => cancelInlineRun, [index]);

  return (
    <>
      <PageTitle>銀行</PageTitle>
      <BankWheel banks={banks} index={index} onChange={setIndex} />
      <BankBoard key={bank.id} bank={bank} />
    </>
  );
}
