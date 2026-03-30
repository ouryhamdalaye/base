export class ToggleUserRoleResponseDto {
  ok!: boolean;
  code?:
    | 'INVALID_INPUT'
    | 'USER_NOT_FOUND'
    | 'ROLE_NOT_FOUND'
    | 'MISSING_INITIAL_ROLE'
    | 'TOGGLE_FAILED';
  message?: string;
}
