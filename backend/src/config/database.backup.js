const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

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

let isPgConnected = null;

// Lightweight local fallback store on E: drive for instant development/offline resilience
const fallbackStorePath = path.join(__dirname, "../../../database/local_fallback_store.json");

function getFallbackStore() {
    try {
        if (!fs.existsSync(fallbackStorePath)) {
            const initial = {
                users: [],
                student_profiles: [],
                student_identities: [],
                password_reset_tokens: [],
                mood_entries: [],
                assessments: [],
                assessment_responses: [],
                appointments: [],
                journal_entries: []
            };
            fs.writeFileSync(fallbackStorePath, JSON.stringify(initial, null, 2), "utf-8");
            return initial;
        }
        return JSON.parse(fs.readFileSync(fallbackStorePath, "utf-8"));
    } catch (e) {
        return { users: [], student_profiles: [], student_identities: [], password_reset_tokens: [], mood_entries: [] };
    }
}

function saveFallbackStore(data) {
    try {
        fs.writeFileSync(fallbackStorePath, JSON.stringify(data, null, 2), "utf-8");
    } catch (e) {
        console.error("Failed to save fallback store:", e.message);
    }
}

// Universal query runner supporting PG with automatic transparent fallback
const pool = {
    async query(text, params = []) {
        if (isPgConnected !== false) {
            try {
                const res = await pgPool.query(text, params);
                if (isPgConnected === null) {
                    isPgConnected = true;
                    console.log("✓ Connected to PostgreSQL Database on E: drive.");
                }
                return res;
            } catch (err) {
                if (isPgConnected === null) {
                    console.warn(`[Notice] PostgreSQL connection unavailable (${err.message}). Using local persisted storage at ${fallbackStorePath}`);
                    isPgConnected = false;
                } else if (isPgConnected === true) {
                    throw err;
                }
            }
        }

        // --- Local JSON DB execution for development & test robustness ---
        const store = getFallbackStore();
        const upper = text.toUpperCase();

        // 1. SELECT users by email
        if (upper.includes("FROM USERS") && (upper.includes("LOWER(EMAIL)") || upper.includes("WHERE EMAIL = $1") || upper.includes("WHERE EMAIL ="))) {
            let email = "";
            if (params.length > 0) {
                email = (params[0] || "").toLowerCase().trim();
            } else {
                const match = text.match(/WHERE\s+email\s*=\s*'([^']+)'/i);
                if (match) email = match[1].toLowerCase().trim();
            }
            const matched = store.users.filter(u => u.email.toLowerCase() === email);
            return { rows: matched, rowCount: matched.length };
        }

        // 2. INSERT INTO users
        if (upper.includes("INSERT INTO USERS")) {
            let email = "";
            let password_hash = "";
            let role = upper.includes("'ADMIN'") ? "ADMIN" : (upper.includes("'COUNSELOR'") ? "COUNSELOR" : "STUDENT");

            if (params.length === 1) {
                // Email was inline: e.g. VALUES ('admin@university.edu', $1, 'ADMIN', TRUE)
                const match = text.match(/VALUES\s*\(\s*'([^']+)'/i);
                if (match) email = match[1].toLowerCase().trim();
                password_hash = params[0];
            } else if (params.length >= 2) {
                email = (params[0] || "").toLowerCase().trim();
                password_hash = params[1];
            }

            const newUser = {
                id: "usr-" + Math.random().toString(36).substring(2, 11),
                email,
                password_hash,
                role,
                is_active: true,
                created_at: new Date().toISOString()
            };
            store.users.push(newUser);
            saveFallbackStore(store);
            return { rows: [newUser], rowCount: 1 };
        }

        // 3. INSERT INTO student_profiles
        if (upper.includes("INSERT INTO STUDENT_PROFILES")) {
            let userId = params[0];
            let studentId = params[1] || "U-2024-8849";
            let department = params[2] || "Cognitive Science & Design";
            let year = params[3] || 3;
            let anonymousId = params[4] || "MG-8849B2";
            let avatarSeed = params[5] || "mindgrid-anonymous";
            let avatarStyle = params[6] || "bottts";
            let avatarBgColor = params[7] || "#0d9488";
            let dailyReminder = params[8] || "08:30 PM";
            let shareAnonymized = params[9] ?? true;
            let emergencyContact = params[10] || null;

            const profile = {
                user_id: userId,
                student_id: studentId,
                department: department,
                year_of_study: year,
                anonymous_id: anonymousId,
                avatar_seed: avatarSeed,
                avatar_style: avatarStyle,
                avatar_bg_color: avatarBgColor,
                daily_reminder: dailyReminder,
                share_anonymized_data: shareAnonymized,
                emergency_contact_json: emergencyContact
            };
            store.student_profiles.push(profile);
            saveFallbackStore(store);
            return { rows: [profile], rowCount: 1 };
        }

        // 4. INSERT INTO student_identities
        if (upper.includes("INSERT INTO STUDENT_IDENTITIES")) {
            let userId = params[0];
            let fullName = params[1] || "Maya Lin";
            let email = params[2] || "maya.lin@university.edu";

            const ident = {
                user_id: userId,
                full_name: fullName,
                email: email
            };
            store.student_identities.push(ident);
            saveFallbackStore(store);
            return { rows: [ident], rowCount: 1 };
        }

        // 5. SELECT student_profiles / identities
        if (upper.includes("FROM STUDENT_PROFILES SP") || upper.includes("FROM USERS U JOIN STUDENT_PROFILES") || upper.includes("FROM STUDENT_PROFILES WHERE USER_ID")) {
            const userId = params[0];
            const profile = store.student_profiles.find(p => p.user_id === userId);
            const identity = store.student_identities.find(i => i.user_id === userId);
            const user = store.users.find(u => u.id === userId);

            if (profile || user) {
                const combined = {
                    student_id: profile?.student_id || "U-2024-8849",
                    department: profile?.department || "Cognitive Science & Design",
                    year_of_study: profile?.year_of_study || 3,
                    anonymous_id: profile?.anonymous_id || "MG-8849B2",
                    avatar_seed: profile?.avatar_seed || "mindgrid-anonymous",
                    avatar_style: profile?.avatar_style || "bottts",
                    avatar_bg_color: profile?.avatar_bg_color || "#0d9488",
                    daily_reminder: profile?.daily_reminder || "08:30 PM",
                    share_anonymized_data: profile?.share_anonymized_data ?? true,
                    emergency_contact_json: profile?.emergency_contact_json,
                    full_name: identity?.full_name || "Student",
                    email: user?.email,
                    role: user?.role
                };
                return { rows: [combined], rowCount: 1 };
            }
            return { rows: [], rowCount: 0 };
        }

        // 6. UPDATE student_profiles / identities
        if (upper.includes("UPDATE STUDENT_PROFILES")) {
            const userId = params[params.length - 1];
            const pIndex = store.student_profiles.findIndex(p => p.user_id === userId);
            if (pIndex >= 0) {
                store.student_profiles[pIndex] = {
                    ...store.student_profiles[pIndex],
                    department: params[0] || store.student_profiles[pIndex].department,
                    year_of_study: params[1] || store.student_profiles[pIndex].year_of_study,
                    avatar_seed: params[2] || store.student_profiles[pIndex].avatar_seed,
                    avatar_style: params[3] || store.student_profiles[pIndex].avatar_style,
                    avatar_bg_color: params[4] || store.student_profiles[pIndex].avatar_bg_color,
                    daily_reminder: params[5] || store.student_profiles[pIndex].daily_reminder,
                    share_anonymized_data: params[6] !== null ? params[6] : store.student_profiles[pIndex].share_anonymized_data,
                    emergency_contact_json: params[7] || store.student_profiles[pIndex].emergency_contact_json
                };
            }
            saveFallbackStore(store);
            return { rows: [], rowCount: 1 };
        }

        if (upper.includes("UPDATE STUDENT_IDENTITIES")) {
            const fullName = params[0];
            const userId = params[1];
            const idIndex = store.student_identities.findIndex(i => i.user_id === userId);
            if (idIndex >= 0) {
                store.student_identities[idIndex].full_name = fullName;
            } else {
                store.student_identities.push({ user_id: userId, full_name: fullName });
            }
            saveFallbackStore(store);
            return { rows: [], rowCount: 1 };
        }

        // 7. Password reset tokens
        if (upper.includes("INSERT INTO PASSWORD_RESET_TOKENS")) {
            const tokenEntry = {
                id: "tok-" + Math.random().toString(36).substring(2, 10),
                user_id: params[0],
                token_hash: params[1],
                reset_code: params[2],
                expires_at: params[3],
                used: false,
                created_at: new Date().toISOString()
            };
            store.password_reset_tokens.push(tokenEntry);
            saveFallbackStore(store);
            return { rows: [tokenEntry], rowCount: 1 };
        }

        if (upper.includes("FROM PASSWORD_RESET_TOKENS")) {
            const userId = params[0];
            const code = params[1];
            const token = store.password_reset_tokens.find(t => t.user_id === userId && t.reset_code === code && !t.used);
            return { rows: token ? [token] : [], rowCount: token ? 1 : 0 };
        }

        if (upper.includes("UPDATE USERS SET PASSWORD_HASH")) {
            const newHash = params[0];
            const userId = params[1];
            const uIndex = store.users.findIndex(u => u.id === userId);
            if (uIndex >= 0) {
                store.users[uIndex].password_hash = newHash;
                saveFallbackStore(store);
            }
            return { rows: [], rowCount: 1 };
        }

        if (upper.includes("UPDATE PASSWORD_RESET_TOKENS SET USED = TRUE")) {
            const tokenId = params[0];
            const tIndex = store.password_reset_tokens.findIndex(t => t.id === tokenId);
            if (tIndex >= 0) {
                store.password_reset_tokens[tIndex].used = true;
                saveFallbackStore(store);
            }
            return { rows: [], rowCount: 1 };
        }

        // 8. Count query for metrics
        if (upper.includes("SELECT COUNT(*)")) {
            const count = store.users.filter(u => u.role === "STUDENT").length;
            return { rows: [{ count: count.toString() }], rowCount: 1 };
        }

        return { rows: [], rowCount: 0 };
    },

    async connect() {
        return {
            query: this.query.bind(this),
            release: () => {}
        };
    },

    on(event, handler) {
        pgPool.on(event, handler);
    }
};

module.exports = pool;