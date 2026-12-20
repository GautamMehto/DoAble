const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";
const BREVO_TIMEOUT_MS = 10000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const OTP_PURPOSES = [
  "signup",
  "reset-password",
  "deactivate-account",
  "delete-account",
];
const OTP_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;

const EMAIL_TEMPLATES = {
  signup: {
    subject: "Doable - Verify your email address",
    heading: "Email Verification",
    intro: "Use this verification code to complete your Doable registration:",
  },
  "reset-password": {
    subject: "Doable - Password reset verification code",
    heading: "Password Reset Verification",
    intro: "Use this verification code to confirm your Doable password reset:",
  },
  "deactivate-account": {
    subject: "Doable - Account deactivation verification code",
    heading: "Account Deactivation Verification",
    intro:
      "Use this verification code to confirm deactivating your Doable account:",
  },
  "delete-account": {
    subject: "Doable - Account deletion verification code",
    heading: "Account Deletion Verification",
    intro:
      "Use this verification code to confirm removing your Doable account:",
  },
};

class EmailServiceError extends Error {
  constructor(message, { statusCode = 500, code = "EMAIL_ERROR" } = {}) {
    super(message);
    this.name = "EmailServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Generate a cryptographically secure 6-digit OTP string.
 */
function generateOTP() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Hash a value using HMAC-SHA256 with the server secret.
 */
function hashValue(value) {
  const secret = process.env.ACCESS_TOKEN_SECRET || "doable-otp-secret";
  return crypto
    .createHmac("sha256", secret)
    .update(String(value))
    .digest("hex");
}

/**
 * Constant-time comparison between a plain value and a stored HMAC-SHA256 hex digest.
 */
function verifyHashedValue(plainValue, storedHash) {
  if (!plainValue || !storedHash) return false;
  const candidateHash = hashValue(plainValue);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Build purpose-specific email content preserving the existing HTML design.
 */
function buildOTPEmail(purpose, otp, recipientName = "") {
  const template = EMAIL_TEMPLATES[purpose] || EMAIL_TEMPLATES.signup;
  const safeName = recipientName ? escapeHtml(recipientName) : "";
  const greeting = safeName
    ? `<p style="margin:0 0 12px;">Hi ${safeName},</p>`
    : "";

  return {
    subject: template.subject,
    text: `${template.heading}\n\n${recipientName ? `Hi ${recipientName},\n\n` : ""}${template.intro}\n\nVerification Code: ${otp}\n\nThis code expires in 15 minutes. If you did not request this code, you can safely ignore this email.`,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(template.subject)}</title>
</head>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:24px;">
    <h2 style="margin:0 0 16px;font-size:20px;color:#0f172a;">${escapeHtml(template.heading)}</h2>
    ${greeting}
    <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#334155;">${escapeHtml(template.intro)}</p>
    <div style="margin:20px 0;padding:14px 18px;background:#f1f5f9;border-radius:6px;text-align:center;">
      <h1 style="margin:0;letter-spacing:6px;font-size:28px;color:#2b85ff;">${escapeHtml(otp)}</h1>
    </div>
    <p style="margin:0 0 8px;font-size:13px;color:#475569;">This code expires in 15 minutes.</p>
    <p style="margin:0;font-size:12px;color:#64748b;">If you did not request this code, you can safely ignore this email.</p>
  </div>
</body>
</html>`,
  };
}

function maskEmail(email) {
  const [localPart = "", domain = ""] = String(email || "").split("@");
  if (!domain) return "***";
  return `${localPart.slice(0, 2)}***@${domain}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Send an OTP email using the official Brevo Transactional Email API.
 * Supports both positional args (email, otp, purpose, recipientName) and an options object.
 */
async function sendOTP(
  emailOrOptions,
  otpArg,
  purposeArg = "signup",
  nameArg = "",
) {
  const opts =
    typeof emailOrOptions === "object" && emailOrOptions !== null
      ? emailOrOptions
      : {
          email: emailOrOptions,
          otp: otpArg,
          purpose: purposeArg,
          name: nameArg,
        };

  const recipientEmail = String(opts.email || "").trim();
  const recipientName = String(opts.name || "").trim();
  const otp = String(opts.otp || "").trim();
  const purpose = opts.purpose || "signup";

  const apiKey = String(process.env.BREVO_API_KEY || "").trim();
  if (!apiKey) {
    console.error("Brevo configuration error: BREVO_API_KEY is missing.");
    throw new EmailServiceError(
      "Email service is not configured. Missing Brevo API key.",
      { statusCode: 500, code: "MISSING_API_KEY" },
    );
  }

  const senderEmail = String(process.env.BREVO_SENDER_EMAIL || "").trim();
  const senderName = String(process.env.BREVO_SENDER_NAME || "Doable").trim();

  if (!senderEmail || !EMAIL_REGEX.test(senderEmail)) {
    console.error(
      "Brevo configuration error: BREVO_SENDER_EMAIL is missing or invalid.",
    );
    throw new EmailServiceError(
      "Email service sender configuration is invalid.",
      { statusCode: 500, code: "INVALID_SENDER" },
    );
  }

  if (!recipientEmail || !EMAIL_REGEX.test(recipientEmail)) {
    throw new EmailServiceError("Valid recipient email address is required.", {
      statusCode: 400,
      code: "INVALID_RECIPIENT",
    });
  }

  const payload = {
    sender: {
      name: senderName,
      email: senderEmail,
    },
    replyTo: {
      email: senderEmail,
      name: senderName,
    },
    to: [
      {
        email: recipientEmail,
        ...(recipientName ? { name: recipientName } : {}),
      },
    ],
    tags: [purpose],
  };

  const rawTemplateId = process.env.BREVO_TEMPLATE_ID;
  if (rawTemplateId !== undefined && String(rawTemplateId).trim() !== "") {
    const parsedTemplateId = Number(rawTemplateId);
    if (!Number.isInteger(parsedTemplateId) || parsedTemplateId <= 0) {
      console.error("Brevo configuration error: invalid BREVO_TEMPLATE_ID.");
      throw new EmailServiceError("Invalid email template configuration.", {
        statusCode: 500,
        code: "INVALID_TEMPLATE_ID",
      });
    }
    payload.templateId = parsedTemplateId;
    payload.params = {
      OTP: otp,
      NAME: recipientName || recipientEmail,
      PURPOSE: purpose,
    };
  } else {
    const { subject, text, html } = buildOTPEmail(purpose, otp, recipientName);
    payload.subject = subject;
    payload.htmlContent = html;
    payload.textContent = text;
  }

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), BREVO_TIMEOUT_MS);

  let response;
  let responseData = null;

  try {
    response = await fetch(BREVO_API_URL, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const rawBody = await response.text();
    if (rawBody) {
      try {
        responseData = JSON.parse(rawBody);
      } catch {
        responseData = { raw: rawBody };
      }
    }
  } catch (error) {
    if (error.name === "AbortError") {
      console.error("Brevo API request timed out", { purpose });
      throw new EmailServiceError(
        "Email delivery timed out. Please try again.",
        { statusCode: 504, code: "BREVO_TIMEOUT" },
      );
    }

    console.error("Brevo API network error", {
      purpose,
      message: error.message,
    });
    throw new EmailServiceError(
      "Unable to reach email service. Please try again.",
      { statusCode: 502, code: "BREVO_NETWORK_ERROR" },
    );
  } finally {
    clearTimeout(timeoutHandle);
  }

  if (!response.ok) {
    const providerCode = responseData?.code || null;
    const providerMessage = responseData?.message || response.statusText;

    console.error("Brevo API rejected email request", {
      purpose,
      status: response.status,
      code: providerCode,
      message: providerMessage,
    });

    if (response.status === 401 || response.status === 403) {
      throw new EmailServiceError(
        "Email service authentication failed. Please check the Brevo API configuration.",
        { statusCode: 502, code: "BREVO_AUTH_ERROR" },
      );
    }

    if (response.status === 429) {
      throw new EmailServiceError(
        "Email service rate limit reached. Please try again later.",
        { statusCode: 429, code: "BREVO_RATE_LIMIT" },
      );
    }

    if (response.status >= 500) {
      throw new EmailServiceError(
        "Email provider is temporarily unavailable. Please try again.",
        { statusCode: 502, code: "BREVO_SERVER_ERROR" },
      );
    }

    // 400 / 404 / 422 validation errors (invalid sender, invalid recipient, missing template, etc.)
    throw new EmailServiceError(
      providerMessage || "Unable to send verification email.",
      { statusCode: 400, code: providerCode || "BREVO_VALIDATION_ERROR" },
    );
  }

  const messageId =
    responseData?.messageId ||
    (Array.isArray(responseData?.messageIds)
      ? responseData.messageIds[0]
      : null);

  // console.log("Brevo OTP email accepted", {
  //   purpose,
  //   to: maskEmail(recipientEmail),
  //   messageId,
  // });

  return {
    messageId,
    ...(responseData || {}),
  };
}

/**
 * Clear all OTP fields on a user document.
 */
function clearUserOTP(user) {
  user.otp = null;
  user.otpExpiresAt = null;
  user.otpPurpose = null;
  user.otpAttempts = 0;
  user.otpLastSentAt = null;
}

/**
 * Generate, hash, store, and email an OTP for the given user and purpose.
 */
async function issueOTPForUser(
  user,
  purpose,
  { enforceCooldown = false } = {},
) {
  if (!OTP_PURPOSES.includes(purpose)) {
    throw new Error(`Unsupported OTP purpose: ${purpose}`);
  }

  if (enforceCooldown && user.otpLastSentAt) {
    const elapsedMs = Date.now() - user.otpLastSentAt.getTime();
    if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
      const retryAfter = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      return {
        sent: false,
        status: 429,
        retryAfter,
        message: `Please wait ${retryAfter} seconds before requesting a new OTP.`,
      };
    }
  }

  const otp = generateOTP();
  user.otp = hashValue(otp);
  user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
  user.otpPurpose = purpose;
  user.otpAttempts = 0;
  user.otpLastSentAt = new Date();
  user.verificationTokenId = null;

  await user.save();

  let emailResult;
  try {
    emailResult = await sendOTP({
      email: user.email,
      name: user.fullName,
      otp,
      purpose,
    });
  } catch (error) {
    clearUserOTP(user);
    await user.save();
    throw error;
  }

  return {
    sent: true,
    messageId: emailResult?.messageId || null,
    expiresInSeconds: OTP_EXPIRY_MS / 1000,
    resendCooldownSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
  };
}

/**
 * Verify a submitted OTP against the user's stored hash, expiration, and purpose.
 */
async function verifyUserOTP(user, submittedOtp, expectedPurpose) {
  const normalizedOtp = String(submittedOtp || "").trim();

  if (!/^\d{6}$/.test(normalizedOtp)) {
    return {
      valid: false,
      status: 400,
      message: "Please enter a valid 6-digit OTP.",
    };
  }

  if (!user.otp || !user.otpExpiresAt || !user.otpPurpose) {
    return {
      valid: false,
      status: 400,
      message: "No active OTP found. Please request a new one.",
    };
  }

  if (user.otpPurpose !== expectedPurpose) {
    return {
      valid: false,
      status: 400,
      message: "Invalid OTP for this operation.",
    };
  }

  if (user.otpExpiresAt.getTime() <= Date.now()) {
    clearUserOTP(user);
    await user.save();
    return {
      valid: false,
      status: 400,
      message: "OTP has expired. Please request a new one.",
    };
  }

  if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
    return {
      valid: false,
      status: 429,
      message: "Too many incorrect OTP attempts. Please request a new OTP.",
    };
  }

  const isMatch = verifyHashedValue(normalizedOtp, user.otp);
  if (!isMatch) {
    user.otpAttempts = (user.otpAttempts || 0) + 1;
    await user.save();

    if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return {
        valid: false,
        status: 429,
        message: "Too many incorrect OTP attempts. Please request a new OTP.",
      };
    }

    return {
      valid: false,
      status: 400,
      message: "Invalid OTP. Please try again.",
    };
  }

