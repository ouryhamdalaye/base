export class ToggleUserRoleDto {
  /** Public user id (integer). Backend uuid is never sent. */
  userId!: number;
  roleCode!: string;
  enabled!: boolean;
}
