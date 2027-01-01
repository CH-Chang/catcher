import { guardRun, requestCode } from '../run-flow';

export const refreshCode = () => guardRun((signal) => requestCode(signal));
