const express = require("express");
const router = express.Router();
const { postOrder, putOrder } = require("../controllers/orderController");

router.post("/", postOrder);
router.put("/:id", putOrder);

module.exports = router;