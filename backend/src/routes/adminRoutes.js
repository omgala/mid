const express = require("express");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const {
    getAdminMetrics
} = require("../controllers/adminController");

const router = express.Router();

// Strict authorization: Only ADMIN role can access institutional metrics
router.use(
    authenticateToken,
    authorizeRoles("ADMIN")
);

router.get("/metrics", getAdminMetrics);

module.exports = router;
