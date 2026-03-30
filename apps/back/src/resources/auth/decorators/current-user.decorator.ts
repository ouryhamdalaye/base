import { type ExecutionContext, createParamDecorator } from '@nestjs/common';

export type AuthenticatedUser = {
  id: string;
  userId: number;
  sessionToken: string;
};

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser | null => {
    const request = ctx.switchToHttp().getRequest<{
      authUser?: AuthenticatedUser;
    }>();
    return request.authUser ?? null;
  },
);
