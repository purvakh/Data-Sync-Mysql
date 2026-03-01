const localDb = require("../db/localDb");

// module of the backend where the createUser and UpdateUser is there with email and name entry 

const createUser = async (name, email) => {
  const conn = await localDb.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      "INSERT INTO users (name, email, updated_at) VALUES (?, ?, NOW())",
      [name, email]
    );
    const userId = result.insertId;

    await conn.query(
      "INSERT INTO sync_queue (table_name, record_id, operation, last_updated_at, sync_status, retry_count) VALUES (?, ?, 'INSERT', NOW(), 'PENDING', 0)",
      ["users", userId]
    );

    await conn.commit();
    return { id: userId, name, email };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

const updateUser = async (id, name, email) => {
  const conn = await localDb.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      "UPDATE users SET name = ?, email = ?, updated_at = NOW() WHERE id = ?",
      [name, email, id]
    );

    if (result.affectedRows === 0) throw new Error("User not found");

    await conn.query(
      "INSERT INTO sync_queue (table_name, record_id, operation, last_updated_at, sync_status, retry_count) VALUES (?, ?, 'UPDATE', NOW(), 'PENDING', 0)",
      ["users", id]
    );

    await conn.commit();
    return { id, name, email };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

module.exports = { createUser, updateUser };