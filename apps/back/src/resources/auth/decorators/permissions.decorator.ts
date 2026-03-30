import { SetMetadata } from '@nestjs/common';

import { REQUIRED_PERMISSIONS_KEY } from '../rbac.constants';
import type { PermissionScope } from '../rbac.types';

export type PermissionRequirement = {
  code: string;
  scope?: PermissionScope;
};

export const RequirePermissions = (
  ...requirements: Array<string | PermissionRequirement>
): MethodDecorator & ClassDecorator =>
  SetMetadata(
    REQUIRED_PERMISSIONS_KEY,
    requirements.map((requirement) =>
      typeof requirement === 'string'
        ? ({ code: requirement } as PermissionRequirement)
        : requirement,
    ),
  );
