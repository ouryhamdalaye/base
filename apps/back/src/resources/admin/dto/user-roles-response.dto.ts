export class UserRoleItemDto {
  id!: string;
  code!: string;
  label!: string;
}

export class UserDetailDto {
  /** Public user id (integer). Backend uuid is never exposed. */
  userId!: number;
  email!: string;
  name!: string | null;
  firstname!: string | null;
}

export class UserListItemDto {
  userId!: number;
  email!: string;
  name!: string | null;
  firstname!: string | null;
}

export class UserRolesResponseDto {
  user!: UserDetailDto;
  roles!: UserRoleItemDto[];
}
