const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const {
  OTP_PURPOSES,
  EmailServiceError,
  issueOTPForUser,
  verifyUserOTP,
} = require("../utils/sendOTP");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Step 1 of Signup: Validate registration input, store unverified user, and send signup OTP.
 */
const createAccount = async (req, res) => {
  const { fullName, email, password, gender } = req.body;

  if (!fullName || !String(fullName).trim()) {
    return res
      .status(400)
      .json({ error: true, message: "Full Name is required" });
  }
  if (!email || !String(email).trim()) {
    return res.status(400).json({ error: true, message: "Email is required" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res
      .status(400)
      .json({ error: true, message: "Please enter a valid email address" });
  }

  if (!password) {
    return res
      .status(400)
      .json({ error: true, message: "Password is required" });
  }
  if (password.length < 8) {
    return res.status(400).json({
      error: true,
      message: "Your password must contain at least 8 characters.",
    });
  }
  if (!gender || !["male", "female"].includes(gender)) {
    return res.status(400).json({
      error: true,
      message: "Gender is required",
    });
  }

  try {
    let user = await User.findOne({ email: normalizedEmail });

    if (user && user.isEmailVerified) {
      return res
        .status(400)
        .json({ error: true, message: "User already exists" });
    }

    const isPendingUser = Boolean(user);

    if (!user) {
      user = new User({
        fullName: String(fullName).trim(),
        email: normalizedEmail,
        password,
        gender,
        isEmailVerified: false,
      });
    } else {
      // Reuse existing unverified registration without creating duplicates
      user.fullName = String(fullName).trim();
      user.password = password;
      user.gender = gender;
    }

    const otpResult = await issueOTPForUser(user, "signup", {
      enforceCooldown: isPendingUser,
    });

    if (!otpResult.sent) {
      return res.status(otpResult.status).json({
        error: true,
        message: otpResult.message,
        retryAfter: otpResult.retryAfter,
      });
    }

    return res.status(200).json({
      error: false,
      email: user.email,
      purpose: "signup",
      requiresOtpVerification: true,
      resendCooldown: otpResult.resendCooldownSeconds,
      message:
        "OTP sent to your email. Please verify to complete registration.",
    });
  } catch (error) {
    console.error("Create account error:", error.message);

    if (error instanceof EmailServiceError) {
      return res.status(error.statusCode).json({
        error: true,
        message: error.message,
      });
    }

    return res.status(500).json({
      error: true,
      message: "Failed to initiate registration. Please try again.",
    });
  }
};

/**
 * Step 2 of Signup: Verify signup OTP and activate email verification.
 */
const verifySignupOTP = async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !String(email).trim()) {
    return res.status(400).json({
      error: true,
      message: "Email is required",
    });
  }

  if (!otp) {
    return res.status(400).json({
      error: true,
      message: "OTP is required",
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(400).json({
        error: true,
        message: "Invalid or expired OTP",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        error: true,
        message: "Email is already verified. Please log in.",
      });
    }

    const verification = await verifyUserOTP(user, otp, "signup");
    if (!verification.valid) {
      return res.status(verification.status).json({
        error: true,
        message: verification.message,
      });
    }

    user.isEmailVerified = true;
    await user.save();

    return res.status(200).json({
      error: false,
      message: "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Verify signup OTP error:", error);

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Reusable Resend OTP handler for signup and authenticated sensitive operations.
 */
const resendOTP = async (req, res) => {
  const { purpose, email } = req.body;

  if (!purpose || !OTP_PURPOSES.includes(purpose)) {
    return res.status(400).json({
      error: true,
      message: "Valid OTP purpose is required",
    });
  }

  try {
    if (purpose === "signup") {
      if (!email || !String(email).trim()) {
        return res.status(400).json({
          error: true,
          message: "Email is required",
        });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const user = await User.findOne({ email: normalizedEmail });

      // Do not reveal whether arbitrary emails are registered or verified
      if (!user || user.isEmailVerified || user.otpPurpose !== "signup") {
        return res.status(200).json({
          error: false,
          message:
            "If a pending registration exists for this email, a new OTP has been sent.",
          resendCooldown: 60,
        });
      }

      const otpResult = await issueOTPForUser(user, "signup", {
        enforceCooldown: true,
      });

      if (!otpResult.sent) {
        return res.status(otpResult.status).json({
          error: true,
          message: otpResult.message,
          retryAfter: otpResult.retryAfter,
        });
      }

      return res.status(200).json({
        error: false,
        message:
          "If a pending registration exists for this email, a new OTP has been sent.",
        resendCooldown: otpResult.resendCooldownSeconds,
      });
    }

    // Authenticated operations must derive identity strictly from req.user
    const userId = req.user?.user?._id;
    if (!userId) {
      return res.status(401).json({
        error: true,
        message: "Authentication required",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: true,
        message: "User not found",
      });
    }

    if (user.otpPurpose !== purpose) {
      return res.status(400).json({
        error: true,
        message:
          "No active verification session for this operation. Please verify your password first.",
      });
    }

    const otpResult = await issueOTPForUser(user, purpose, {
      enforceCooldown: true,
    });

    if (!otpResult.sent) {
      return res.status(otpResult.status).json({
        error: true,
        message: otpResult.message,
        retryAfter: otpResult.retryAfter,
      });
    }

    return res.status(200).json({
      error: false,
      message: "A new OTP has been sent to your registered email.",
      resendCooldown: otpResult.resendCooldownSeconds,
    });
  } catch (error) {
    console.error("Resend OTP error:", error.message);

    if (error instanceof EmailServiceError) {
      return res.status(error.statusCode).json({
        error: true,
        message: error.message,
      });
    }

    return res.status(500).json({
      error: true,
      message: "Failed to resend OTP. Please try again.",
    });
  }
};

/**
 * Authenticate an existing verified user and issue an access token.
 */
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email) {
    return res.status(400).json({
      error: true,
      message: "Email is required",
    });
  }

  if (!password) {
    return res.status(400).json({
      error: true,
      message: "Password is required",
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const userInfo = await User.findOne({ email: normalizedEmail });

    if (!userInfo) {
      return res.status(400).json({
        error: true,
        message: "User Not Found",
      });
    }

    // Verify password
    if (userInfo.password !== password) {
      return res.status(401).json({
        error: true,
        message: "Invalid credentials",
      });
    }

    // Block unverified users from accessing the application
    if (!userInfo.isEmailVerified) {
      return res.status(403).json({
        error: true,
        message: "Please verify your email before logging in.",
        requiresVerification: true,
      });
    }

    // Handle deactivated accounts
    if (userInfo.isActive === false) {
      // Block accounts without a deactivation timestamp
      if (!userInfo.deactivatedAt) {
        return res.status(403).json({
          error: true,
          message: "Your account is deactivated.",
        });
      }

      const cooldownMs = 24 * 60 * 1000;
      const elapsedMs = Date.now() - userInfo.deactivatedAt.getTime();

      const remainingMs = cooldownMs - elapsedMs;

      // Block login during the 24-hour cooldown
      if (remainingMs > 0) {
        return res.status(403).json({
          error: true,
          message: "Your account is deactivated. Please try again",
          remainingMs,
        });
      }

      // Reactivate account after cooldown
      userInfo.isActive = true;
      userInfo.deactivatedAt = null;

      await userInfo.save();
    }

    // Generate access token
    const user = {
      user: {
        _id: userInfo._id,
      },
    };

    const accessToken = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
      expiresIn: "90m",
    });

    return res.status(200).json({
      error: false,
      message: "Login Successful",
      email: userInfo.email,
      accessToken,
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  createAccount,
  verifySignupOTP,
  resendOTP,
  login,
};
