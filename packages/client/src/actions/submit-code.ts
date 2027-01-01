import { enterCode, guardRun } from '../run-flow';

export const submitCode = (code: string) => guardRun((signal) => enterCode(signal, code));
