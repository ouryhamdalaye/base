import { type ExecutionContext, createParamDecorator } from '@nestjs/common';

export const RoleLevel = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): number => {
    const request = ctx.switchToHttp().getRequest<{ roleLevel?: number }>();
    return request.roleLevel ?? 0;
  },
);
