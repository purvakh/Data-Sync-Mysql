const express = require("express");
const router = express.Router();
const { postUser, putUser } = require("../controllers/userController");

router.post("/", postUser);
router.put("/:id", putUser);

module.exports = router;