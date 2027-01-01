import type { BankInfo } from '@catcher/core';

export const kgi: BankInfo = {
  id: 'kgi',
  code: '809',
  name: '凱基銀行',
  registrationUrl: 'https://www.kgibank.com/creditcard/campaign/registrationlist',
  presets: [
    {
      name: '魔BUY卡行動支付加碼',
      filter: { include: '魔\\s*BUY卡行動支付', exclude: '' },
      opening: { type: 'monthly', days: [1], time: '00:00' },
    },
  ],
};
