const mongoose = require("mongoose");
const config = require("../config.json");

/**
 * Connect to MongoDB using the existing connection configuration.
 */
const connectDB = async () => {
  try {
    await mongoose.connect(config.connectionString);
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  }
};

module.exports = connectDB;
