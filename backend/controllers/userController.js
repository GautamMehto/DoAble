const mongoose = require("mongoose");
const User = require("../models/user.model");
const Note = require("../models/note.model");
const {
  EmailServiceError,
  clearUserOTP,
  issueOTPForUser,
  verifyUserOTP,
  issueVerificationToken,
  validateVerificationToken,
} = require("../utils/sendOTP");

/**
 * Shared helper: verify the authenticated user's current password and email an OTP.
 */
const verifyPasswordAndSendOTP = async (req, res, purpose) => {
  try {
    const { password } = req.body;
    const userId = req.user.user._id;

    if (!password) {
      return res.status(400).json({
        error: true,
        message: "Password is required",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        error: true,
        message: "User not found",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        error: true,
        message: "Account is already deactivated",
      });
    }

    // Current schema stores passwords as plain text.
    // Replace this comparison with bcrypt.compare() after migrating to bcrypt.
    if (user.password !== password) {
      return res.status(401).json({
        error: true,
        message: "Incorrect password",
      });
    }

    const otpResult = await issueOTPForUser(user, purpose);

    return res.status(200).json({
      error: false,
      message: "Password verified. An OTP has been sent to your email.",
      email: user.email,
      purpose,
      requiresOtp: true,
      resendCooldown: otpResult.resendCooldownSeconds,
    });
  } catch (error) {
    console.error(`Verify password (${purpose}) error:`, error.message);

    if (error instanceof EmailServiceError) {
      return res.status(error.statusCode).json({
        error: true,
        message: error.message,
      });
    }

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Shared helper: verify the submitted OTP for an authenticated operation and issue a single-use token.
 */
const verifyOperationOTP = async (
  req,
  res,
  expectedPurpose,
  tokenFieldName = "verificationToken",
) => {
  try {
    const { otp } = req.body;
    const userId = req.user.user._id;

    if (!otp) {
      return res.status(400).json({
        error: true,
        message: "OTP is required",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        error: true,
        message: "User not found",
      });
    }

    const verification = await verifyUserOTP(user, otp, expectedPurpose);
    if (!verification.valid) {
      return res.status(verification.status).json({
        error: true,
        message: verification.message,
      });
    }

    const token = issueVerificationToken(user, expectedPurpose);
    await user.save();

    return res.status(200).json({
      error: false,
      message: "OTP verified successfully",
      [tokenFieldName]: token,
    });
  } catch (error) {
    console.error(`Verify OTP (${expectedPurpose}) error:`, error);

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Get the authenticated user's profile details.
 */
const getUser = async (req, res) => {
  try {
    const { user } = req.user;
    const isUser = await User.findOne({ _id: user._id }).select(
      "-password -_id -otp -otpExpiresAt -otpPurpose -otpAttempts -otpLastSentAt -verificationTokenId",
    );

    if (!isUser) {
      return res.sendStatus(401);
    }

    return res.json({
      user: isUser,
      message: "",
    });
  } catch (error) {
    console.error("Get user error:", error);
    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Step 1 (Reset Password): Verify current password and send reset-password OTP.
 */
const verifyResetPassword = (req, res) => {
  return verifyPasswordAndSendOTP(req, res, "reset-password");
};

/**
 * Step 2 (Reset Password): Verify OTP and issue single-use reset verificationToken.
 */
const verifyResetOTP = (req, res) => {
  return verifyOperationOTP(req, res, "reset-password", "verificationToken");
};

/**
 * Step 3 (Reset Password): Validate verificationToken and update password.
 */
const resetPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    const verificationToken = req.headers["x-verification-token"];
    const userId = req.user.user._id;

    if (!newPassword) {
      return res.status(400).json({
        error: true,
        message: "New password is required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        error: true,
        message: "Your new password must contain at least 8 characters.",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: true,
        message: "User not found",
      });
    }

    const tokenCheck = validateVerificationToken(
      verificationToken,
      user,
      "reset-password",
    );
    if (!tokenCheck.valid) {
      return res.status(tokenCheck.status).json({
        error: true,
        message: tokenCheck.message,
      });
    }

    user.password = newPassword;
    user.verificationTokenId = null;
    clearUserOTP(user);
    await user.save();

    return res.status(200).json({
      error: false,
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Step 1 (Deactivate Account): Verify current password and send deactivation OTP.
 */
const verifyDeactivatePassword = (req, res) => {
  return verifyPasswordAndSendOTP(req, res, "deactivate-account");
};

/**
 * Step 2 (Deactivate Account): Verify OTP and issue single-use deactivation verificationToken.
 */
const verifyDeactivateOTP = (req, res) => {
  return verifyOperationOTP(
    req,
    res,
    "deactivate-account",
    "verificationToken",
  );
};

/**
 * Step 3 (Deactivate Account): Validate verificationToken and deactivate the account.
 */
const deactivateAccount = async (req, res) => {
  try {
    const { user } = req.user;
    const verificationToken = req.headers["x-verification-token"];

    const userInfo = await User.findById(user._id);

    if (!userInfo) {
      return res.status(404).json({
        error: true,
        message: "User not found",
      });
    }

    if (userInfo.isActive === false) {
      return res.status(400).json({
        error: true,
        message: "Account is already deactivated",
      });
    }

    const tokenCheck = validateVerificationToken(
      verificationToken,
      userInfo,
      "deactivate-account",
    );
    if (!tokenCheck.valid) {
      return res.status(tokenCheck.status).json({
        error: true,
        message: tokenCheck.message,
      });
    }

    userInfo.isActive = false;
    userInfo.deactivatedAt = new Date();
    userInfo.verificationTokenId = null;
    clearUserOTP(userInfo);
    await userInfo.save();

    return res.status(200).json({
      error: false,
      message:
        "Account deactivated successfully. You can log in again after 48 hours.",
    });
  } catch (error) {
    console.error("Deactivate account error:", error);

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

/**
 * Step 1 (Delete Account): Verify current password and send deletion OTP.
 */
const verifyDeletePassword = (req, res) => {
  return verifyPasswordAndSendOTP(req, res, "delete-account");
};

/**
 * Step 2 (Delete Account): Verify OTP and issue single-use deleteToken.
 */
const verifyDeleteOTP = (req, res) => {
  return verifyOperationOTP(req, res, "delete-account", "deleteToken");
};

/**
 * Step 3 (Delete Account): Validate deleteToken and permanently delete user and notes.
 */
const deleteUser = async (req, res) => {
  const { user } = req.user;
  const deleteToken = req.headers["x-delete-token"];

  if (!deleteToken) {
    return res.status(401).json({
      error: true,
      message: "OTP verification is required",
    });
  }

  const session = await mongoose.startSession();

  try {
    const userInfo = await User.findById(user._id);
    if (!userInfo) {
      return res.status(404).json({
        error: true,
        message: "User not found",
      });
    }

    const tokenCheck = validateVerificationToken(
      deleteToken,
      userInfo,
      "delete-account",
    );
    if (!tokenCheck.valid) {
      return res.status(tokenCheck.status).json({
        error: true,
        message: tokenCheck.message,
      });
    }

    let deletedNotesCount = 0;

    await session.withTransaction(async () => {
      // Delete all notes belonging to the authenticated user
      const notesResult = await Note.deleteMany(
        { userId: user._id },
        { session },
      );

      deletedNotesCount = notesResult.deletedCount;

      // Delete the user account
      const deletedUser = await User.findByIdAndDelete(user._id, { session });

      if (!deletedUser) {
        const error = new Error("User not found");
        error.statusCode = 404;
        throw error;
      }
    });

    return res.status(200).json({
      error: false,
      message: "Account and associated notes deleted successfully",
      deletedNotesCount,
    });
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({
        error: true,
        message: error.message,
      });
    }

    console.error("Delete account error:", error);

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  } finally {
    await session.endSession();
  }
};

module.exports = {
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
};
