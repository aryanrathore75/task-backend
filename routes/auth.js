const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const authController = require("../controllers/authController");
const { auth } = require("../middleware/auth");

// @route   POST /api/auth/login
router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  authController.login
);

// @route   POST /api/auth/register/organization
router.post(
  "/register/organization",
  [
    body("name").notEmpty().withMessage("Organization name is required"),
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
    body("phoneNumber").optional().trim(),
    body("address").optional().trim(),
  ],
  authController.registerOrganization
);

// @route   POST /api/auth/register/member
router.post(
  "/register/member",
  [
    body("username").notEmpty().withMessage("Username is required"),
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
    body("phoneNumber").optional().trim(),
    body("organizationId")
      .optional()
      .isMongoId()
      .withMessage("Invalid organization ID"),
  ],
  authController.registerMember
);

// @route   GET /api/auth/me
router.get("/me", auth, authController.getMe);

module.exports = router;
