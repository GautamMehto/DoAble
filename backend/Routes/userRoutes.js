const express = require("express");
const { authenticateToken } = require("../middleware/authMiddleware");
const { otpRateLimiter } = require("../middleware/rateLimitMiddleware");
const {
  getUser,
  verifyResetPassword,
  verifyResetOTP,
  resetPassword,
  verifyDeactivatePassword,
  verifyDeactivateOTP,
  deactivateAccount,
  verifyDeletePassword,
  verifyDeleteOTP,
  deleteUser,
} = require("../controllers/userController");

const router = express.Router();

router.get("/get-user", authenticateToken, getUser);

// Password reset flow
router.post(
  "/verify-reset-password",
  otpRateLimiter,
  authenticateToken,
  verifyResetPassword,
);
router.post(
  "/verify-reset-otp",
  otpRateLimiter,
  authenticateToken,
  verifyResetOTP,
);
router.patch("/reset-password", authenticateToken, resetPassword);

// Account deactivation flow
router.post(
  "/verify-deactivate-password",
  otpRateLimiter,
  authenticateToken,
  verifyDeactivatePassword,
);
router.post(
  "/verify-deactivate-otp",
  otpRateLimiter,
  authenticateToken,
  verifyDeactivateOTP,
);
router.patch("/deactivate-account", authenticateToken, deactivateAccount);

// Account deletion flow
router.post(
  "/verify-delete-password",
  otpRateLimiter,
  authenticateToken,
  verifyDeletePassword,
);
router.post(
  "/verify-delete-otp",
  otpRateLimiter,
  authenticateToken,
  verifyDeleteOTP,
);
router.delete("/delete-user", authenticateToken, deleteUser);

module.exports = router;
