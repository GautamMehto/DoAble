const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const userSchema = new Schema({
  fullName: { type: String },
  email: {
    type: String,
    required: true, //required constraint to ensure that every user must have an email address
    unique: true, //unique constraint to ensure no two users can have the same email address
    // match: [/\S+@\S+\.\S+/, "is invalid"], //regex pattern to validate email format
  },
  password: {
    type: String,
    required: true, //required constraint to ensure that every user must have a password
  },
  gender: {
    type: String,
    enum: ["male", "female"],
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  deactivatedAt: {
    type: Date,
    default: null,
  },
  otp: {
    type: String,
    default: null,
  },
  otpExpiresAt: {
    type: Date,
    default: null,
  },
  otpPurpose: {
    type: String,
    enum: [
      "signup",
      "reset-password",
      "deactivate-account",
      "delete-account",
    ],
    default: null,
  },
  otpAttempts: {
    type: Number,
    default: 0,
  },
  otpLastSentAt: {
    type: Date,
    default: null,
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  verificationTokenId: {
    type: String,
    default: null,
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", userSchema);
