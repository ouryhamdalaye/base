import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import type { Environment } from '../app/env.schema';
import type { RoleListItemDto } from './dto/role-list-response.dto';
import {
  type CreateRoleInput,
  type UpdateRoleInput,
  createRoleSchema,
  updateRoleSchema,
} from './schemas/role.schema';

@Injectable()
export class AdminRolesService {
  private readonly schema: string;
  private readonly logger = new Logger(AdminRolesService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
  ) {
    this.schema = this.configService.get('DATABASE_SCHEMA');
  }

  async findAll(): Promise<RoleListItemDto[]> {
    const rows = await this.dataSource.query<
      Array<{
        id: string;
        code: string;
        label: string;
        is_system: boolean;
        level: number | null;
        created_at: Date;
        updated_at: Date;
      }>
    >(
      `SELECT "id", "code", "label", "isSystem" AS is_system, "level", "createdAt" AS created_at, "updatedAt" AS updated_at
       FROM "${this.schema}"."roles" ORDER BY "level" DESC NULLS LAST, "code"`,
    );
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      label: r.label,
      isSystem: r.is_system,
      level: r.level ?? 0,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    }));
  }

  async create(input: unknown, callerLevel: number): Promise<RoleListItemDto> {
    if (callerLevel < 9) {
      throw new ForbiddenException(
        'Only super_admin or admin can create roles',
      );
    }
    const parsed = createRoleSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.flatten().fieldErrors;
      const msg =
        Object.entries(first)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('; ') || parsed.error.message;
      throw new BadRequestException(msg);
    }
    const { code, label } = parsed.data as CreateRoleInput;

    const existing = await this.dataSource.query<Array<{ code: string }>>(
      `SELECT "code" FROM "${this.schema}"."roles" WHERE "code" = $1 LIMIT 1`,
      [code],
    );
    if (existing.length > 0) {
      throw new ConflictException(`Role with code "${code}" already exists`);
    }

    const inserted = await this.dataSource.query<
      Array<{
        id: string;
        code: string;
        label: string;
        is_system: boolean;
        level: number | null;
        created_at: Date;
        updated_at: Date;
      }>
    >(
      `INSERT INTO "${this.schema}"."roles" ("code", "label", "isSystem", "level")
       VALUES ($1, $2, false, 0)
       RETURNING "id", "code", "label", "isSystem" AS is_system, "level", "createdAt" AS created_at, "updatedAt" AS updated_at`,
      [code, label],
    );
    const r = inserted[0];
    if (!r) throw new BadRequestException('Insert failed');
    return {
      id: r.id,
      code: r.code,
      label: r.label,
      isSystem: r.is_system,
      level: r.level ?? 0,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    };
  }

  async update(
    code: string,
    input: unknown,
    callerLevel: number,
  ): Promise<RoleListItemDto> {
    if (callerLevel < 9) {
      throw new ForbiddenException(
        'Only super_admin or admin can update roles',
      );
    }
    const role = await this.dataSource.query<
      Array<{ id: string; code: string; is_system: boolean; level: number }>
    >(
      `SELECT "id", "code", "isSystem" AS is_system, COALESCE("level", 0) AS level FROM "${this.schema}"."roles" WHERE "code" = $1 LIMIT 1`,
      [code],
    );
    if (role.length === 0) {
      throw new NotFoundException(`Role "${code}" not found`);
    }
    if (role[0]?.is_system) {
      throw new BadRequestException('System roles cannot be modified');
    }
    if (callerLevel <= (role[0]?.level ?? 0)) {
      throw new ForbiddenException(
        'Cannot modify a role with equal or higher hierarchy level',
      );
    }

    const parsed = updateRoleSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.flatten().fieldErrors;
      const msg =
        Object.entries(first)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('; ') || parsed.error.message;
      throw new BadRequestException(msg);
    }
    const { label } = parsed.data as UpdateRoleInput;

    const updated = await this.dataSource.query<
      Array<{
        id: string;
        code: string;
        label: string;
        is_system: boolean;
        level: number | null;
        created_at: string;
        updated_at: string;
      }>
    >(
      `UPDATE "${this.schema}"."roles" SET "label" = $1, "updatedAt" = NOW()
       WHERE "code" = $2
       RETURNING "id", "code", "label", "isSystem" AS is_system, "level", "createdAt" AS created_at, "updatedAt" AS updated_at`,
      [label, code],
    );
    const r = updated[0];
    if (!r) {
      this.logger.error(`Update failed for role ${code}`);
      throw new BadRequestException('Update failed');
    }
    return {
      id: r.id,
      code: r.code,
      label: r.label,
      isSystem: r.is_system,
      level: r.level ?? 0,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async delete(code: string, callerLevel: number): Promise<{ deleted: true }> {
    if (callerLevel < 9) {
      throw new ForbiddenException(
        'Only super_admin or admin can delete roles',
      );
    }
    const role = await this.dataSource.query<
      Array<{ id: string; is_system: boolean; level: number }>
    >(
      `SELECT "id", "isSystem" AS is_system, COALESCE("level", 0) AS level FROM "${this.schema}"."roles" WHERE "code" = $1 LIMIT 1`,
      [code],
    );
    if (role.length === 0) {
      throw new NotFoundException(`Role "${code}" not found`);
    }
    if (role[0]?.is_system) {
      throw new BadRequestException('System roles cannot be deleted');
    }
    if (callerLevel <= (role[0]?.level ?? 0)) {
      throw new ForbiddenException(
        'Cannot delete a role with equal or higher hierarchy level',
      );
    }

    await this.dataSource.query(
      `DELETE FROM "${this.schema}"."roles" WHERE "code" = $1`,
      [code],
    );
    return { deleted: true };
  }
}
