import { z } from 'zod';
import { ACTIVATION_CODE_LENGTH, cleanActivationCode, findPasswordProblem, PASSWORD_MAX_LENGTH, PORTALS } from '@ums/shared';

export const loginSchema = z.object({
  portal: z.enum(PORTALS),
  identifier: z.string().trim().min(1, 'Enter your ID or email').max(254),
  password: z.string().min(1, 'Enter your password').max(PASSWORD_MAX_LENGTH),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const activationCodeSchema = z.object({
  loginId: z.string().trim().min(1, 'Enter your ID').max(40),
  code: z
    .string()
    .max(40)
    .refine((value) => cleanActivationCode(value).length === ACTIVATION_CODE_LENGTH, 'Enter the 8 characters of the code'),
});
export type ActivationCodeInput = z.infer<typeof activationCodeSchema>;

export const activateSchema = activationCodeSchema
  .extend({ password: z.string().max(PASSWORD_MAX_LENGTH) })
  .superRefine(({ loginId, password }, context) => {
    const message = findPasswordProblem(password, loginId);
    if (message) context.addIssue({ code: 'custom', path: ['password'], message });
  });
export type ActivateInput = z.infer<typeof activateSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(PASSWORD_MAX_LENGTH),
    // The service checks the password rules, because they need the ID of the account.
    newPassword: z.string().min(1, 'Enter a new password').max(PASSWORD_MAX_LENGTH),
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ['newPassword'],
    message: 'Choose a password that differs from the current one',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
