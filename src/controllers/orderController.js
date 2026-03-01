const { createOrder, updateOrder } = require("../services/orderService");

const postOrder = async (req, res) => {
  try {
    const { user_id, amount, status } = req.body;
    if (!user_id || !amount)
      return res.status(400).json({ error: "user_id and amount are required" });

    const order = await createOrder(user_id, amount, status);
    res.status(201).json({ message: "Order created", order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const putOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, status } = req.body;
    if (!amount || !status)
      return res.status(400).json({ error: "amount and status are required" });

    const order = await updateOrder(id, amount, status);
    res.json({ message: "Order updated", order });
  } catch (err) {
    if (err.message === "Order not found")
      return res.status(404).json({ error: err.message });
    res.status(500).json({ error: err.message });
  }
};

module.exports = { postOrder, putOrder };