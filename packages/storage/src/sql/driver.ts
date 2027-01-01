export type SqlValue = string | number | null;

export interface SqlStatement {
  sql: string;
  params: SqlValue[];
}

export interface SqlDriver {
  all<Row>(statement: SqlStatement): Promise<Row[]>;
  batch(statements: SqlStatement[]): Promise<void>;
}

export const sql = (parts: TemplateStringsArray, ...params: SqlValue[]): SqlStatement => ({
  sql: parts.join('?'),
  params,
});
