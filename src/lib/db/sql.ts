import { getTableName, sql, type AnyColumn } from "drizzle-orm";

/**
 * Fully qualified column reference ("table"."column") for correlated subqueries.
 * Drizzle renders bare column names in single-table selects, which makes
 * `inner.col = outer.id` resolve both sides against the inner table.
 */
export function qc(col: AnyColumn) {
  return sql.raw(`"${getTableName(col.table)}"."${col.name}"`);
}
