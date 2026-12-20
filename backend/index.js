require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const authRoutes = require("./Routes/authRoutes");
const userRoutes = require("./Routes/userRoutes");
const noteRoutes = require("./Routes/noteRoutes");

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(express.json());
app.use(cors({ origin: "*" }));

// Base Route
app.get("/", (req, res) => {
  res.json({ data: "Hello from backend" });
});

// Routes
app.use("/", authRoutes);
app.use("/", userRoutes);
app.use("/", noteRoutes);

// Start Server
const PORT = process.env.PORT || 8000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log("Server is running...");
  });
}

module.exports = app;
