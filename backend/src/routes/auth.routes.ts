import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  login,
  loginValidation,
  refresh,
  logout,
  getMe,
} from '../controllers/auth.controller';

const router = Router();

router.post('/login', loginValidation, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);

export default router;
