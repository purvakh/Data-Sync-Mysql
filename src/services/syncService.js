const localDb = require("../db/localDb");
const centralDb = require("../db/centralDb");

const MAX_RETRIES = 5;
IS_ONLINE=true  //this is the Network Availability to sync the data 

const syncPendingRecords = async () => {
  // IS_ONLINE at call time not at module load time
  const isOnline = process.env.IS_ONLINE === "true";

  console.log(`[Sync] IS_ONLINE = "${process.env.IS_ONLINE}" → isOnline = ${isOnline}`);

  if (!isOnline) {
    console.log("[Sync] System is offline. Skipping sync.");
    return;
  }

  console.log("[Sync] Starting sync...");

  const [pendingItems] = await localDb.query(
    "SELECT * FROM sync_queue WHERE sync_status = 'PENDING' ORDER BY last_updated_at ASC"
  );

  if (pendingItems.length === 0) {
    console.log("[Sync] No pending records.");
    return;
  }

  console.log(`[Sync] Found ${pendingItems.length} pending record(s).`);

  for (const item of pendingItems) {
    const { id, table_name, record_id, operation, retry_count } = item;

    try {
      if (operation === "INSERT" || operation === "UPDATE") {
        // Fetch the record from DB_A
        const [rows] = await localDb.query(
          `SELECT * FROM ${table_name} WHERE id = ?`,
          [record_id]
        );

        if (rows.length === 0) {
          // deleted locally before sync — mark SYNCED
          await localDb.query(
            "UPDATE sync_queue SET sync_status = 'SYNCED' WHERE id = ?",
            [id]
          );
          continue;
        }

        const record = rows[0];

        if (table_name === "users") {
          const [existing] = await centralDb.query(
            "SELECT id FROM users WHERE id = ?",
            [record_id]
          );
          if (existing.length > 0) {
            await centralDb.query(
              "UPDATE users SET name = ?, email = ?, updated_at = ? WHERE id = ?",
              [record.name, record.email, record.updated_at, record_id]
            );
          } else {
            await centralDb.query(
              "INSERT INTO users (id, name, email, updated_at) VALUES (?, ?, ?, ?)",
              [record.id, record.name, record.email, record.updated_at]
            );
          }
        } else if (table_name === "orders") {
          const [existing] = await centralDb.query(
            "SELECT id FROM orders WHERE id = ?",
            [record_id]
          );
          if (existing.length > 0) {
            await centralDb.query(
              "UPDATE orders SET user_id = ?, amount = ?, status = ?, updated_at = ? WHERE id = ?",
              [record.user_id, record.amount, record.status, record.updated_at, record_id]
            );
          } else {
            await centralDb.query(
              "INSERT INTO orders (id, user_id, amount, status, updated_at) VALUES (?, ?, ?, ?, ?)",
              [record.id, record.user_id, record.amount, record.status, record.updated_at]
            );
          }
        }

      } else if (operation === "DELETE") {
        await centralDb.query(`DELETE FROM ${table_name} WHERE id = ?`, [record_id]);
      }

      //  DB_B write succeeded mark SYNCED in sync_queue
      await localDb.query(
        "UPDATE sync_queue SET sync_status = 'SYNCED' WHERE id = ?",
        [id]
      );
      console.log(`[Sync] Synced: ${table_name} #${record_id} (${operation})`);

    } catch (err) {
      console.error(`[Sync]  Failed for queue id ${id} [${table_name} #${record_id}]:`, err.message);

      const newRetryCount = retry_count + 1;

      if (newRetryCount >= MAX_RETRIES) {
        await localDb.query(
          "UPDATE sync_queue SET sync_status = 'FAILED', retry_count = ? WHERE id = ?",
          [newRetryCount, id]
        );
        console.warn(`[Sync] Max retries reached for queue id ${id}. Marked as FAILED.`);
      } else {
        await localDb.query(
          "UPDATE sync_queue SET retry_count = ?, sync_status = 'PENDING' WHERE id = ?",
          [newRetryCount, id]
        );
        console.log(`[Sync] Will retry queue id ${id} (attempt ${newRetryCount}/${MAX_RETRIES})`);
      }
    }
  }

  console.log("[Sync] Sync complete.");
};

const getSyncStatus = async () => {
  const [rows] = await localDb.query(
    "SELECT sync_status, COUNT(*) as count FROM sync_queue GROUP BY sync_status"
  );

  const result = { PENDING: 0, SYNCED: 0, FAILED: 0 };
  rows.forEach((r) => (result[r.sync_status] = r.count));

  const [recent] = await localDb.query(
    "SELECT * FROM sync_queue ORDER BY last_updated_at DESC LIMIT 20"
  );

  return { summary: result, recent };
};

module.exports = { syncPendingRecords, getSyncStatus };