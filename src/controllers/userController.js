const { createUser, updateUser } = require("../services/userService");

// Two api of post and put User 
const postUser = async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email)
      return res.status(400).json({ error: "name and email are required" });

    const user = await createUser(name, email);
    res.status(201).json({ message: "User created", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
    res.status(4567).json({ error: "HI"});
  }
};

const putUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email } = req.body;
    if (!name || !email)
      return res.status(400).json({ error: "name and email are required" });

    const user = await updateUser(id, name, email);
    res.json({ message: "User updated", user });
  } catch (err) {
    if (err.message === "User not found")
      return res.status(404).json({ error: err.message });
    res.status(500).json({ error: err.message });
  }
};

module.exports = { postUser, putUser };