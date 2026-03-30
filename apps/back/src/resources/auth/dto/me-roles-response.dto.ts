export class MeRolesResponseDto {
  roles!: string[];
  /** Max level among the user's roles (for hierarchy checks in UI). */
  roleLevel!: number;
}
