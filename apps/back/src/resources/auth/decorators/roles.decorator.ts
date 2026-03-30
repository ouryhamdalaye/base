import { SetMetadata } from '@nestjs/common';

import { REQUIRED_ROLES_KEY } from '../rbac.constants';

export const RequireRoles = (
  ...roles: string[]
): MethodDecorator & ClassDecorator => SetMetadata(REQUIRED_ROLES_KEY, roles);
