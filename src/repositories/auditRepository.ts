import { and, count, desc, eq, gte, lt, type SQL } from "drizzle-orm";
import { getDb } from "../db/index.ts";
import { auditLogs, users } from "../db/schema.ts";

export interface InsertAuditInput {
  userId: number;
  action: string;
  targetTable: string;
  targetId: number;
  metadata: Record<string, unknown>;
}

export interface AuditFilter {
  action?: string;
  targetTable?: string;
  targetId?: number;
  userId?: number;
  fromDate?: Date; // batas awal, inklusif
  toDate?: Date;   // batas akhir, eksklusif (awal hari berikutnya)
}

export class AuditRepository {
  // Hanya INSERT. Tidak ada method update atau delete untuk audit.
  async insert(input: InsertAuditInput): Promise<void> {
    const db = await getDb();
    await db.insert(auditLogs).values({
      userId: input.userId,
      action: input.action,
      targetTable: input.targetTable,
      targetId: input.targetId,
      metadata: JSON.stringify(input.metadata),
    });
  }

  private buildWhere(filter: AuditFilter): SQL | undefined {
    const conditions: SQL[] = [];
    if (filter.action) conditions.push(eq(auditLogs.action, filter.action));
    if (filter.targetTable) conditions.push(eq(auditLogs.targetTable, filter.targetTable));
    if (filter.targetId !== undefined) conditions.push(eq(auditLogs.targetId, filter.targetId));
    if (filter.userId !== undefined) conditions.push(eq(auditLogs.userId, filter.userId));
    if (filter.fromDate) conditions.push(gte(auditLogs.createdAt, filter.fromDate));
    if (filter.toDate) conditions.push(lt(auditLogs.createdAt, filter.toDate));
    return conditions.length > 0 ? and(...conditions) : undefined;
  }

  // Daftar dengan pagination di database. userName dan userEmail diambil lewat join ke USERS.
  async findPage(filter: AuditFilter, page: number, pageSize: number) {
    const db = await getDb();
    const where = this.buildWhere(filter);

    const items = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        userEmail: users.email,
        action: auditLogs.action,
        targetTable: auditLogs.targetTable,
        targetId: auditLogs.targetId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .innerJoin(users, eq(users.id, auditLogs.userId))
      .where(where)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .offset((page - 1) * pageSize)
      .fetch(pageSize);

    const [{ total }] = await db
      .select({ total: count() })
      .from(auditLogs)
      .innerJoin(users, eq(users.id, auditLogs.userId))
      .where(where);

    return { items, total: Number(total) };
  }

  async findById(id: number) {
    const db = await getDb();
    const rows = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        userEmail: users.email,
        action: auditLogs.action,
        targetTable: auditLogs.targetTable,
        targetId: auditLogs.targetId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .innerJoin(users, eq(users.id, auditLogs.userId))
      .where(eq(auditLogs.id, id));
    return rows[0];
  }
}