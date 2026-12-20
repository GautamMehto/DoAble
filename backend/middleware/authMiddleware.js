const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

// Existing authentication middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      error: true,
      message: "Access token required",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    const userId = decoded.user?._id;

    if (!userId) {
      return res.status(401).json({
        error: true,
        message: "Invalid access token",
      });
    }

    const userInfo = await User.findById(userId).select(
      "_id isActive isEmailVerified",
    );

    if (!userInfo) {
      return res.status(401).json({
        error: true,
        message: "User account not found",
      });
    }

    if (userInfo.isEmailVerified === false) {
      return res.status(403).json({
        error: true,
        message: "Please verify your email address",
      });
    }

    if (userInfo.isActive === false) {
      return res.status(403).json({
        error: true,
        message: "Your account is deactivated",
      });
    }

    req.user = {
      user: {
        _id: userInfo._id,
      },
    };

    return next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        error: true,
        message: "Invalid or expired access token",
      });
    }

    console.error("Authentication error:", error);

    return res.status(500).json({
      error: true,
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  authenticateToken,
};
