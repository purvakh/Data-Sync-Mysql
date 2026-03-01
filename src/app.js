const path = require("path");
const fs = require("fs");

require("dotenv").config();

const express = require("express");
const localDb = require("./db/localDb");

const userRoutes = require("./routes/userRoutes");
const orderRoutes = require("./routes/orderRoutes");
const syncRoutes = require("./routes/syncRoutes");

const app = express();
app.use(express.json());

require("./cron/syncCron");

app.get("/", async (req, res) => {
  try {
    await localDb.query("SELECT 1");
    res.json({ message: "Database Connected!", is_online: process.env.IS_ONLINE });
  } catch (error) {
    res.status(500).json({ error: "Database connection failed" });
  }
});

app.use("/users", userRoutes);
app.use("/orders", orderRoutes);
app.use("/sync", syncRoutes);

app.listen(5000, () => {
  console.log("Server running on port 5000");
  console.log("IS_ONLINE =", process.env.IS_ONLINE);
});