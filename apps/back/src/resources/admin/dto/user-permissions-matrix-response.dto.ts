import type { PermissionScope } from '../../auth/rbac.types';

export class RoleItemDto {
  code!: string;
  label!: string;
}

export class PermissionItemDto {
  code!: string;
  label!: string;
}

export class UserPermissionCellDto {
  code!: string;
  label!: string;
  scope!: PermissionScope;
  allowed!: boolean;
  source!: 'role' | 'none';
}

export class UserPermissionRowDto {
  /** Public user id (integer). Backend uuid is never exposed. */
  userId!: number;
  email!: string;
  name!: string | null;
  firstname!: string | null;
  label!: string;
  roles!: string[];
  hasPublicUserId!: boolean;
  hasInitialRole!: boolean;
  permissions!: UserPermissionCellDto[];
}

export class UserPermissionsMatrixResponseDto {
  roles!: RoleItemDto[];
  permissions!: PermissionItemDto[];
  usersWithoutPublicIdCount!: number;
  usersWithoutRoleCount!: number;
  users!: UserPermissionRowDto[];
}
