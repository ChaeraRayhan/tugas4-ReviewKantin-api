import type { Request } from "express";

export interface RequestContext {
  ipAddress: string;
  userAgent: string;
}

// Mengambil IP dan user agent dari request HTTP.
// Nilai tidak berasal dari body, sehingga tidak bisa dipalsukan oleh klien.
export function getRequestContext(req: Request): RequestContext {
  const ipAddress = req.ip ?? req.socket.remoteAddress ?? "unknown";
  const userAgent = (req.get("user-agent") ?? "unknown").slice(0, 255);
  return { ipAddress, userAgent };
}