import type { Request, Response } from "express";
import { AuditService } from "../services/auditService.ts";
import { getValidated } from "../middlewares/validate.ts";
import type { AuditQuery } from "../schemas/auditSchema.ts";
import type { IdParam } from "../schemas/commonSchema.ts";

export class AuditController {
  private auditService: AuditService;

  constructor(auditService: AuditService = new AuditService()) {
    this.auditService = auditService;
  }

  list = async (_req: Request, res: Response): Promise<void> => {
    const query = getValidated<AuditQuery>(res, "query");
    const data = await this.auditService.list(query);
    res.status(200).json({ status: "success", data });
  };

  detail = async (_req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<IdParam>(res, "params");
    const data = await this.auditService.getById(id);
    res.status(200).json({ status: "success", data });
  };
}