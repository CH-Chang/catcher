import type { BankInfo } from '@catcher/core';

export const chb: BankInfo = {
  id: 'chb',
  code: '009',
  name: '彰化銀行',
  registrationUrl: 'https://www.bankchb.com/frontend/CampaignLog.html',
  presets: [
    {
      name: 'My樂卡行動支付加碼',
      filter: { include: 'My\\s*樂', exclude: '' },
      opening: { type: 'monthly', days: [1], time: '08:00', closesSameDay: true },
    },
  ],
};
