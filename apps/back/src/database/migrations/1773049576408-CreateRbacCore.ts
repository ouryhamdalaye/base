import type { MigrationInterface, QueryRunner } from 'typeorm';

type SeedRole =
  | 'super_admin'
  | 'admin'
  | 'staff'
  | 'staff_assistant'
  | 'accountant'
  | 'student'
  | 'viewer';
type Scope = 'own' | 'team' | 'site' | 'all';

const PERMISSION_CODES = [
  { code: 'users.read', label: 'List Users' },
  { code: 'users.create', label: 'Create User' },
  { code: 'users.update', label: 'Update User' },
  { code: 'users.delete', label: 'Delete User' },
  { code: 'registrations.read', label: 'List Registrations' },
  { code: 'registrations.create', label: 'Create Registration' },
  { code: 'registrations.update', label: 'Update Registration' },
  { code: 'registrations.delete', label: 'Delete Registration' },
  { code: 'reports.read', label: 'List Reports' },
  { code: 'reports.create', label: 'Create Report' },
  { code: 'reports.update', label: 'Update Report' },
  { code: 'reports.delete', label: 'Delete Report' },
  { code: 'payments.read', label: 'List Payments' },
  { code: 'payments.create', label: 'Create Payment' },
  { code: 'payments.update', label: 'Update Payment' },
  { code: 'payments.delete', label: 'Delete Payment' },
  { code: 'files.read', label: 'List Files' },
  { code: 'files.create', label: 'Create File' },
  { code: 'files.update', label: 'Update File' },
  { code: 'files.delete', label: 'Delete File' },
  { code: 'admin.read', label: 'List Admins' },
  { code: 'admin.create', label: 'Create Admin' },
  { code: 'admin.update', label: 'Update Admin' },
  { code: 'admin.delete', label: 'Delete Admin' },
] as const;

const ROLE_SEED: Array<{ code: SeedRole; label: string }> = [
  { code: 'admin', label: 'Administrator' },
  { code: 'staff', label: 'Staff' },
  { code: 'super_admin', label: 'Super Admin' },
  { code: 'staff_assistant', label: 'Staff Assistant' },
  { code: 'accountant', label: 'Accountant' },
  { code: 'student', label: 'Student' },
  { code: 'viewer', label: 'Viewer' },
];

const ROLE_PERMISSION_SEED: Array<{
  role: SeedRole;
  permission: string;
  permissionLabel: string;
  scope: Scope;
}> = [
  ...PERMISSION_CODES.map((permission) => ({
    role: 'admin' as const,
    permission: permission.code,
    permissionLabel: permission.label,
    scope: 'all' as const,
  })),
  {
    role: 'staff',
    permission: 'users.read',
    permissionLabel: 'List Users',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'users.update',
    permissionLabel: 'Update User',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'registrations.read',
    permissionLabel: 'List Registrations',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'registrations.create',
    permissionLabel: 'Create Registration',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'registrations.update',
    permissionLabel: 'Update Registration',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'reports.read',
    permissionLabel: 'List Reports',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'reports.create',
    permissionLabel: 'Create Report',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'payments.read',
    permissionLabel: 'List Payments',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'payments.create',
    permissionLabel: 'Create Payment',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'payments.update',
    permissionLabel: 'Update Payment',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'files.read',
    permissionLabel: 'List Files',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'files.create',
    permissionLabel: 'Create File',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'files.update',
    permissionLabel: 'Update File',
    scope: 'site',
  },
  {
    role: 'staff',
    permission: 'admin.read',
    permissionLabel: 'List Admins',
    scope: 'site',
  },
  ...PERMISSION_CODES.map((permission) => ({
    role: 'super_admin' as const,
    permission: permission.code,
    permissionLabel: permission.label,
    scope: 'all' as const,
  })),
  {
    role: 'staff_assistant',
    permission: 'users.read',
    permissionLabel: 'List Users',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'users.update',
    permissionLabel: 'Update User',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'registrations.read',
    permissionLabel: 'List Registrations',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'registrations.create',
    permissionLabel: 'Create Registration',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'registrations.update',
    permissionLabel: 'Update Registration',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'reports.read',
    permissionLabel: 'List Reports',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'reports.create',
    permissionLabel: 'Create Report',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'payments.read',
    permissionLabel: 'List Payments',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'payments.create',
    permissionLabel: 'Create Payment',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'payments.update',
    permissionLabel: 'Update Payment',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'files.read',
    permissionLabel: 'List Files',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'files.create',
    permissionLabel: 'Create File',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'files.update',
    permissionLabel: 'Update File',
    scope: 'site',
  },
  {
    role: 'staff_assistant',
    permission: 'admin.read',
    permissionLabel: 'List Admins',
    scope: 'site',
  },
  {
    role: 'accountant',
    permission: 'payments.read',
    permissionLabel: 'List Payments',
    scope: 'site',
  },
  {
    role: 'accountant',
    permission: 'payments.create',
    permissionLabel: 'Create Payment',
    scope: 'site',
  },
  {
    role: 'accountant',
    permission: 'payments.update',
    permissionLabel: 'Update Payment',
    scope: 'site',
  },
  {
    role: 'accountant',
    permission: 'reports.read',
    permissionLabel: 'List Reports',
    scope: 'site',
  },
  {
    role: 'accountant',
    permission: 'reports.create',
    permissionLabel: 'Create Report',
    scope: 'site',
  },
  {
    role: 'accountant',
    permission: 'registrations.read',
    permissionLabel: 'List Registrations',
    scope: 'site',
  },
  {
    role: 'accountant',
    permission: 'files.read',
    permissionLabel: 'List Files',
    scope: 'site',
  },
  {
    role: 'student',
    permission: 'users.read',
    permissionLabel: 'List Users',
    scope: 'own',
  },
  {
    role: 'student',
    permission: 'registrations.read',
    permissionLabel: 'List Registrations',
    scope: 'own',
  },
  {
    role: 'student',
    permission: 'reports.read',
    permissionLabel: 'List Reports',
    scope: 'own',
  },
  {
    role: 'student',
    permission: 'payments.read',
    permissionLabel: 'List Payments',
    scope: 'own',
  },
  {
    role: 'student',
    permission: 'files.read',
    permissionLabel: 'List Files',
    scope: 'own',
  },
  {
    role: 'viewer',
    permission: 'users.read',
    permissionLabel: 'List Users',
    scope: 'own',
  },
  {
    role: 'viewer',
    permission: 'registrations.read',
    permissionLabel: 'List Registrations',
    scope: 'own',
  },
  {
    role: 'viewer',
    permission: 'reports.read',
    permissionLabel: 'List Reports',
    scope: 'own',
  },
  {
    role: 'viewer',
    permission: 'payments.read',
    permissionLabel: 'List Payments',
    scope: 'own',
  },
  {
    role: 'viewer',
    permission: 'files.read',
    permissionLabel: 'List Files',
    scope: 'own',
  },
];

