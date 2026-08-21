require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");
const pool = require("../src/config/database");

async function runMigrationsAndSeed() {
    console.log("Running MindGrid Database Migrations & Seeds on E: drive...");

    try {
        const schemaDir = path.join(__dirname, "../../database/schema");
        const files = fs.readdirSync(schemaDir).filter(f => f.endsWith(".sql")).sort();

        for (const file of files) {
            console.log(`Applying migration: ${file}`);
            const sql = fs.readFileSync(path.join(schemaDir, file), "utf-8");
            try {
                await pool.query(sql);
            } catch (err) {
                // Ignore "already exists" or idempotent migration warnings
                console.log(`  -> Notice on ${file}: ${err.message}`);
            }
        }

        console.log("Creating default Admin and Student accounts if not present...");
        const adminPassHash = await bcrypt.hash("Admin@123", 12);
        const studentPassHash = await bcrypt.hash("Student@123", 12);

        // Seed Admin
        const adminRes = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            ["admin@university.edu"]
        );

        if (adminRes.rows.length === 0) {
            await pool.query(
                `
                INSERT INTO users (email, password_hash, role, is_active)
                VALUES ('admin@university.edu', $1, 'ADMIN', TRUE)
                `,
                [adminPassHash]
            );
            console.log("  ✓ Created Admin: admin@university.edu / Admin@123");
        }

        // Seed Student Maya Lin
        const studentRes = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            ["maya.lin@university.edu"]
        );

        if (studentRes.rows.length === 0) {
            const userRes = await pool.query(
                `
                INSERT INTO users (email, password_hash, role, is_active)
                VALUES ('maya.lin@university.edu', $1, 'STUDENT', TRUE)
                RETURNING id
                `,
                [studentPassHash]
            );
            const studentUserId = userRes.rows[0].id;

            await pool.query(
                `
                INSERT INTO student_profiles (
                    user_id, student_id, department, year_of_study, anonymous_id,
                    avatar_seed, avatar_style, avatar_bg_color, daily_reminder, share_anonymized_data
                )
                VALUES ($1, 'U-2024-8849', 'Cognitive Science & Design', 3, 'MG-8849B2',
                    'maya-lin-snoo', 'bottts', '#0d9488', '08:30 PM', TRUE)
                `,
                [studentUserId]
            );

            await pool.query(
                `
                INSERT INTO student_identities (user_id, full_name, email)
                VALUES ($1, 'Maya Lin', 'maya.lin@university.edu')
                `,
                [studentUserId]
            );
            console.log("  ✓ Created Student: maya.lin@university.edu / Student@123");
        }

        console.log("MindGrid Database Initialization Complete.");
    } catch (error) {
        console.error("Database initialization failed:", error);
    }
}

if (require.main === module) {
    runMigrationsAndSeed().then(() => process.exit(0));
}

module.exports = { runMigrationsAndSeed };
