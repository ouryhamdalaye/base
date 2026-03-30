const { z } = require('zod');

const PASSWORD_POLICY = {
  minLength: 8,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: true,
  specialCharacters: '!@#$%^&*()_+-=[]{}|;:\'",.<>?/`~',
};

const PASSWORD_POLICY_ERROR_CODES = {
  min_length: 'min_length',
  max_length: 'max_length',
  uppercase: 'uppercase',
  lowercase: 'lowercase',
  number: 'number',
  special: 'special',
};

const SPECIAL_CHARS_REGEX = new RegExp(
  `[${PASSWORD_POLICY.specialCharacters.replace(/[\]\\-]/g, '\\$&')}]`,
);

const passwordSchema = z
  .string()
  .min(PASSWORD_POLICY.minLength, { message: PASSWORD_POLICY_ERROR_CODES.min_length })
  .max(PASSWORD_POLICY.maxLength, { message: PASSWORD_POLICY_ERROR_CODES.max_length })
  .superRefine((val, ctx) => {
    if (PASSWORD_POLICY.requireUppercase && !/[A-Z]/.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: PASSWORD_POLICY_ERROR_CODES.uppercase,
      });
    }
    if (PASSWORD_POLICY.requireLowercase && !/[a-z]/.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: PASSWORD_POLICY_ERROR_CODES.lowercase,
      });
    }
    if (PASSWORD_POLICY.requireNumber && !/\d/.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: PASSWORD_POLICY_ERROR_CODES.number,
      });
    }
    if (PASSWORD_POLICY.requireSpecial && !SPECIAL_CHARS_REGEX.test(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: PASSWORD_POLICY_ERROR_CODES.special,
      });
    }
  });

function issueToCode(issue) {
  if (issue.code === 'too_small') return PASSWORD_POLICY_ERROR_CODES.min_length;
  if (issue.code === 'too_big') return PASSWORD_POLICY_ERROR_CODES.max_length;
  if (issue.code === 'custom' && typeof issue.message === 'string') {
    return issue.message;
  }
  return PASSWORD_POLICY_ERROR_CODES.min_length;
}

function validatePassword(password) {
  const result = passwordSchema.safeParse(password);
  if (result.success) return [];
  return result.error.issues.map((issue) => {
    const code = issueToCode(issue);
    return { code, message: code };
  });
}

function getPasswordPolicyDescription() {
  const parts = [`${PASSWORD_POLICY.minLength}-${PASSWORD_POLICY.maxLength} characters`];
  if (PASSWORD_POLICY.requireUppercase) parts.push('one uppercase letter');
  if (PASSWORD_POLICY.requireLowercase) parts.push('one lowercase letter');
  if (PASSWORD_POLICY.requireNumber) parts.push('one number');
  if (PASSWORD_POLICY.requireSpecial) parts.push('one special character');
  return parts.join(', ');
}

function getPasswordComplexityError(password) {
  const issues = validatePassword(password);
  const complexityIssue = issues.find(
    (issue) =>
      issue.code === PASSWORD_POLICY_ERROR_CODES.uppercase ||
      issue.code === PASSWORD_POLICY_ERROR_CODES.lowercase ||
      issue.code === PASSWORD_POLICY_ERROR_CODES.number ||
      issue.code === PASSWORD_POLICY_ERROR_CODES.special,
  );

  if (!complexityIssue) return null;

  if (complexityIssue.code === PASSWORD_POLICY_ERROR_CODES.uppercase) {
    return 'Password must include at least one uppercase letter.';
  }
  if (complexityIssue.code === PASSWORD_POLICY_ERROR_CODES.lowercase) {
    return 'Password must include at least one lowercase letter.';
  }
  if (complexityIssue.code === PASSWORD_POLICY_ERROR_CODES.number) {
    return 'Password must include at least one number.';
  }
  if (complexityIssue.code === PASSWORD_POLICY_ERROR_CODES.special) {
    return 'Password must include at least one special character.';
  }

  return null;
}

module.exports = {
  PASSWORD_POLICY,
  PASSWORD_POLICY_ERROR_CODES,
  passwordSchema,
  validatePassword,
  getPasswordPolicyDescription,
  getPasswordComplexityError,
};
