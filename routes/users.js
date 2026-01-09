const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { auth } = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// @route   GET /api/users
router.get('/', userController.getUsers);

// @route   POST /api/users
router.post('/', [
  body('username').notEmpty().withMessage('Username is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phoneNumber').optional().trim(),
  body('organizationId').optional().isMongoId().withMessage('Invalid organization ID')
], userController.createUser);

// @route   POST /api/users/bulk
router.post('/bulk', [
  body('users').isArray({ min: 1 }).withMessage('Users array is required'),
  body('users.*.username').notEmpty().withMessage('Username is required for all users'),
  body('users.*.email').isEmail().withMessage('Valid email is required for all users'),
  body('users.*.password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('users.*.phoneNumber').optional().trim()
], userController.createBulkUsers);

// @route   PUT /api/users/:id/password
router.put('/:id/password', [
  body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], userController.resetPassword);

// @route   GET /api/dashboard/stats
router.get('/dashboard/stats', userController.getDashboardStats);

module.exports = router;

