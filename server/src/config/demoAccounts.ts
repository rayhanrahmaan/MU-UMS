import { env, isProduction } from './env';

/** Demo accounts share one password. In production they work only when the owner allows it. */
export const areDemoAccountsAllowed = !isProduction || env.ALLOW_DEMO_ACCOUNTS;

/** The seed gives every demo account an address at example.com. Nobody can own a real one there. */
export const isDemoAccount = ({ email }: { email: string }) => email.endsWith('@example.com');
