const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const organizationController = require('../controllers/organizationController');
const { auth, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// @route   GET /api/organizations
router.get('/', authorize('superadmin'), organizationController.getOrganizations);

// @route   GET /api/organizations/:id
router.get('/:id', organizationController.getOrganization);

// @route   PUT /api/organizations/:id
router.put('/:id', [
  body('name').optional().notEmpty().withMessage('Organization name cannot be empty'),
  body('phoneNumber').optional().trim(),
  body('address').optional().trim()
], organizationController.updateOrganization);

// @route   GET /api/organizations/:id/members
router.get('/:id/members', organizationController.getMembers);

// @route   GET /api/organizations/:id/analytics
router.get('/:id/analytics', organizationController.getAnalytics);

module.exports = router;

