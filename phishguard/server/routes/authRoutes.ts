import { Router } from 'express';
import { login, logout, me, register } from '../controllers/authController.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

router.post('/login', login);
router.post('/register', requireAuth, requireRole('admin'), register);
router.get('/me', requireAuth, me);
router.post('/logout', requireAuth, logout);

export default router;
