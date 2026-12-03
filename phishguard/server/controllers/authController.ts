import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.ts';
import { signAuthToken } from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'learner']).default('learner'),
  department: z.string().min(1).optional().nullable(),
  user_type: z.enum(['student', 'faculty', 'staff', 'employee']).optional().nullable(),
  batch_or_grade: z.string().optional().nullable(),
});

export function login(req: Request, res: Response): void {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    return;
  }

  const { email, password } = parsed.data;
  const db = getDb();

  const user = db
    .prepare(
      `SELECT id, full_name, email, password_hash, role, department, user_type, batch_or_grade, is_active
       FROM users WHERE LOWER(email) = LOWER(?)`
    )
    .get(email.trim()) as
    | {
        id: number;
        full_name: string;
        email: string;
        password_hash: string;
        role: 'admin' | 'learner';
        department: string | null;
        user_type: string | null;
        batch_or_grade: string | null;
        is_active: number;
      }
    | undefined;

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  if (user.is_active !== 1) {
    res.status(403).json({ error: 'This account has been deactivated. Contact your administrator.' });
    return;
  }

  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  res.json({
    token,
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      department: user.department,
      user_type: user.user_type,
      batch_or_grade: user.batch_or_grade,
    },
  });
}

export function register(req: AuthenticatedRequest, res: Response): void {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    return;
  }

  const data = parsed.data;
  const db = getDb();

  const existing = db
    .prepare(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`)
    .get(data.email.trim());

  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const hash = bcrypt.hashSync(data.password, 10);
  const info = db
    .prepare(
      `INSERT INTO users (full_name, email, password_hash, role, department, user_type, batch_or_grade, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      data.full_name.trim(),
      data.email.trim().toLowerCase(),
      hash,
      data.role,
      data.department || null,
      data.user_type || null,
      data.batch_or_grade || null
    );

  const created = db
    .prepare(
      `SELECT id, full_name, email, role, department, user_type, batch_or_grade, is_active, created_at
       FROM users WHERE id = ?`
    )
    .get(info.lastInsertRowid);

  res.status(201).json({ user: created });
}

export function me(req: AuthenticatedRequest, res: Response): void {
  res.json({ user: req.user });
}

export function logout(_req: Request, res: Response): void {
  res.json({ message: 'Logged out successfully' });
}
