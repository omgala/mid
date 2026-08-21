const { Pool } = require("pg");

const pgPool = new Pool({
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: process.env.DB_NAME || "mindgrid",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "postgres",

    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 3000
});

let isPgConnected = false;

// PostgreSQL connection events
pgPool.on("connect", () => {
    if (!isPgConnected) {
        isPgConnected = true;
        console.log("✓ Connected to PostgreSQL Database on E: drive.");
    }
});

pgPool.on("error", (err) => {
    console.error("PostgreSQL pool error:", err.message);
});

/**
 * Execute a PostgreSQL query.
 *
 * IMPORTANT:
 * - Connection errors are allowed to propagate.
 * - SQL/schema/query errors are NEVER hidden.
 * - No automatic JSON fallback.
 */
const pool = {
    async query(text, params = []) {
        try {
            return await pgPool.query(text, params);
        } catch (error) {
            console.error("PostgreSQL query failed:");
            console.error(`  Code: ${error.code || "N/A"}`);
            console.error(`  Message: ${error.message}`);

            throw error;
        }
    },

    async connect() {
        return pgPool.connect();
    },

    on(event, handler) {
        pgPool.on(event, handler);
    },

    async end() {
        return pgPool.end();
    }
};

module.exports = pool;