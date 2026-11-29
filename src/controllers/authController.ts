import type { Request, Response } from "express";
import { AuthService } from "../services/authService.ts";
import { getValidated } from "../middlewares/validate.ts";
import { getAuthUser } from "../middlewares/auth.ts";
import { getRequestContext } from "../utils/requestContext.ts";   // BARU
import type { LoginInput, RegisterInput } from "../schemas/authSchema.ts";

export class AuthController {
  private authService: AuthService;

  constructor(authService: AuthService = new AuthService()) {
    this.authService = authService;
  }

  register = async (_req: Request, res: Response): Promise<void> => {
    const body = getValidated<RegisterInput>(res, "body");
    const user = await this.authService.register(body);
    res.status(201).json({ status: "success", data: user });
  };

  login = async (req: Request, res: Response): Promise<void> => {   // BARU: menerima req
    const body = getValidated<LoginInput>(res, "body");
    const result = await this.authService.login(body, getRequestContext(req));
    res.status(200).json({ status: "success", data: result });
  };

  me = async (_req: Request, res: Response): Promise<void> => {
    const { id } = getAuthUser(res);
    const user = await this.authService.getMe(id);
    res.status(200).json({ status: "success", data: user });
  };

  // BARU
  logout = async (req: Request, res: Response): Promise<void> => {
    const user = getAuthUser(res);
    await this.authService.logout(user, getRequestContext(req));
    res.status(200).json({ status: "success", data: { message: "Logout berhasil" } });
  };
}