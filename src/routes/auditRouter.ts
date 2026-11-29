import { Router } from "express";
import { AuditController } from "../controllers/auditController.ts";
import { validate } from "../middlewares/validate.ts";
import { authenticate, requireRole } from "../middlewares/auth.ts";
import { auditQuerySchema } from "../schemas/auditSchema.ts";
import { idParamSchema } from "../schemas/commonSchema.ts";

const auditRouter = Router();
const auditController = new AuditController();

// Urutan: authenticate (401) -> requireRole (403) -> validate (400) -> controller.
// Semua endpoint audit hanya untuk admin.
auditRouter.use(authenticate, requireRole("admin"));

auditRouter.get("/", validate(auditQuerySchema, "query"), auditController.list);
auditRouter.get("/:id", validate(idParamSchema, "params"), auditController.detail);

export { auditRouter };