import { useCatcher } from '../store';

export const stayInApp = () => useCatcher.setState({ isLeaving: false });
