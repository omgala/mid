const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const pool = require("../config/database");

async function registerStudent({
    email,
    password,
    fullName,
    department,
    yearOfStudy,
    avatarSeed = "mindgrid-avatar",
    avatarStyle = "bottts",
    avatarBgColor = "#0d9488",
    dailyReminder = "08:30 PM",
    shareAnonymizedData = true,
    emergencyContact = null
}) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Check whether email already exists
        const existingUser = await client.query(
            "SELECT id FROM users WHERE email = $1",
            [email.toLowerCase().trim()]
        );

        if (existingUser.rows.length > 0) {
            throw new Error("EMAIL_EXISTS");
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create user
        const userResult = await client.query(
            `
            INSERT INTO users (
                email,
                password_hash,
                role
            )
            VALUES ($1, $2, 'STUDENT')
            RETURNING id, email, role
            `,
            [email.toLowerCase().trim(), passwordHash]
        );

        const user = userResult.rows[0];

        // Generate anonymous student ID
        const anonymousId =
            "MG-" +
            crypto.randomBytes(4).toString("hex").toUpperCase();

        const emergencyContactJson = emergencyContact ? JSON.stringify(emergencyContact) : null;

        // Create student profile with Reddit-style avatar settings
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
                share_anonymized_data,
                emergency_contact_json
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            `,
            [
                user.id,
                anonymousId,
                department || null,
                yearOfStudy ? parseInt(yearOfStudy, 10) || null : null,
                anonymousId,
                avatarSeed,
                avatarStyle,
                avatarBgColor,
                dailyReminder,
                shareAnonymizedData,
                emergencyContactJson
            ]
        );

        // Store identity separately for FERPA compliance
        await client.query(
            `
            INSERT INTO student_identities (
                user_id,
                full_name,
                email
            )
            VALUES ($1, $2, $3)
            `,
            [
                user.id,
                fullName,
                email.toLowerCase().trim()
            ]
        );

        await client.query("COMMIT");

        const token = jwt.sign(
            {
                userId: user.id,
                role: user.role
            },
            process.env.JWT_SECRET || "mindgrid-super-secret-key-2026",
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "7d"
            }
        );

        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: fullName,
                role: user.role,
                anonymousId,
                department,
                yearOfStudy,
                avatarSeed,
                avatarStyle,
                avatarBgColor,
                dailyReminder,
                shareAnonymizedData,
                emergencyContact
            }
        };

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}


async function loginUser(email, password, expectedRole = null) {
    const cleanEmail = (email || "").toLowerCase().trim();

    const result = await pool.query(
        `
        SELECT
            id,
            email,
            password_hash,
            role,
            is_active
        FROM users
        WHERE LOWER(email) = $1
        `,
        [cleanEmail]
    );

    if (result.rows.length === 0) {
        throw new Error("INVALID_CREDENTIALS");
    }

    const user = result.rows[0];

    if (!user.is_active) {
        throw new Error("ACCOUNT_INACTIVE");
    }

    const passwordCorrect = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordCorrect) {
        throw new Error("INVALID_CREDENTIALS");
    }

    // Role verification to prevent cross-portal access
    if (expectedRole) {
        const normalizedExpected = expectedRole.toUpperCase();
        if (user.role !== normalizedExpected) {
            if (user.role === 'STUDENT' && normalizedExpected === 'ADMIN') {
                throw new Error("STUDENT_TRYING_ADMIN");
            } else if (user.role === 'ADMIN' && normalizedExpected === 'STUDENT') {
                throw new Error("ADMIN_TRYING_STUDENT");
            } else {
                throw new Error("ROLE_MISMATCH");
            }
        }
    }

    const token = jwt.sign(
        {
            userId: user.id,
            role: user.role
        },
        process.env.JWT_SECRET || "mindgrid-super-secret-key-2026",
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "7d"
        }
    );

    // Fetch profile details if student
    let profileData = {};
    if (user.role === 'STUDENT') {
        const profileRes = await pool.query(
            `
            SELECT 
                sp.student_id,
                sp.department,
                sp.year_of_study,
                sp.anonymous_id,
                sp.avatar_seed,
                sp.avatar_style,
                sp.avatar_bg_color,
                sp.daily_reminder,
                sp.share_anonymized_data,
                sp.emergency_contact_json,
                si.full_name
            FROM student_profiles sp
            LEFT JOIN student_identities si ON si.user_id = sp.user_id
            WHERE sp.user_id = $1
            `,
            [user.id]
        );

        if (profileRes.rows.length > 0) {
            const p = profileRes.rows[0];
            let emergencyContact = null;
            try {
                if (p.emergency_contact_json) {
                    emergencyContact = typeof p.emergency_contact_json === 'string'
                        ? JSON.parse(p.emergency_contact_json)
                        : p.emergency_contact_json;
                }
            } catch (e) {}

            profileData = {
                name: p.full_name || "Student",
                studentId: p.student_id || p.anonymous_id,
                anonymousId: p.anonymous_id,
                department: p.department,
                major: p.department,
                yearOfStudy: p.year_of_study,
                avatarSeed: p.avatar_seed || "mindgrid-anonymous",
                avatarStyle: p.avatar_style || "bottts",
                avatarBgColor: p.avatar_bg_color || "#0d9488",
                dailyReminder: p.daily_reminder || "08:30 PM",
                shareAnonymizedData: p.share_anonymized_data ?? true,
                emergencyContact
            };
        }
    } else if (user.role === 'ADMIN') {
        profileData = {
            name: "Dr. Arthur Vance",
            title: "Dean of Student Mental Health Consortium",
            avatarSeed: "admin-vance",
            avatarStyle: "bottts",
            avatarBgColor: "#4f46e5"
        };
    }

    return {
        token,
        user: {
            id: user.id,
            email: user.email,
            role: user.role.toLowerCase(),
            ...profileData
        }
    };
}


async function forgotPassword(email) {
    const cleanEmail = (email || "").toLowerCase().trim();

    const userRes = await pool.query(
        "SELECT id, email FROM users WHERE LOWER(email) = $1",
        [cleanEmail]
    );

    if (userRes.rows.length === 0) {
        // Return success message regardless to prevent user enumeration
        return {
            success: true,
            message: "If your email is registered, a password recovery code has been generated."
        };
    }

    const user = userRes.rows[0];

    // Generate 6-digit numeric reset code and secure token
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const tokenHash = crypto.createHash("sha256").update(resetCode + user.id).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await pool.query(
        `
        INSERT INTO password_reset_tokens (
            user_id,
            token_hash,
            reset_code,
            expires_at,
            used
        )
        VALUES ($1, $2, $3, $4, FALSE)
        `,
        [user.id, tokenHash, resetCode, expiresAt]
    );

    console.log(`[MindGrid Password Reset] Reset code for ${cleanEmail}: ${resetCode}`);

    return {
        success: true,
        message: "Password recovery code sent successfully.",
        // For development/demo convenience, return code in response
        demoResetCode: resetCode
    };
}


async function resetPassword(email, resetCode, newPassword) {
    const cleanEmail = (email || "").toLowerCase().trim();

    if (!newPassword || newPassword.length < 6) {
        throw new Error("PASSWORD_TOO_SHORT");
    }

    const userRes = await pool.query(
        "SELECT id FROM users WHERE LOWER(email) = $1",
        [cleanEmail]
    );

    if (userRes.rows.length === 0) {
        throw new Error("INVALID_RESET_REQUEST");
    }

    const user = userRes.rows[0];

    const tokenRes = await pool.query(
        `
        SELECT id, expires_at, used
        FROM password_reset_tokens
        WHERE user_id = $1
        AND reset_code = $2
        ORDER BY created_at DESC
        LIMIT 1
        `,
        [user.id, resetCode.trim()]
    );

    if (tokenRes.rows.length === 0) {
        throw new Error("INVALID_CODE");
    }

    const resetToken = tokenRes.rows[0];

    if (resetToken.used) {
        throw new Error("CODE_ALREADY_USED");
    }

    if (new Date(resetToken.expires_at) < new Date()) {
        throw new Error("CODE_EXPIRED");
    }

    const newHash = await bcrypt.hash(newPassword, 12);

    await pool.query(
        "UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [newHash, user.id]
    );

    await pool.query(
        "UPDATE password_reset_tokens SET used = TRUE WHERE id = $1",
        [resetToken.id]
    );

    return {
        success: true,
        message: "Password updated successfully. You can now log in with your new password."
    };
}


async function getStudentProfile(userId) {
    const profileRes = await pool.query(
        `
        SELECT 
            sp.student_id,
            sp.department,
            sp.year_of_study,
            sp.anonymous_id,
            sp.avatar_seed,
            sp.avatar_style,
            sp.avatar_bg_color,
            sp.daily_reminder,
            sp.share_anonymized_data,
            sp.emergency_contact_json,
            si.full_name,
            u.email,
            u.role
        FROM users u
        JOIN student_profiles sp ON sp.user_id = u.id
        LEFT JOIN student_identities si ON si.user_id = u.id
        WHERE u.id = $1
        `,
        [userId]
    );

    if (profileRes.rows.length === 0) {
        throw new Error("PROFILE_NOT_FOUND");
    }

    const p = profileRes.rows[0];
    let emergencyContact = null;
    try {
        if (p.emergency_contact_json) {
            emergencyContact = typeof p.emergency_contact_json === 'string'
                ? JSON.parse(p.emergency_contact_json)
                : p.emergency_contact_json;
        }
    } catch (e) {}

    return {
        id: userId,
        email: p.email,
        role: p.role.toLowerCase(),
        name: p.full_name || "Student",
        studentId: p.student_id || p.anonymous_id,
        anonymousId: p.anonymous_id,
        department: p.department,
        major: p.department,
        yearOfStudy: p.year_of_study,
        avatarSeed: p.avatar_seed || "mindgrid-anonymous",
        avatarStyle: p.avatar_style || "bottts",
        avatarBgColor: p.avatar_bg_color || "#0d9488",
        dailyReminder: p.daily_reminder || "08:30 PM",
        shareAnonymizedData: p.share_anonymized_data ?? true,
        emergencyContact
    };
}


async function updateStudentProfile(userId, updates) {
    const {
        name,
        major,
        department,
        yearOfStudy,
        avatarSeed,
        avatarStyle,
        avatarBgColor,
        dailyReminder,
        shareAnonymizedData,
        emergencyContact
    } = updates;

    const deptToSave = department || major || null;
    const emergencyContactJson = emergencyContact ? JSON.stringify(emergencyContact) : null;

    if (name) {
        await pool.query(
            `
            UPDATE student_identities
            SET full_name = $1, updated_at = CURRENT_TIMESTAMP
            WHERE user_id = $2
            `,
            [name, userId]
        );
    }

    await pool.query(
        `
        UPDATE student_profiles
        SET 
            department = COALESCE($1, department),
            year_of_study = COALESCE($2, year_of_study),
            avatar_seed = COALESCE($3, avatar_seed),
            avatar_style = COALESCE($4, avatar_style),
            avatar_bg_color = COALESCE($5, avatar_bg_color),
            daily_reminder = COALESCE($6, daily_reminder),
            share_anonymized_data = COALESCE($7, share_anonymized_data),
            emergency_contact_json = COALESCE($8, emergency_contact_json),
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = $9
        `,
        [
            deptToSave,
            yearOfStudy || null,
            avatarSeed || null,
            avatarStyle || null,
            avatarBgColor || null,
            dailyReminder || null,
            shareAnonymizedData !== undefined ? shareAnonymizedData : null,
            emergencyContactJson,
            userId
        ]
    );

    return getStudentProfile(userId);
}


module.exports = {
    registerStudent,
    loginUser,
    forgotPassword,
    resetPassword,
    getStudentProfile,
    updateStudentProfile
};