const http = require("http");
const app = require("../src/app");

const PORT = 5099;

async function runTests() {
    console.log("==================================================");
    console.log("MindGrid E2E API Verification Suite");
    console.log("==================================================");

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(PORT, resolve));
    console.log(`Test server running on port ${PORT}`);

    const baseUrl = `http://localhost:${PORT}/api`;

    let studentToken = null;
    let adminToken = null;
    let resetCode = null;

    try {
        // 1. Test Health
        console.log("\n[Test 1] Health Check GET /api/health");
        const healthRes = await fetch(`${baseUrl}/health`);
        const healthJson = await healthRes.json();
        console.log(`  -> Status: ${healthRes.status}, service: ${healthJson.service}`);
        if (healthRes.status !== 200) throw new Error("Health check failed");

        // 2. Test Student Login (Maya Lin)
        console.log("\n[Test 2] Student Login POST /api/auth/login");
        const studentLoginRes = await fetch(`${baseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: "maya.lin@university.edu",
                password: "Student@123",
                expectedRole: "student"
            })
        });
        const studentLoginJson = await studentLoginRes.json();
        console.log(`  -> Status: ${studentLoginRes.status}, user: ${studentLoginJson.user?.name}, role: ${studentLoginJson.user?.role}`);
        if (!studentLoginJson.token) throw new Error("Student login failed");
        studentToken = studentLoginJson.token;

        // 3. Test Role Isolation: Student trying to login through Admin portal
        console.log("\n[Test 3] Role Isolation: Student attempting Admin Portal login");
        const roleMismatchRes = await fetch(`${baseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: "maya.lin@university.edu",
                password: "Student@123",
                expectedRole: "admin"
            })
        });
        const roleMismatchJson = await roleMismatchRes.json();
        console.log(`  -> Status: ${roleMismatchRes.status} (Expected 403), message: ${roleMismatchJson.message}`);
        if (roleMismatchRes.status !== 403) throw new Error("Role isolation failed: student should not be able to log in as admin");

        // 4. Test Admin Login
        console.log("\n[Test 4] Admin Login POST /api/auth/login");
        const adminLoginRes = await fetch(`${baseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: "admin@university.edu",
                password: "Admin@123",
                expectedRole: "admin"
            })
        });
        const adminLoginJson = await adminLoginRes.json();
        console.log(`  -> Status: ${adminLoginRes.status}, user: ${adminLoginJson.user?.name}, role: ${adminLoginJson.user?.role}`);
        if (!adminLoginJson.token) throw new Error("Admin login failed");
        adminToken = adminLoginJson.token;

        // 5. Test Role Authorization: Student token accessing /api/admin/metrics (Forbidden)
        console.log("\n[Test 5] Route Guard: Student token calling GET /api/admin/metrics");
        const adminForbiddenRes = await fetch(`${baseUrl}/admin/metrics`, {
            headers: { "Authorization": `Bearer ${studentToken}` }
        });
        console.log(`  -> Status: ${adminForbiddenRes.status} (Expected 403 Forbidden)`);
        if (adminForbiddenRes.status !== 403) throw new Error("Route guard failed: student should receive 403 on admin routes");

        // 6. Test Admin token accessing /api/admin/metrics (Authorized)
        console.log("\n[Test 6] Route Guard: Admin token calling GET /api/admin/metrics");
        const adminSuccessRes = await fetch(`${baseUrl}/admin/metrics`, {
            headers: { "Authorization": `Bearer ${adminToken}` }
        });
        const adminMetricsJson = await adminSuccessRes.json();
        console.log(`  -> Status: ${adminSuccessRes.status} (Expected 200), institution: ${adminMetricsJson.metrics?.institutionName}`);
        if (adminSuccessRes.status !== 200) throw new Error("Admin metrics retrieval failed");

        // 7. Test Register New Student with Reddit Avatar
        console.log("\n[Test 7] New Student Registration with Reddit Avatar POST /api/auth/register");
        const newEmail = `student_${Date.now()}@university.edu`;
        const regRes = await fetch(`${baseUrl}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                fullName: "Alex River",
                email: newEmail,
                password: "Password@123",
                department: "Computer Science & Psychology",
                yearOfStudy: 2,
                avatarSeed: "Cosmic-Snoo-4029",
                avatarStyle: "bottts",
                avatarBgColor: "#0284c7"
            })
        });
        const regJson = await regRes.json();
        console.log(`  -> Status: ${regRes.status}, user: ${regJson.user?.name}, avatarSeed: ${regJson.user?.avatarSeed}`);
        if (regRes.status !== 201) throw new Error("Student registration failed");

        // 8. Test Forgot Password
        console.log("\n[Test 8] Forgot Password Request POST /api/auth/forgot-password");
        const forgotRes = await fetch(`${baseUrl}/auth/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: newEmail })
        });
        const forgotJson = await forgotRes.json();
        console.log(`  -> Status: ${forgotRes.status}, code generated: ${forgotJson.demoResetCode}`);
        resetCode = forgotJson.demoResetCode;
        if (!resetCode) throw new Error("Reset code was not generated");

        // 9. Test Reset Password
        console.log("\n[Test 9] Reset Password Verification POST /api/auth/reset-password");
        const resetRes = await fetch(`${baseUrl}/auth/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: newEmail,
                resetCode,
                newPassword: "NewSecretPassword@999"
            })
        });
        const resetJson = await resetRes.json();
        console.log(`  -> Status: ${resetRes.status}, message: ${resetJson.message}`);
        if (resetRes.status !== 200) throw new Error("Password reset failed");

        // 10. Test Login with New Password (Multi-Device verification)
        console.log("\n[Test 10] Multi-Device Login with New Password POST /api/auth/login");
        const newLoginRes = await fetch(`${baseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: newEmail,
                password: "NewSecretPassword@999",
                expectedRole: "student"
            })
        });
        const newLoginJson = await newLoginRes.json();
        console.log(`  -> Status: ${newLoginRes.status}, user authenticated: ${newLoginJson.user?.name}`);
        if (newLoginRes.status !== 200) throw new Error("Login with new password failed");

        // 11. Test Chat Session Creation
        console.log("\n[Test 11] Create Isolated Chat Session POST /api/chat/sessions");
        const chatSessionRes = await fetch(`${baseUrl}/chat/sessions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${studentToken}`
            },
            body: JSON.stringify({ title: "Hackathon Stress Discussion" })
        });
        const chatSessionJson = await chatSessionRes.json();
        console.log(`  -> Status: ${chatSessionRes.status}, session ID: ${chatSessionJson.session?.id || chatSessionJson.id}`);
        const sessionId = chatSessionJson.session?.id || chatSessionJson.id;
        if (!sessionId) throw new Error("Chat session creation failed");

        // 12. Test Send Chat Message (Empathetic AI Response & Recommendation Actions)
        console.log("\n[Test 12] Send Message to AI Assistant POST /api/chat/sessions/:sessionId/messages");
        const chatMsgRes = await fetch(`${baseUrl}/chat/sessions/${sessionId}/messages`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${studentToken}`
            },
            body: JSON.stringify({ message: "I'm underprepared for my hackathon and feeling severe panic" })
        });
        const chatMsgJson = await chatMsgRes.json();
        console.log(`  -> Status: ${chatMsgRes.status}, AI response received: "${chatMsgJson.response?.substring(0, 60)}..."`);
        console.log(`  -> Recommended Actions: ${JSON.stringify(chatMsgJson.actions?.map(a => a.label))}`);
        if (chatMsgRes.status !== 200 || !chatMsgJson.response) throw new Error("Chat message processing failed");

        // 13. Test Get Chat Messages for Session
        console.log("\n[Test 13] Retrieve Chat Messages GET /api/chat/sessions/:sessionId/messages");
        const getMsgsRes = await fetch(`${baseUrl}/chat/sessions/${sessionId}/messages`, {
            headers: { "Authorization": `Bearer ${studentToken}` }
        });
        const getMsgsJson = await getMsgsRes.json();
        console.log(`  -> Status: ${getMsgsRes.status}, total messages: ${getMsgsJson.messages?.length}`);
        if (getMsgsRes.status !== 200 || getMsgsJson.messages?.length < 2) throw new Error("Chat messages retrieval failed");

        // 14. Test Delete Chat Session
        console.log("\n[Test 14] Delete Chat Session DELETE /api/chat/sessions/:sessionId");
        const delSessionRes = await fetch(`${baseUrl}/chat/sessions/${sessionId}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${studentToken}` }
        });
        console.log(`  -> Status: ${delSessionRes.status} (Expected 200)`);
        if (delSessionRes.status !== 200) throw new Error("Delete chat session failed");

        console.log("\n==================================================");
        console.log("✓ ALL 14 TESTS (INCLUDING CHAT BOT ENGINE & ISOLATION) PASSED SUCCESSFULLY!");
        console.log("==================================================");

    } catch (err) {
        console.error("Test failed:", err);
    } finally {
        server.close();
    }
}

runTests();
