import { useCatcher } from '../store';

export const askToLeave = () => useCatcher.setState({ isLeaving: true });
