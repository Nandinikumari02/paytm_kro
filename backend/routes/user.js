const express = require("express");
const router = express.Router();
const zod = require("zod");
const { User, Account } = require("../db");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config");
const { authMiddleware } = require("../middleware");

// ----------------- Validation Schemas -----------------
const signupBody = zod.object({
  username: zod.string().email(),
  firstName: zod.string(),
  lastName: zod.string(),
  password: zod.string(),
});

const signinBody = zod.object({
  username: zod.string().email(),
  password: zod.string(),
});

const updateBody = zod.object({
  password: zod.string().optional(),
  firstName: zod.string().optional(),
  lastName: zod.string().optional(),
});

// ----------------- Signup Route -----------------
router.post("/signup", async (req, res) => {
  try {
    // 1. Validate input
    const parsed = signupBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors.map((e) => e.message).join(", "),
      });
    }

    // 2. Check if user exists
    const existingUser = await User.findOne({ username: req.body.username });
    if (existingUser) {
      return res.status(409).json({ message: "Email already taken" });
    }

    // 3. Create user
    const user = await User.create({
      username: req.body.username,
      password: req.body.password, // TODO: hash password before saving
      firstName: req.body.firstName,
      lastName: req.body.lastName,
    });

    // 4. Create account
    await Account.create({
      userId: user._id,
      balance: 1 + Math.random() * 10000,
    });

    // 5. Generate JWT
    const token = jwt.sign({ userId: user._id }, JWT_SECRET);

    res.status(201).json({
      message: "User created successfully",
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ----------------- Signin Route -----------------
router.post("/signin", async (req, res) => {
  try {
    // 1. Validate input
    const parsed = signinBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors.map((e) => e.message).join(", "),
      });
    }

    // 2. Find user
    const user = await User.findOne({
      username: req.body.username,
      password: req.body.password, // TODO: compare hashed password if used
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // 3. Generate JWT
    const token = jwt.sign({ userId: user._id }, JWT_SECRET);

    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ----------------- Update Route -----------------
router.put("/", authMiddleware, async (req, res) => {
  try {
    const parsed = updateBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors.map((e) => e.message).join(", "),
      });
    }

    await User.updateOne({ _id: req.userId }, req.body);

    res.json({ message: "Updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ----------------- Bulk Users Route -----------------
router.get("/bulk", async (req, res) => {
  try {
    const filter = req.query.filter || "";

    const users = await User.find({
      $or: [
        { firstName: { $regex: filter, $options: "i" } },
        { lastName: { $regex: filter, $options: "i" } },
      ],
    });

    res.json({
      users: users.map((user) => ({
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        _id: user._id,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
