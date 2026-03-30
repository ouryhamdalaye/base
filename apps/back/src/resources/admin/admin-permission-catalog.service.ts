import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import type { Environment } from '../app/env.schema';
import type { PermissionListItemDto } from './dto/permission-list-item.dto';
import {
  type CreatePermissionInput,
  type UpdatePermissionInput,
  createPermissionSchema,
  updatePermissionSchema,
} from './schemas/permission.schema';

@Injectable()
export class AdminPermissionCatalogService {
  private readonly schema: string;

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
  ) {
    this.schema = this.configService.get('DATABASE_SCHEMA');
  }

  async findAll(): Promise<PermissionListItemDto[]> {
    const rows = await this.dataSource.query<
      Array<{
        id: string;
        code: string;
        label: string;
        module: string;
        action: string;
        is_system: boolean;
        created_at: Date;
        updated_at: Date;
      }>
    >(
      `SELECT "id", "code", "label", "module", "action", "isSystem" AS is_system, "createdAt" AS created_at, "updatedAt" AS updated_at
       FROM "${this.schema}"."permissions" ORDER BY "isSystem" DESC, "code"`,
    );
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      label: r.label,
      module: r.module,
      action: r.action,
      isSystem: r.is_system,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    }));
  }

  async create(
    input: unknown,
    callerLevel: number,
  ): Promise<PermissionListItemDto> {
    if (callerLevel < 9) {
      throw new ForbiddenException(
        'Only super_admin or admin can create permissions',
      );
    }
    const parsed = createPermissionSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.flatten().fieldErrors;
      const msg =
        Object.entries(first)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('; ') || parsed.error.message;
      throw new BadRequestException(msg);
    }
    const { code, label } = parsed.data as CreatePermissionInput;
    const [module, action] = code.split('.');

    const existing = await this.dataSource.query<Array<{ code: string }>>(
      `SELECT "code" FROM "${this.schema}"."permissions" WHERE "code" = $1 LIMIT 1`,
      [code],
    );
    if (existing.length > 0) {
      throw new ConflictException(
        `Permission with code "${code}" already exists`,
      );
    }

    const inserted = await this.dataSource.query<
      Array<{
        id: string;
        code: string;
        label: string;
        module: string;
        action: string;
        is_system: boolean;
        created_at: Date;
        updated_at: Date;
      }>
    >(
      `INSERT INTO "${this.schema}"."permissions" ("code", "label", "module", "action", "isSystem")
       VALUES ($1, $2, $3, $4, false)
       RETURNING "id", "code", "label", "module", "action", "isSystem" AS is_system, "createdAt" AS created_at, "updatedAt" AS updated_at`,
      [code, label, module, action],
    );
    const r = inserted[0];
    if (!r) throw new BadRequestException('Insert failed');
    return {
      id: r.id,
      code: r.code,
      label: r.label,
      module: r.module,
      action: r.action,
      isSystem: r.is_system,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    };
  }

  async update(
    code: string,
    input: unknown,
    callerLevel: number,
  ): Promise<PermissionListItemDto> {
    if (callerLevel < 9) {
      throw new ForbiddenException(
        'Only super_admin or admin can update permissions',
      );
    }
    const perm = await this.dataSource.query<
      Array<{ id: string; code: string; is_system: boolean }>
    >(
      `SELECT "id", "code", "isSystem" AS is_system FROM "${this.schema}"."permissions" WHERE "code" = $1 LIMIT 1`,
      [code],
    );
    if (perm.length === 0) {
      throw new NotFoundException(`Permission "${code}" not found`);
    }
    if (perm[0]?.is_system) {
      throw new BadRequestException('System permissions cannot be modified');
    }

    const parsed = updatePermissionSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.flatten().fieldErrors;
      const msg =
        Object.entries(first)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('; ') || parsed.error.message;
      throw new BadRequestException(msg);
    }
    const { label } = parsed.data as UpdatePermissionInput;

    const updated = await this.dataSource.query<
      Array<{
        id: string;
        code: string;
        label: string;
        module: string;
        action: string;
        is_system: boolean;
        created_at: string;
        updated_at: string;
      }>
    >(
      `UPDATE "${this.schema}"."permissions" SET "label" = $1, "updatedAt" = NOW()
       WHERE "code" = $2
       RETURNING "id", "code", "label", "module", "action", "isSystem" AS is_system, "createdAt" AS created_at, "updatedAt" AS updated_at`,
      [label, code],
    );
    const r = updated[0];
    if (!r) throw new BadRequestException('Update failed');
    return {
      id: r.id,
      code: r.code,
      label: r.label,
      module: r.module,
      action: r.action,
      isSystem: r.is_system,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async delete(code: string, callerLevel: number): Promise<{ deleted: true }> {
    if (callerLevel < 9) {
      throw new ForbiddenException(
        'Only super_admin or admin can delete permissions',
      );
    }
    const perm = await this.dataSource.query<
      Array<{ id: string; is_system: boolean }>
    >(
      `SELECT "id", "isSystem" AS is_system FROM "${this.schema}"."permissions" WHERE "code" = $1 LIMIT 1`,
      [code],
    );
    if (perm.length === 0) {
      throw new NotFoundException(`Permission "${code}" not found`);
    }
    if (perm[0]?.is_system) {
      throw new BadRequestException('System permissions cannot be deleted');
    }

    await this.dataSource.query(
      `DELETE FROM "${this.schema}"."permissions" WHERE "code" = $1`,
      [code],
    );
    return { deleted: true };
  }
}
