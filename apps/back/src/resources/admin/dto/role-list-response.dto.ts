export class RoleListItemDto {
  id!: string;
  code!: string;
  label!: string;
  isSystem!: boolean;
  level!: number;
  createdAt!: string;
  updatedAt!: string;
}

export class RoleListResponseDto {
  roles!: RoleListItemDto[];
}
