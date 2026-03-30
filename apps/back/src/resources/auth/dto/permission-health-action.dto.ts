import type { PermissionScope } from '../rbac.types';

export class PermissionHealthActionDto {
  code!: string;
  scope!: PermissionScope;
  label!: string;
  allowed!: boolean;
}
