const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const taskController = require("../controllers/taskController");
const { auth } = require("../middleware/auth");

// All routes require authentication
router.use(auth);

// @route   GET /api/tasks
router.get("/", taskController.getTasks);

// @route   GET /api/tasks/:id
router.get("/:id", taskController.getTask);

// @route   POST /api/tasks
router.post(
  "/",
  [
    body("title").notEmpty().withMessage("Task title is required"),
    body("description").optional().trim(),
    body("assignedTo")
      .optional()
      .isMongoId()
      .withMessage("Invalid assigned user ID"),
    body("estimatedTime")
      .optional()
      .isNumeric()
      .withMessage("Estimated time must be a number"),
    body("organizationId")
      .optional()
      .isMongoId()
      .withMessage("Invalid organization ID"),

    //  ADD THIS
    body("visibility")
      .optional()
      .isIn(["SELF", "ORGANIZATION", "SUPERADMIN"])
      .withMessage("Invalid visibility value"),
  ],
  taskController.createTask
);

// @route   PUT /api/tasks/:id
router.put(
  "/:id",
  [
    body("title")
      .optional()
      .notEmpty()
      .withMessage("Task title cannot be empty"),
    body("description").optional().trim(),
    body("assignedTo")
      .optional()
      .isMongoId()
      .withMessage("Invalid assigned user ID"),
    body("status")
      .optional()
      .isIn(["pending", "inprogress", "completed"])
      .withMessage("Invalid status"),
    body("estimatedTime")
      .optional()
      .isNumeric()
      .withMessage("Estimated time must be a number"),
    body("actualTime")
      .optional()
      .isNumeric()
      .withMessage("Actual time must be a number"),
  ],
  taskController.updateTask
);

// @route   DELETE /api/tasks/:id
router.delete("/:id", taskController.deleteTask);

module.exports = router;
