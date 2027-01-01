import { guardRun, verifyCode } from '../run-flow';

export const submitCode = (code: string) => guardRun((signal) => verifyCode(signal, code));