  clearUserOTP(user);
  return { valid: true };
}

/**
 * Issue a short-lived, single-use, purpose-specific verification token.
 */
function issueVerificationToken(user, purpose) {
  const jti = crypto.randomBytes(16).toString("hex");
  user.verificationTokenId = hashValue(jti);

  const secret =
    process.env.DELETE_TOKEN_SECRET || process.env.ACCESS_TOKEN_SECRET;

  return jwt.sign(
    {
      userId: user._id.toString(),
      purpose,
      jti,
    },
    secret,
    { expiresIn: "10m" },
  );
}

/**
 * Validate a short-lived verification token against the user's active single-use token ID.
 */
function validateVerificationToken(token, user, expectedPurpose) {
  if (!token) {
    return {
      valid: false,
      status: 401,
      message: "OTP verification is required",
    };
  }

  const secret =
    process.env.DELETE_TOKEN_SECRET || process.env.ACCESS_TOKEN_SECRET;

  try {
    const decoded = jwt.verify(token, secret);

    if (
      decoded.purpose !== expectedPurpose ||
      decoded.userId !== user._id.toString() ||
      !decoded.jti ||
      !verifyHashedValue(decoded.jti, user.verificationTokenId)
    ) {
      return {
        valid: false,
        status: 403,
        message: "Invalid or already used verification authorization",
      };
    }

    return { valid: true, decoded };
  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return {
        valid: false,
        status: 401,
        message: "Verification authorization is expired or invalid",
      };
    }
    throw error;
  }
}

module.exports = {
  BREVO_API_URL,
  OTP_PURPOSES,
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_MS,
  MAX_OTP_ATTEMPTS,
  EmailServiceError,
  generateOTP,
  hashValue,
  verifyHashedValue,
  buildOTPEmail,
  sendOTP,
  clearUserOTP,
  issueOTPForUser,
  verifyUserOTP,
  issueVerificationToken,
  validateVerificationToken,
};
