import { z } from "zod";

// Tanggal harus berformat YYYY-MM-DD dan benar-benar ada di kalender.
const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine((value) => {
    const [y, m, d] = value.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return (
      date.getUTCFullYear() === y &&
      date.getUTCMonth() === m - 1 &&
      date.getUTCDate() === d
    );
  }, "Tanggal tidak ada di kalender");

const positiveInt = z.coerce
  .number({ invalid_type_error: "Harus berupa angka" })
  .int("Harus bilangan bulat")
  .positive("Harus bilangan bulat positif");

export const auditQuerySchema = z
  .object({
    page: z.coerce.number().int("page harus bilangan bulat").min(1, "page minimal 1").default(1),
    pageSize: z.coerce
      .number()
      .int("pageSize harus bilangan bulat")
      .min(1, "pageSize minimal 1")
      .max(100, "pageSize maksimal 100")
      .default(20),
    action: z.string().min(1).max(50, "action maksimal 50 karakter").optional(),
    targetTable: z.string().min(1).max(50, "targetTable maksimal 50 karakter").optional(),
    targetId: positiveInt.optional(),
    userId: positiveInt.optional(),
    from: dateString.optional(),
    to: dateString.optional(),
  })
  .strict() // parameter yang tidak dikenal ditolak 400
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: "from tidak boleh lebih besar dari to",
    path: ["from"],
  });

export type AuditQuery = z.infer<typeof auditQuerySchema>;