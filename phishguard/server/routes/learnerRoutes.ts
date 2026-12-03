import { Router } from 'express';
import {
  clickLink,
  deleteInboxItem,
  getCampaignResults,
  getDashboard,
  getInbox,
  getInboxItem,
  getProgress,
  markSafe,
  openAttachment,
  openEmail,
  reportPhishing,
  submitQuiz,
} from '../controllers/learnerController.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

router.use(requireAuth, requireRole('learner'));

router.get('/dashboard', getDashboard);
router.get('/campaigns', getCampaignResults);
router.get('/inbox', getInbox);
router.get('/inbox/:recipientId', getInboxItem);
router.post('/inbox/:recipientId/open', openEmail);
router.post('/inbox/:recipientId/click', clickLink);
router.post('/inbox/:recipientId/attachment', openAttachment);
router.post('/inbox/:recipientId/report', reportPhishing);
router.post('/inbox/:recipientId/mark-safe', markSafe);
router.delete('/inbox/:recipientId', deleteInboxItem);
router.post('/inbox/:recipientId/quiz', submitQuiz);
router.get('/progress', getProgress);

export default router;
