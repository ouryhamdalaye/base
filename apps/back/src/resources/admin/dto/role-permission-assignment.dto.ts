export class RolePermissionItemDto {
  permissionId!: string;
  permissionCode!: string;
  permissionLabel!: string;
  scope!: string;
}

export class RolePermissionsListResponseDto {
  roleCode!: string;
  permissions!: RolePermissionItemDto[];
}
