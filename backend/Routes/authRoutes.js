const express = require("express");
const { authenticateToken } = require("../middleware/authMiddleware");
const { otpRateLimiter } = require("../middleware/rateLimitMiddleware");
const {
  createAccount,
  verifySignupOTP,
  resendOTP,
  login,
} = require("../controllers/authController");

const router = express.Router();

router.post("/create-account", otpRateLimiter, createAccount);
router.post("/verify-signup-otp", otpRateLimiter, verifySignupOTP);
router.post("/resend-otp", otpRateLimiter, (req, res, next) => {
  if (req.body?.purpose === "signup") {
    return resendOTP(req, res, next);
  }
  return authenticateToken(req, res, () => resendOTP(req, res, next));
});
router.post("/login", login);

module.exports = router;
