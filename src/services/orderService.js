const localDb = require("../db/localDb");

const createOrder = async (user_id, amount, status) => {
  const conn = await localDb.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      "INSERT INTO orders (user_id, amount, status, updated_at) VALUES (?, ?, ?, NOW())",
      [user_id, amount, status || "pending"]
    );
    const orderId = result.insertId;

    await conn.query(
      "INSERT INTO sync_queue (table_name, record_id, operation, last_updated_at, sync_status, retry_count) VALUES (?, ?, 'INSERT', NOW(), 'PENDING', 0)",
      ["orders", orderId]
    );

    await conn.commit();
    return { id: orderId, user_id, amount, status };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

const updateOrder = async (id, amount, status) => {
  const conn = await localDb.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      "UPDATE orders SET amount = ?, status = ?, updated_at = NOW() WHERE id = ?",
      [amount, status, id]
    );

    if (result.affectedRows === 0) throw new Error("Order not found");

    await conn.query(
      "INSERT INTO sync_queue (table_name, record_id, operation, last_updated_at, sync_status, retry_count) VALUES (?, ?, 'UPDATE', NOW(), 'PENDING', 0)",
      ["orders", id]
    );

    await conn.commit();
    return { id, amount, status };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

module.exports = { createOrder, updateOrder };