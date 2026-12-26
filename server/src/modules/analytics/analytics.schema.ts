import { z } from 'zod';
import { objectId } from '../../utils/validation';

/** Without a semester the active one is used. Without a department all of them count. */
export const analyticsQuery = z.object({ semester: objectId.optional(), department: objectId.optional() });
