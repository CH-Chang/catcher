import { CatcherError, isBirthday, isIdNumber, type Identity } from '@catcher/core';
import { showToast, track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';

export const saveIdentity = (input: Identity) =>
  track('save-identity', async () => {
    const identity = { ...input, idNumber: input.idNumber.trim().toUpperCase() };
    if (!isIdNumber(identity.idNumber)) throw new CatcherError('invalid', '身分證字號不正確');
    if (!isBirthday(identity.birthday)) throw new CatcherError('invalid', '生日不正確');
    await platform().vault.save(identity);
    useCatcher.setState({ identity });
    showToast('success', '登錄資料已存在這台裝置');
  });
