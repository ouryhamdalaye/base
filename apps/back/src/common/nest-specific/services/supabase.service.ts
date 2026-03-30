import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { Environment } from 'resources/app/env.schema';

@Injectable()
export class SupabaseService {
  readonly client: SupabaseClient;
  private readonly logger = new Logger(SupabaseService.name);

  constructor(private configService: ConfigService<Environment, true>) {
    const supabaseUrl = this.configService.get('SUPABASE_URL');
    const serviceRoleKey = this.configService.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error(
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for SupabaseService',
      );
    }

    this.client = createClient(supabaseUrl, serviceRoleKey);
  }

  /**
   * Get email for an auth user id. Returns null if user not found.
   */
  async getEmailByAuthUserId(authUserId: string): Promise<string | null> {
    const { data, error } =
      await this.client.auth.admin.getUserById(authUserId);
    if (error || !data.user?.email) return null;
    return data.user.email;
  }

  /**
   * Add a role to a user's app_metadata.roles. No-op if user already has the role.
   */
  async addRole(userId: string, role: string): Promise<void> {
    const { data, error } = await this.client.auth.admin.getUserById(userId);

    if (error || !data.user) {
      this.logger.error(`Failed to get user ${userId}:`, error);
      throw error ?? new Error('Failed to get user');
    }

    const appMeta = (data.user.app_metadata ?? {}) as Record<string, unknown>;
    const currentRoles = (appMeta.roles ?? []) as string[];

    if (currentRoles.includes(role)) {
      this.logger.warn(`User ${userId} already has role ${role}`);
      return;
    }

    const newRoles = [...new Set([...currentRoles, role])];

    const { error: updateError } = await this.client.auth.admin.updateUserById(
      userId,
      {
        app_metadata: {
          ...appMeta,
          roles: newRoles,
        },
      },
    );

    if (updateError) {
      this.logger.error(
        `Failed to update user ${userId} to ${newRoles.join(', ')}`,
        updateError,
      );
      throw updateError ?? new Error('Failed to update user');
    }
  }
}
