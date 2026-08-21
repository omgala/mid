const express = require("express");

const {
    register,
    login,
    forgotPassword,
    resetPassword,
    getMe,
    updateProfile
} = require("../controllers/authController");

const { authenticateToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

router.get("/me", authenticateToken, getMe);
router.put("/profile", authenticateToken, updateProfile);

module.exports = router;