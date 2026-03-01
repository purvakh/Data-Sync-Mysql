const { getSyncStatus } = require("../services/syncService");

const getStatus = async (req, res) => {
  try {
    const status = await getSyncStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getStatus };