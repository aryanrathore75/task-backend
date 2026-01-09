const Task = require("../models/Task");
const User = require("../models/User");
const Organization = require("../models/Organization");
const { validationResult } = require("express-validator");

// @route   GET /api/tasks
// @desc    Get all tasks (filtered by role)
// @access  Private
exports.getTasks = async (req, res) => {
  try {
    let query = {};

    // Super Admin can see all tasks
    if (req.user.role === "superadmin") {
      // No filter, show all
    }
    // Organization can see tasks of their organization
    else if (req.user.role === "organization") {
      query.organization = req.user.organization;
    }
    // Member can see tasks of their organization
    else if (req.user.role === "member") {
      query.organization = req.user.organization;
    }

    // Apply filters
    if (req.query.organization) {
      query.organization = req.query.organization;
    }
    if (req.query.status) {
      query.status = req.query.status;
    }
    if (req.query.assignedTo) {
      query.assignedTo = req.query.assignedTo;
    }

    const tasks = await Task.find(query)
      .populate("createdBy", "username email")
      .populate("assignedTo", "username email")
      .populate("organization", "name email")
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate("createdBy", "username email")
      .populate("assignedTo", "username email")
      .populate("organization", "name");

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const user = req.user;

    // SUPERADMIN → always allowed
    if (user.role === "superadmin") return res.json(task);

    // ORG ADMIN → same org
    if (
      user.role === "organization" &&
      task.organization._id.toString() === user.organization.toString()
    ) {
      return res.json(task);
    }

    // MEMBER RULES
    if (user.role === "member") {
      const isOwner = task.createdBy._id.toString() === user._id.toString();
      const isOrgVisible =
        task.visibility === "ORGANIZATION" &&
        task.organization._id.toString() === user.organization.toString();
      const isSuperVisible = task.visibility === "SUPERADMIN";

      if (isOwner || isOrgVisible || isSuperVisible) {
        return res.json(task);
      }
    }

    return res.status(403).json({ message: "Access denied" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createTask = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      description,
      assignedTo,
      estimatedTime,
      organizationId,
      visibility,
    } = req.body;

    let organization = req.user.organization;

    // Super Admin can create tasks for any organization
    if (req.user.role === "superadmin" && organizationId) {
      const org = await Organization.findById(organizationId);
      if (!org) {
        return res.status(404).json({ message: "Organization not found" });
      }
      organization = organizationId;
    }

    // if (!organization) {
    //   return res.status(400).json({ message: "Organization is Required" });
    // }

    // Visibility security
    if (req.user.role === "member" && visibility === "SUPERADMIN") {
      return res.status(403).json({
        message: "Members cannot set task visibility to SUPERADMIN",
      });
    }

    // Verify assignedTo user
    if (assignedTo) {
      const assignedUser = await User.findById(assignedTo);
      if (!assignedUser) {
        return res.status(404).json({ message: "Assigned user not found" });
      }
      if (assignedUser.organization?.toString() !== organization.toString()) {
        return res.status(400).json({
          message: "User must belong to the same organization",
        });
      }
    }

    const task = new Task({
      title,
      description,
      createdBy: req.user._id,
      assignedTo: assignedTo || null,
      organization,
      estimatedTime: estimatedTime || 0,
      visibility: visibility || "SELF",
    });

    await task.save();

    await task.populate("createdBy", "username email");
    await task.populate("assignedTo", "username email");
    await task.populate("organization", "name email");

    res.status(201).json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @route   PUT /api/tasks/:id
// @desc    Update task
// @access  Private
exports.updateTask = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Check permissions
    if (req.user.role === "member") {
      // Members can only update tasks they created or are assigned to
      if (
        task.createdBy.toString() !== req.user._id.toString() &&
        task.assignedTo?.toString() !== req.user._id.toString()
      ) {
        return res.status(403).json({ message: "Access denied" });
      }
    } else if (req.user.role === "organization") {
      // Organization can only update tasks in their organization
      if (task.organization.toString() !== req.user.organization?.toString()) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    const {
      title,
      description,
      assignedTo,
      status,
      estimatedTime,
      actualTime,
    } = req.body;

    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (assignedTo !== undefined) {
      if (assignedTo) {
        const assignedUser = await User.findById(assignedTo);
        if (!assignedUser) {
          return res.status(404).json({ message: "Assigned user not found" });
        }
        task.assignedTo = assignedTo;
      } else {
        task.assignedTo = null;
      }
    }
    if (status) {
      task.status = status;
      if (status === "inprogress" && !task.startDate) {
        task.startDate = new Date();
      }
      if (status === "completed") {
        task.completedDate = new Date();
      }
    }
    if (estimatedTime !== undefined) task.estimatedTime = estimatedTime;
    if (actualTime !== undefined) task.actualTime = actualTime;

    await task.save();
    await task.populate("createdBy", "username email");
    await task.populate("assignedTo", "username email");
    await task.populate("organization", "name email");

    res.json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// @route   DELETE /api/tasks/:id
// @desc    Delete task
// @access  Private
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Check permissions
    if (req.user.role === "member") {
      // Members can only delete tasks they created
      if (task.createdBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Access denied" });
      }
    } else if (req.user.role === "organization") {
      // Organization can only delete tasks in their organization
      if (task.organization.toString() !== req.user.organization?.toString()) {
        return res.status(403).json({ message: "Access denied" });
      }
    }

    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
