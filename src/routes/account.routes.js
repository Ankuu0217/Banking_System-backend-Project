const express = require("express")
const router = express.Router()
const { authMiddleware } = require("../middleware/auth.middleware")
const accountController = require("../controllers/account.controller")



router.post("/create", authMiddleware, accountController.createAccount)
router.get("/get-account", authMiddleware, accountController.getAccount)
router.get("/balance/:accountId", authMiddleware, accountController.getBalance)


module.exports = router