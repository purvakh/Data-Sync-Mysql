const cron = require("node-cron");
const { syncPendingRecords } = require("../services/syncService");

// Runs every 2 minutes
cron.schedule("*/2 * * * *", async () => {
  console.log(`[Cron] Triggered at ${new Date().toISOString()}`);
  try {
    await syncPendingRecords();
  } catch (err) {
    console.error("[Cron] Unexpected error:", err.message);
  }
});

// Also run once immediately on server start so you don't wait 2 mins
(async () => {
  console.log("[Cron] Running initial sync on startup...");
  try {
    await syncPendingRecords();
  } catch (err) {
    console.error("[Cron] Startup sync error:", err.message);
  }
})();

console.log("[Cron] Sync job scheduled every 2 minutes.");