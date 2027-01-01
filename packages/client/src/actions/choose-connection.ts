import { platform, type Connection } from '../platform';
import { useCatcher } from '../store';

export function chooseConnection(connection: Connection) {
  platform().connections?.choose(connection);
  useCatcher.setState({ connection });
}
