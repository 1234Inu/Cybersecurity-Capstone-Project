import { Router } from 'express';
import {
  completeCampaign,
  createCampaign,
  createTemplate,
  createUser,
  deleteCampaign,
  deleteTemplate,
  exportCampaignCsv,
  getCampaignAnalytics,
  getCampaignById,
  getDashboard,
  getDepartmentStats,
  getTemplateById,
  launchCampaign,
  listCampaigns,
  listTemplates,
  listUsers,
  previewAudience,
  updateCampaign,
  updateTemplate,
  updateUser,
} from '../controllers/adminController.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', getDashboard);

router.get('/campaigns', listCampaigns);
router.post('/campaigns', createCampaign);
router.post('/campaigns/audience-preview', previewAudience);
router.get('/campaigns/:id', getCampaignById);
router.patch('/campaigns/:id', updateCampaign);
router.delete('/campaigns/:id', deleteCampaign);
router.post('/campaigns/:id/launch', launchCampaign);
router.post('/campaigns/:id/complete', completeCampaign);

router.get('/templates', listTemplates);
router.post('/templates', createTemplate);
router.get('/templates/:id', getTemplateById);
router.patch('/templates/:id', updateTemplate);
router.delete('/templates/:id', deleteTemplate);

router.get('/users', listUsers);
router.post('/users', createUser);
router.patch('/users/:id', updateUser);

router.get('/analytics/department', getDepartmentStats);
router.get('/analytics/campaign/:id', getCampaignAnalytics);
router.get('/analytics/export/:campaignId', exportCampaignCsv);

export default router;
