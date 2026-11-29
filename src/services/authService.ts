import { UserRepository } from "../repositories/userRepository.ts";
import type { UserResponseDto } from "../dtos/userDto.ts";
import type { LoginResponseDto } from "../dtos/authDto.ts";
import { AppError } from "../errors/AppError.ts";
import { UnauthorizedError } from "../errors/UnauthorizedError.ts";
import type { LoginInput, RegisterInput } from "../schemas/authSchema.ts";
import { hashPassword, verifyPassword } from "../utils/password.ts";
import { signToken, type AuthUser } from "../utils/jwt.ts";
import type { users } from "../db/schema.ts";
import { AuditService } from "./auditService.ts";                    // BARU
import type { RequestContext } from "../utils/requestContext.ts";     // BARU

type UserRow = typeof users.$inferSelect;

export class AuthService {
  private userRepository: UserRepository;
  private auditService: AuditService;                                // BARU

  constructor(
    userRepository: UserRepository = new UserRepository(),
    auditService: AuditService = new AuditService(),                 // BARU
  ) {
    this.userRepository = userRepository;
    this.auditService = auditService;
  }

  private toDto(row: UserRow): UserResponseDto {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.createdAt,
    };
  }

  async register(input: RegisterInput): Promise<UserResponseDto> {
    // (tidak berubah dari Tugas 4)
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) throw new AppError(409, "Email sudah terdaftar");

    const passwordHash = await hashPassword(input.password);
    const row = await this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "customer",
    });
    if (!row) throw new AppError(500, "User gagal dibuat");
    return this.toDto(row);
  }

  // BARU: parameter ctx berisi ip dan user agent dari request.
  async login(input: LoginInput, ctx: RequestContext): Promise<LoginResponseDto> {
    const row = await this.userRepository.findByEmail(input.email);
    const valid = row ? await verifyPassword(input.password, row.passwordHash) : false;

    // BARU: catat percobaan gagal hanya jika email dikenal, karena userId dibutuhkan.
    if (row && !valid) {
      await this.auditService.record({
        userId: row.id,
        action: "LOGIN",
        targetTable: "USERS",
        targetId: row.id,
        metadata: {
          role: row.role,
          ip_address: ctx.ipAddress,
          user_agent: ctx.userAgent,
          result: "failed",
        },
      });
    }

    if (!row || !valid) throw new UnauthorizedError("Email atau password salah");

    // BARU: catat login sukses.
    await this.auditService.record({
      userId: row.id,
      action: "LOGIN",
      targetTable: "USERS",
      targetId: row.id,
      metadata: {
        role: row.role,
        ip_address: ctx.ipAddress,
        user_agent: ctx.userAgent,
        result: "success",
      },
    });

    const token = signToken({ id: row.id, role: row.role });
    return { token, user: this.toDto(row) };
  }

  async getMe(userId: number): Promise<UserResponseDto> {
    // (tidak berubah dari Tugas 4)
    const row = await this.userRepository.findById(userId);
    if (!row) throw new UnauthorizedError("User tidak ditemukan");
    return this.toDto(row);
  }

  // BARU: logout. JWT bersifat stateless, jadi logout di server hanya mencatat audit.
  async logout(user: AuthUser, ctx: RequestContext): Promise<void> {
    await this.auditService.record({
      userId: user.id,
      action: "LOGOUT",
      targetTable: "USERS",
      targetId: user.id,
      metadata: {
        role: user.role,
        ip_address: ctx.ipAddress,
        user_agent: ctx.userAgent,
        result: "success",
      },
    });
  }
}