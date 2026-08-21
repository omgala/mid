const {
    registerStudent,
    loginUser,
    forgotPassword: forgotPasswordService,
    resetPassword: resetPasswordService,
    getStudentProfile,
    updateStudentProfile
} = require("../services/authService");


async function register(req, res) {
    try {
        const {
            email,
            password,
            fullName,
            department,
            major,
            yearOfStudy,
            avatarSeed,
            avatarStyle,
            avatarBgColor,
            dailyReminder,
            shareAnonymizedData,
            emergencyContact
        } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const result = await registerStudent({
            email,
            password,
            fullName: fullName || "Anonymous Student",
            department: department || major,
            yearOfStudy,
            avatarSeed,
            avatarStyle,
            avatarBgColor,
            dailyReminder,
            shareAnonymizedData,
            emergencyContact
        });

        res.status(201).json({
            success: true,
            message: "Student registered successfully",
            ...result
        });

    } catch (error) {
        if (error.message === "EMAIL_EXISTS") {
            return res.status(409).json({
                success: false,
                message: "This email address is already registered. Please sign in instead."
            });
        }

        console.error("Registration error:", error);

        res.status(500).json({
            success: false,
            message: error.message || "Registration failed"
        });
    }
}


async function login(req, res) {
    try {
        const {
            email,
            password,
            expectedRole
        } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const result = await loginUser(
            email,
            password,
            expectedRole
        );

        res.json({
            success: true,
            message: "Login successful",
            ...result
        });

    } catch (error) {
        if (error.message === "STUDENT_TRYING_ADMIN") {
            return res.status(403).json({
                success: false,
                message: "Access Denied: This is a Student account. Please log in through the Student Wellness portal."
            });
        }

        if (error.message === "ADMIN_TRYING_STUDENT") {
            return res.status(403).json({
                success: false,
                message: "Access Denied: This is an Institutional Admin account. Please log in through the Campus Admin portal."
            });
        }

        if (error.message === "INVALID_CREDENTIALS") {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password. Please double-check your credentials."
            });
        }

        if (error.message === "ACCOUNT_INACTIVE") {
            return res.status(403).json({
                success: false,
                message: "This account has been deactivated. Please contact support."
            });
        }

        console.error("Login error:", error);

        res.status(500).json({
            success: false,
            message: "Login failed. Please try again."
        });
    }
}


async function forgotPassword(req, res) {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email address is required"
            });
        }

        const result = await forgotPasswordService(email);

        res.json({
            success: true,
            ...result
        });

    } catch (error) {
        console.error("Forgot password error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to process password recovery request"
        });
    }
}


async function resetPassword(req, res) {
    try {
        const { email, resetCode, newPassword } = req.body;

        if (!email || !resetCode || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Email, reset code, and new password are required"
            });
        }

        const result = await resetPasswordService(email, resetCode, newPassword);

        res.json({
            success: true,
            ...result
        });

    } catch (error) {
        if (error.message === "PASSWORD_TOO_SHORT") {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        if (error.message === "INVALID_CODE") {
            return res.status(400).json({
                success: false,
                message: "Invalid recovery code. Please check and try again."
            });
        }

        if (error.message === "CODE_EXPIRED") {
            return res.status(400).json({
                success: false,
                message: "Recovery code has expired. Please request a new code."
            });
        }

        if (error.message === "CODE_ALREADY_USED") {
            return res.status(400).json({
                success: false,
                message: "This recovery code has already been used."
            });
        }

        console.error("Reset password error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to reset password. Please try again."
        });
    }
}


async function getMe(req, res) {
    try {
        const profile = await getStudentProfile(req.user.userId);
        res.json({
            success: true,
            user: profile
        });
    } catch (error) {
        console.error("Get me error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve user profile"
        });
    }
}


async function updateProfile(req, res) {
    try {
        const updated = await updateStudentProfile(req.user.userId, req.body);
        res.json({
            success: true,
            message: "Profile updated successfully",
            user: updated
        });
    } catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update profile"
        });
    }
}


module.exports = {
    register,
    login,
    forgotPassword,
    resetPassword,
    getMe,
    updateProfile
};