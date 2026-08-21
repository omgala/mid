require("dotenv").config();

const { Pool } = require("pg");
const bcrypt = require("bcrypt");

const pool = new Pool({
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: process.env.DB_NAME || "mindgrid",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD,
});

async function seedTestAccounts() {
    const client = await pool.connect();

    try {
        console.log("Connecting directly to PostgreSQL...");

        await client.query("BEGIN");

        // =========================
        // ADMIN
        // =========================

        const adminPasswordHash = await bcrypt.hash("Admin@123", 12);

        const adminCheck = await client.query(
            "SELECT id FROM users WHERE email = $1",
            ["admin@university.edu"]
        );

        if (adminCheck.rows.length === 0) {
            await client.query(
                `
                INSERT INTO users
                    (email, password_hash, role, is_active)
                VALUES
                    ($1, $2, 'ADMIN', TRUE)
                `,
                ["admin@university.edu", adminPasswordHash]
            );

            console.log("✓ Created Admin: admin@university.edu");
        } else {
            console.log("✓ Admin already exists");
        }

        // =========================
        // STUDENT
        // =========================

        const studentPasswordHash = await bcrypt.hash("Student@123", 12);

        const studentCheck = await client.query(
            "SELECT id FROM users WHERE email = $1",
            ["maya.lin@university.edu"]
        );

        let studentUserId;

        if (studentCheck.rows.length === 0) {
            const result = await client.query(
                `
                INSERT INTO users
                    (email, password_hash, role, is_active)
                VALUES
                    ($1, $2, 'STUDENT', TRUE)
                RETURNING id
                `,
                ["maya.lin@university.edu", studentPasswordHash]
            );

            studentUserId = result.rows[0].id;

            console.log("✓ Created Student: maya.lin@university.edu");
        } else {
            studentUserId = studentCheck.rows[0].id;

            console.log("✓ Student already exists");
        }

        // =========================
        // STUDENT PROFILE
        // =========================

        const profileCheck = await client.query(
            "SELECT user_id FROM student_profiles WHERE user_id = $1",
            [studentUserId]
        );

        if (profileCheck.rows.length === 0) {
            await client.query(
                `
                INSERT INTO student_profiles (
                    user_id,
                    student_id,
                    department,
                    year_of_study,
                    anonymous_id,
                    avatar_seed,
                    avatar_style,
                    avatar_bg_color,
                    daily_reminder,
                    share_anonymized_data
                )
                VALUES (
                    $1,
                    'U-2024-8849',
                    'Cognitive Science & Design',
                    3,
                    'MG-8849B2',
                    'maya-lin-snoo',
                    'bottts',
                    '#0d9488',
                    '08:30 PM',
                    TRUE
                )
                `,
                [studentUserId]
            );

            console.log("✓ Created Maya's student profile");
        } else {
            console.log("✓ Maya's student profile already exists");
        }

        // =========================
        // STUDENT IDENTITY
        // =========================

        const identityCheck = await client.query(
            "SELECT user_id FROM student_identities WHERE user_id = $1",
            [studentUserId]
        );

        if (identityCheck.rows.length === 0) {
            await client.query(
                `
                INSERT INTO student_identities (
                    user_id,
                    full_name,
                    email
                )
                VALUES (
                    $1,
                    'Maya Lin',
                    'maya.lin@university.edu'
                )
                `,
                [studentUserId]
            );

            console.log("✓ Created Maya's identity");
        } else {
            console.log("✓ Maya's identity already exists");
        }

        await client.query("COMMIT");

        console.log("");
        console.log("==========================================");
        console.log("✓ PostgreSQL test accounts ready");
        console.log("==========================================");
        console.log("Admin:");
        console.log("  Email:    admin@university.edu");
        console.log("  Password: Admin@123");
        console.log("");
        console.log("Student:");
        console.log("  Email:    maya.lin@university.edu");
        console.log("  Password: Student@123");
        console.log("==========================================");

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("");
        console.error("❌ PostgreSQL seed failed:");
        console.error(error.message);

        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

seedTestAccounts();