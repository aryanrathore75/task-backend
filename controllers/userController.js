const User = require("../models/User");
const Organization = require("../models/Organization");
const Task = require("../models/Task");
const { validationResult } = require("express-validator");

// @route   GET /api/users
// @desc    Get all users (filtered by role)
// @access  Private
exports.getUsers = async (req, res) => {
  try {
    let query = {};

    // Super Admin can see all users
    if (req.user.role === "superadmin") {
      // No filter
    }
    // Organization can see members of their organization
    else if (req.user.role === "organization") {
      query.organization = req.user.organization;
      query.role = "member";
    }
    // Members can see other members of their organization
    else if (req.user.role === "member") {
      query.organization = req.user.organization;
      query.role = "member";
    }

    const users = await User.find(query)
      .select("-password")
      .populate("organization", "name")
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @route   POST /api/users
// @desc    Create user (by organization or super admin)
// @access  Private

exports.createUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, phoneNumber, organizationId } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    let organization = req.user.organization;

    // Super Admin can create users for any organization
    if (req.user.role === "superadmin" && organizationId) {
      const org = await Organization.findById(organizationId);
      if (!org) {
        return res.status(404).json({ message: "Organization not found" });
      }
      organization = organizationId;
    }

    // Organization can only create members for their organization
    if (req.user.role === "organization" && !organization) {
      return res.status(400).json({ message: "Organization is required" });
    }

    const user = new User({
      username,
      email,
      password,
      phoneNumber,
      role: "member",
      organization,
      createdBy: req.user._id,
    });

    await user.save();
    const userObj = user.toObject();
    delete userObj.password;

    res.status(201).json(userObj);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// exports.createUser = async (req, res) => {
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return res.status(400).json({ errors: errors.array() });
//     }

//     const { username, email, password, phoneNumber, organizationId } = req.body;

//     // Check if user already exists
//     const existingUser = await User.findOne({ email });
//     if (existingUser) {
//       return res.status(400).json({ message: "Email already registered" });
//     }

//     let organization = req.user.organization;

//     // ✅ SUPERADMIN: organizationId is REQUIRED
//     if (req.user.role === "superadmin") {
//       if (!organizationId) {
//         return res.status(400).json({
//           message: "Organization is required to create a member",
//         });
//       }

//       const org = await Organization.findById(organizationId);
//       if (!org) {
//         return res.status(404).json({ message: "Organization not found" });
//       }

//       organization = organizationId;
//     }

//     // ✅ ORGANIZATION ADMIN: must have own organization
//     if (req.user.role === "organization" && !organization) {
//       return res.status(400).json({
//         message: "Organization is required",
//       });
//     }

//     const user = new User({
//       username,
//       email,
//       password,
//       phoneNumber,
//       role: "member",
//       organization, // ✅ always set now
//       createdBy: req.user._id,
//     });

//     await user.save();

//     const userObj = user.toObject();
//     delete userObj.password;

//     res.status(201).json(userObj);
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// @route   POST /api/users/bulk
// @desc    Create multiple users (bulk upload)
// @access  Private
exports.createBulkUsers = async (req, res) => {
  try {
    const { users } = req.body;

    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ message: "Users array is required" });
    }

    let organization = req.user.organization;

    // Organization can only create members for their organization
    if (req.user.role === "organization" && !organization) {
      return res.status(400).json({ message: "Organization is required" });
    }

    const createdUsers = [];
    const errors = [];

    for (let i = 0; i < users.length; i++) {
      const { username, email, password, phoneNumber } = users[i];

      try {
        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
          errors.push({ index: i, email, error: "Email already registered" });
          continue;
        }

        const user = new User({
          username,
          email,
          password: password || "defaultPassword123", // Should be changed by user
          phoneNumber,
          role: "member",
          organization,
          createdBy: req.user._id,
        });

        await user.save();
        const userObj = user.toObject();
        delete userObj.password;
        createdUsers.push(userObj);
      } catch (error) {
        errors.push({ index: i, email, error: error.message });
      }
    }

    res.status(201).json({
      created: createdUsers.length,
      errors: errors.length,
      users: createdUsers,
      errorDetails: errors,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @route   PUT /api/users/:id/password
// @desc    Reset user password
// @access  Private
exports.resetPassword = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check permissions
    if (req.user.role === "organization") {
      if (user.organization?.toString() !== req.user.organization?.toString()) {
        return res.status(403).json({ message: "Access denied" });
      }
      if (user.createdBy?.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          message: "You can only reset passwords for users you created",
        });
      }
    }

    const { newPassword } = req.body;
    user.password = newPassword;
    await user.save();

    res.json({ message: "Password reset successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @route   GET /api/dashboard/stats
// @desc    Get dashboard statistics
// @access  Private
exports.getDashboardStats = async (req, res) => {
  try {
    let stats = {};

    if (req.user.role === "superadmin") {
      const totalOrganizations = await Organization.countDocuments({
        isActive: true,
      });
      const totalUsers = await User.countDocuments({ isActive: true });
      const totalTasks = await Task.countDocuments();

      stats = {
        totalOrganizations,
        totalUsers,
        totalTasks,
      };
    } else if (req.user.role === "organization") {
      const organizationId = req.user.organization;
      const totalMembers = await User.countDocuments({
        organization: organizationId,
        role: "member",
        isActive: true,
      });
      const totalTasks = await Task.countDocuments({
        organization: organizationId,
      });
      const completedTasks = await Task.countDocuments({
        organization: organizationId,
        status: "completed",
      });
      const pendingTasks = await Task.countDocuments({
        organization: organizationId,
        status: "pending",
      });

      stats = {
        totalMembers,
        totalTasks,
        completedTasks,
        pendingTasks,
      };
    } else if (req.user.role === "member") {
      const organizationId = req.user.organization;
      const myTasks = await Task.countDocuments({ createdBy: req.user._id });
      const assignedTasks = await Task.countDocuments({
        assignedTo: req.user._id,
      });
      const orgTasks = await Task.countDocuments({
        organization: organizationId,
      });
      const completedTasks = await Task.countDocuments({
        $or: [
          { createdBy: req.user._id, status: "completed" },
          { assignedTo: req.user._id, status: "completed" },
        ],
      });

      stats = {
        myTasks,
        assignedTasks,
        orgTasks,
        completedTasks,
      };
    }

    res.json(stats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
