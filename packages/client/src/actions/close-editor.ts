import { useCatcher } from '../store';

export const closeEditor = () => useCatcher.setState({ draft: null });
