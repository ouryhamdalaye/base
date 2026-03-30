import { z } from 'zod';

export declare const PASSWORD_POLICY: {
  readonly minLength: 8;
  readonly maxLength: 128;
  readonly requireUppercase: true;
  readonly requireLowercase: true;
  readonly requireNumber: true;
  readonly requireSpecial: true;
  readonly specialCharacters: string;
};

export declare const PASSWORD_POLICY_ERROR_CODES: {
  readonly min_length: 'min_length';
  readonly max_length: 'max_length';
  readonly uppercase: 'uppercase';
  readonly lowercase: 'lowercase';
  readonly number: 'number';
  readonly special: 'special';
};

export type PasswordPolicyErrorCode =
  (typeof PASSWORD_POLICY_ERROR_CODES)[keyof typeof PASSWORD_POLICY_ERROR_CODES];

export interface PasswordPolicyError {
  code: PasswordPolicyErrorCode;
  message: PasswordPolicyErrorCode;
}

export declare const passwordSchema: z.ZodString;

export declare function validatePassword(password: string): PasswordPolicyError[];
export declare function getPasswordPolicyDescription(): string;
export declare function getPasswordComplexityError(password: string): string | null;
