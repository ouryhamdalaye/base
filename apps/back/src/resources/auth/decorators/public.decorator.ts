import { SetMetadata } from '@nestjs/common';

import { PUBLIC_ROUTE_KEY } from '../rbac.constants';

export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(PUBLIC_ROUTE_KEY, true);
