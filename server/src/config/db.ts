import mongoose, { type ClientSession } from 'mongoose';
import { env } from './env';
import { logger } from './logger';

/** The cluster can hold other databases. This app only ever opens this one, whatever the URI says. */
export const DATABASE_NAME = 'ums';

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', 'throw');
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));

  await mongoose.connect(env.MONGODB_URI, { dbName: DATABASE_NAME, serverSelectionTimeoutMS: 10_000 });

  const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') {
    throw new Error('MongoDB must run as a replica set because this app uses transactions. MongoDB Atlas works as is.');
  }

  // Unique indexes carry business rules, so wait for them before serving requests.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  logger.info('MongoDB connected');
}

export const disconnectDatabase = () => mongoose.disconnect();

/** Runs the work in one transaction. The work can run again after a write conflict. */
export function inTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  return mongoose.connection.transaction(work) as Promise<T>;
}
