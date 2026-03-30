import { PermissionHealthActionDto } from './permission-health-action.dto';

export class PermissionHealthResponseDto {
  userId!: number;
  role!: string | null;
  roles!: string[];
  permVersion!: number;
  actions!: PermissionHealthActionDto[];
}
