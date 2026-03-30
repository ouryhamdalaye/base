- Add RBAC/permission guards for admin API routes.
- **Medium — Role/permission enforcement for admin is not implemented**
  - `AdminModule` exists but no guards/controllers/role checks visible.
  
```1:4:base/apps/back/src/resources/admin/admin.module.ts
import { Module } from '@nestjs/common';

@Module({})
export class AdminModule {}
```

---

***************

### 6. Protect Backend Routes

Use the decorators from `@thallesp/nestjs-better-auth`:

```typescript
import { Controller, Get } from '@nestjs/common';
import { Session, UserSession, AllowAnonymous } from '@thallesp/nestjs-better-auth';

@Controller('users')
export class UsersController {
  @Get('me')
  async getProfile(@Session() session: UserSession) {
    return { user: session.user };
  }

  @Get('public')
  @AllowAnonymous()
  async getPublicData() {
    return { message: 'Public route' };
  }
}
```

### 7. Enhance role management