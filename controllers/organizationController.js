const Organization = require('../models/Organization');
const User = require('../models/User');
const Task = require('../models/Task');
const { validationResult } = require('express-validator');

// @route   GET /api/organizations
// @desc    Get all organizations
// @access  Private (Super Admin only)
exports.getOrganizations = async (req, res) => {
  try {
    const organizations = await Organization.find({ isActive: true })
      .populate('createdBy', 'email')
      .sort({ createdAt: -1 });

    res.json(organizations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/organizations/:id
// @desc    Get single organization
// @access  Private
exports.getOrganization = async (req, res) => {
  try {
    const organization = await Organization.findById(req.params.id)
      .populate('createdBy', 'email');

    if (!organization) {
      return res.status(404).json({ message: 'Organization not found' });
    }

    // Check permissions
    if (req.user.role === 'member' || req.user.role === 'organization') {
      if (req.user.organization?.toString() !== req.params.id) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    res.json(organization);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   PUT /api/organizations/:id
// @desc    Update organization
// @access  Private
exports.updateOrganization = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const organization = await Organization.findById(req.params.id);
    if (!organization) {
      return res.status(404).json({ message: 'Organization not found' });
    }

    // Check permissions
    if (req.user.role === 'organization') {
      if (req.user.organization?.toString() !== req.params.id) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    const { name, phoneNumber, address } = req.body;

    if (name) organization.name = name;
    if (phoneNumber) organization.phoneNumber = phoneNumber;
    if (address) organization.address = address;

    await organization.save();
    res.json(organization);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/organizations/:id/members
// @desc    Get organization members
// @access  Private
exports.getMembers = async (req, res) => {
  try {
    const organizationId = req.params.id;

    // Check permissions
    if (req.user.role === 'member' || req.user.role === 'organization') {
      if (req.user.organization?.toString() !== organizationId) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    const members = await User.find({ 
      organization: organizationId,
      role: 'member',
      isActive: true
    }).select('-password').sort({ createdAt: -1 });

    res.json(members);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/organizations/:id/analytics
// @desc    Get organization analytics
// @access  Private
exports.getAnalytics = async (req, res) => {
  try {
    const organizationId = req.params.id;

    // Check permissions
    if (req.user.role === 'member' || req.user.role === 'organization') {
      if (req.user.organization?.toString() !== organizationId) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    const totalMembers = await User.countDocuments({ 
      organization: organizationId,
      role: 'member',
      isActive: true
    });

    const totalTasks = await Task.countDocuments({ organization: organizationId });
    const pendingTasks = await Task.countDocuments({ 
      organization: organizationId,
      status: 'pending'
    });
    const inProgressTasks = await Task.countDocuments({ 
      organization: organizationId,
      status: 'inprogress'
    });
    const completedTasks = await Task.countDocuments({ 
      organization: organizationId,
      status: 'completed'
    });

    res.json({
      totalMembers,
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