export class CreateRbacCore1773049576408 implements MigrationInterface {
  name = 'CreateRbacCore1773049576408';

  private getSchema(queryRunner: QueryRunner): string {
    const schema = (queryRunner.connection.options as { schema?: string })
      .schema;
    return schema ?? 'base';
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "${s}"."permissions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "code" text NOT NULL UNIQUE,
        "label" text NOT NULL,
        "module" text NOT NULL,
        "action" text NOT NULL,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "${s}"."roles" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "code" text NOT NULL UNIQUE,
        "label" text NOT NULL,
        "isSystem" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "${s}"."role_permissions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "roleId" uuid NOT NULL REFERENCES "${s}"."roles"("id") ON DELETE CASCADE,
        "permissionId" uuid NOT NULL REFERENCES "${s}"."permissions"("id") ON DELETE CASCADE,
        "scope" text NOT NULL DEFAULT 'all',
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "chk_role_permissions_scope" CHECK ("scope" IN ('own','team','site','all')),
        CONSTRAINT "uq_role_permissions_role_permission" UNIQUE ("roleId", "permissionId")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "${s}"."user_roles" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" text NOT NULL REFERENCES "${s}"."user"("id") ON DELETE CASCADE,
        "roleId" uuid NOT NULL REFERENCES "${s}"."roles"("id") ON DELETE CASCADE,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "uq_user_roles_user_role" UNIQUE ("userId", "roleId")
      )
    `);

    for (const permissionCode of PERMISSION_CODES) {
      const [module, action] = permissionCode.code.split('.');
      await queryRunner.query(
        `
        INSERT INTO "${s}"."permissions" ("code", "label", "module", "action")
        VALUES ($1, $2, $3, $4)
        ON CONFLICT ("code") DO UPDATE
        SET "label" = EXCLUDED."label",
            "module" = EXCLUDED."module",
            "action" = EXCLUDED."action",
            "updatedAt" = now()
      `,
        [permissionCode.code, permissionCode.label, module, action],
      );
    }

    for (const role of ROLE_SEED) {
      await queryRunner.query(
        `
        INSERT INTO "${s}"."roles" ("code", "label", "isSystem")
        VALUES ($1, $2, true)
        ON CONFLICT ("code") DO UPDATE
        SET "label" = EXCLUDED."label",
            "isSystem" = true,
            "updatedAt" = now()
      `,
        [role.code, role.label],
      );
    }

    for (const assignment of ROLE_PERMISSION_SEED) {
      await queryRunner.query(
        `
        INSERT INTO "${s}"."role_permissions" ("roleId", "permissionId", "scope")
        SELECT r."id", p."id", $3::text
        FROM "${s}"."roles" r
        JOIN "${s}"."permissions" p ON p."code" = $2
        WHERE r."code" = $1
        ON CONFLICT ("roleId", "permissionId")
        DO UPDATE SET "scope" = EXCLUDED."scope", "updatedAt" = now()
      `,
        [assignment.role, assignment.permission, assignment.scope],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    await queryRunner.query(`DROP TABLE IF EXISTS "${s}"."user_roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "${s}"."role_permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "${s}"."roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "${s}"."permissions"`);
  }
}
