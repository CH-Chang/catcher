import { cancelRun, useCatcher } from '@catcher/client';
import { useEffect, useState } from 'react';
import { PageTitle } from '../../app/PageTitle';
import { BankBoard } from './BankBoard';
import { BankWheel } from './BankWheel';

const cancelInlineRun = () => {
  if (useCatcher.getState().run?.isInline) cancelRun();
};

export function BanksPage() {
  const banks = useCatcher((state) => state.banks);
  const [index, setIndex] = useState(0);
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
