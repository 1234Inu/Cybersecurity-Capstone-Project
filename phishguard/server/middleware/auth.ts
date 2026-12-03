import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/database.ts';

export interface AuthUserPayload {
  userId: number;
  email: string;
  role: 'admin' | 'learner';
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    full_name: string;
    email: string;
    role: 'admin' | 'learner';
    department: string | null;
    user_type: string | null;
    batch_or_grade: string | null;
    is_active: number;
  };
}

const JWT_EXPIRES_IN = '24h';

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'phishguard-dev-secret-change-in-production';
}

export function signAuthToken(payload: AuthUserPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
}

export function verifyAuthToken(token: string): AuthUserPayload {
  return jwt.verify(token, getJwtSecret()) as AuthUserPayload;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing' });
    return;
  }

  try {
    const decoded = verifyAuthToken(token);
    const db = getDb();
    const user = db
      .prepare(
        `SELECT id, full_name, email, role, department, user_type, batch_or_grade, is_active
         FROM users WHERE id = ?`
      )
      .get(decoded.userId) as AuthenticatedRequest['user'] | undefined;

    if (!user || user.is_active !== 1) {
      res.status(401).json({ error: 'Account is inactive or no longer exists' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function requireRole(role: 'admin' | 'learner') {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (req.user.role !== role) {
      res.status(403).json({ error: 'Forbidden: insufficient permissions' });
      return;
    }
    next();
  };
}
