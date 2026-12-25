import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { FieldIssue } from '@ums/shared';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { logger } from '../config/logger';
import { AppError, notFound } from '../utils/errors';

const fieldNames: Record<string, string> = {
  loginId: 'login ID',
  studentId: 'student ID',
  employeeId: 'employee ID',
  idCode: 'student ID code',
  short: 'short name',
};

function toAppError(error: unknown): AppError | null {
  if (error instanceof AppError) return error;

  if (error instanceof ZodError) {
    const details: FieldIssue[] = error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return new AppError(400, 'VALIDATION_ERROR', 'Check the highlighted fields', details);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const details: FieldIssue[] = Object.values(error.errors).map((item) => ({
      path: item.path,
      message: item.message,
    }));
    return new AppError(400, 'VALIDATION_ERROR', 'Check the highlighted fields', details);
  }

  const { code, keyPattern, status, type } = error as {
    code?: unknown;
    keyPattern?: Record<string, unknown>;
    status?: unknown;
    type?: unknown;
  };
  if (code === 11000) {
    const path = Object.keys(keyPattern ?? {})[0] ?? '';
    const message = path ? `This ${fieldNames[path] ?? path} is already in use` : 'This record already exists';
    return new AppError(409, 'DUPLICATE', message, [{ path, message }]);
  }

  // Errors from express.json()
  if (type === 'entity.too.large') return new AppError(413, 'TOO_LARGE', 'The request is too large');
  if (type === 'entity.parse.failed') return new AppError(400, 'BAD_JSON', 'The request is not valid JSON');
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return new AppError(status, 'BAD_REQUEST', 'The request is not valid');
  }
  return null;
}

export const apiNotFound: RequestHandler = () => {
  throw notFound('This API path');
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  const known = toAppError(error);
  if (!known) logger.error({ err: error, method: req.method, path: req.path }, 'Unexpected error');

  const { status, code, message, details } =
    known ?? new AppError(500, 'INTERNAL', 'Something went wrong. Please try again');
  res.status(status).json({ error: { code, message, details } });
};
