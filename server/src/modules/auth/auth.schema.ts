import { z } from 'zod';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, PORTALS } from '@ums/shared';

export const loginSchema = z.object({
  portal: z.enum(PORTALS),
  identifier: z.string().trim().min(1, 'Enter your ID or email').max(254),
  password: z.string().min(1, 'Enter your password').max(PASSWORD_MAX_LENGTH),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(PASSWORD_MAX_LENGTH),
    newPassword: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
      .max(PASSWORD_MAX_LENGTH)
      .regex(/\p{L}/u, 'Use at least one letter')
      .regex(/\d/, 'Use at least one number'),
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ['newPassword'],
    message: 'Choose a password that differs from the current one',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
