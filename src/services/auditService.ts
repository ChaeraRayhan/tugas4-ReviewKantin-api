import { AuditRepository, type AuditFilter } from "../repositories/auditRepository.ts";
import { NotFoundError } from "../errors/NotFoundError.ts";
import type { AuditQuery } from "../schemas/auditSchema.ts";
import type { InsertAuditInput } from "../repositories/auditRepository.ts";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Dianggap tanggal UTC. Batas awal hari = 00:00:00 UTC pada tanggal tersebut.
function startOfDayUtc(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function parseMetadata(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw; // data lama yang bukan JSON tetap bisa ditampilkan
  }
}

function toDto(row: {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  action: string;
  targetTable: string;
  targetId: number;
  metadata: string | null;
  createdAt: unknown;
}) {
  return {
    id: row.id,
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    action: row.action,
    targetTable: row.targetTable,
    targetId: row.targetId,
    metadata: parseMetadata(row.metadata),
    createdAt: row.createdAt,
  };
}

export class AuditService {
  constructor(private readonly repository: AuditRepository = new AuditRepository()) {}

  // Best-effort: kegagalan menulis audit hanya dicatat di log server.
  // Dipanggil dari login dan logout agar kegagalan audit tidak menggagalkan autentikasi.
  async record(input: InsertAuditInput): Promise<void> {
    try {
      await this.repository.insert(input);
    } catch (error) {
      console.error("Audit gagal ditulis:", error);
    }
  }

  async list(query: AuditQuery) {
    const filter: AuditFilter = {
      action: query.action,
      targetTable: query.targetTable,
      targetId: query.targetId,
      userId: query.userId,
      fromDate: query.from ? startOfDayUtc(query.from) : undefined,
      toDate: query.to
        ? new Date(startOfDayUtc(query.to).getTime() + ONE_DAY_MS)
        : undefined,
    };

    const { items, total } = await this.repository.findPage(filter, query.page, query.pageSize);

    return {
      items: items.map(toDto),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }

  async getById(id: number) {
    const row = await this.repository.findById(id);
    if (!row) throw new NotFoundError("Catatan audit tidak ditemukan");
    return toDto(row);
  }
}