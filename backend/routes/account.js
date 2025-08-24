const express = require('express');
const { authMiddleware } = require('../middleware');
const { Account } = require('../db');

const router = express.Router();

// ------------------- Get Balance -------------------
router.get("/balance", authMiddleware, async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.userId });

    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    res.json({ balance: account.balance });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ------------------- Transfer -------------------
router.post("/transfer", authMiddleware, async (req, res) => {
  try {
    const { amount, to } = req.body;

    if (!to || !amount || amount <= 0) {
      return res.status(400).json({ message: "Invalid transfer data" });
    }

    // Fetch sender and receiver accounts
    const fromAccount = await Account.findOne({ userId: req.userId });
    const toAccount = await Account.findOne({ userId: to });

    if (!fromAccount) {
      return res.status(404).json({ message: "Sender account not found" });
    }

    if (!toAccount) {
      return res.status(404).json({ message: "Recipient account not found" });
    }

    if (fromAccount.balance < amount) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // Perform the transfer (no transaction needed for standalone DB)
    fromAccount.balance -= amount;
    toAccount.balance += amount;

    await fromAccount.save();
    await toAccount.save();

    res.json({ message: "Transfer successful", balance: fromAccount.balance });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
