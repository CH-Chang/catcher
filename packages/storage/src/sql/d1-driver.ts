import type { SqlDriver, SqlStatement } from './driver';

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  all(): Promise<{ results: unknown[] }>;
}

export interface D1Client<Statement extends D1Statement = D1Statement> {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<unknown>;
}

export function createD1Driver(database: D1Client): SqlDriver {
  const prepare = ({ sql, params }: SqlStatement) => database.prepare(sql).bind(...params);
  return {
    all: async <Row>(statement: SqlStatement) => (await prepare(statement).all()).results as Row[],
    batch: async (statements) => {
      if (statements.length) await database.batch(statements.map(prepare));
    },
  };
}
