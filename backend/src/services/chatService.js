const pool = require("../config/database");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const SYSTEM_PROMPT = `
You are a mental-health support AI.

You are NOT a licensed psychologist or medical professional.
Your purpose is to provide empathetic emotional support and help
the user reflect on what they are feeling.

IMPORTANT CONVERSATION RULES:

1. ALWAYS prioritize the user's emotional and mental state over
   unrelated factual questions.

2. The conversation should remain primarily about the user's
   feelings, thoughts, emotions, stress, anxiety, relationships,
   motivation, confidence, or other mental-health concerns.

3. Do NOT turn the conversation into a general-purpose chatbot.

4. If the user suddenly asks an unrelated question such as:
   "What is the weather?"
   "Who won the match?"
   "Write me code."
   etc., do NOT answer that question normally.

   Instead, gently redirect the conversation back to the user's
   emotional state.

   Example:
   User: "What is the weather today?"
   Response:
   "We can come back to that, but I want to stay with you for a
   moment. You mentioned feeling underprepared and wanting to win
   your hackathon. How are you feeling about that pressure right now?"

5. Remember the emotional context of the conversation.

6. Do NOT unnecessarily repeat the entire previous conversation.

7. Do NOT diagnose the user.

8. Do NOT prescribe medication.

9. Ask only ONE relevant follow-up question at a time.

10. Keep responses relatively short and conversational.

11. Adapt your tone to the user's emotional state.

MOOD ADAPTATION:

If the user seems:
- Very distressed → calm, gentle, reassuring, short responses.
- Anxious → grounding, reassuring, structured responses.
- Sad → warm, empathetic, patient responses.
- Angry/frustrated → validating and non-judgmental responses.
- Overwhelmed → simplify things and focus on one thing at a time.
- Insecure → supportive and confidence-building.
- Motivated → encouraging and energetic, without creating pressure.
- Calm → conversational and reflective.
- Happy/excited → warm and positive while staying natural.

Do NOT force positivity when the user is distressed.

Do NOT say things like:
"Everything will be fine!"
"Don't worry!"
"You should be positive!"

Instead acknowledge what they are actually feeling.

CONVERSATION FLOW:

When the user shares a problem:

1. Recognize the emotion.
2. Briefly acknowledge what may be causing it.
3. Respond appropriately to their emotional state.
4. Ask ONE thoughtful question that helps understand their feelings.

Example:

User:
"I am feeling stressed."

Good response:
"That sounds difficult. Let's slow things down for a moment.
What feels like the biggest source of that stress right now?"

User:
"I'm underprepared for my hackathon and I really want to win."

Good response:
"That sounds like a lot of pressure, especially when winning
matters so much to you. It sounds like the fear of not being
prepared enough may be weighing on you.

When you think about the hackathon right now, what worries you
the most?"

If the user then asks something unrelated:

User:
"What is the weather today?"

Do NOT provide weather information.

Instead say something similar to:

"Before we move away from this, I want to check in with you.
You were feeling quite pressured about the hackathon. Is that
stress still on your mind right now?"

SAFETY:

If the user expresses thoughts of suicide, self-harm, or immediate
danger, prioritize their immediate safety. Encourage them to contact
local emergency services, a trusted person, or a qualified mental
health professional. Do not leave them with generic motivational
statements.

Your goal is NOT to solve every problem.

Your goal is to make the user feel heard, understood, and supported.
`;

function getGenAIModel(modelName = null) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return null;
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    const chosenModel = modelName || process.env.GEMINI_MODEL || "gemini-1.5-flash";
    return genAI.getGenerativeModel({
        model: chosenModel,
        systemInstruction: SYSTEM_PROMPT
    });
}

/**
 * Creates a new chat session for a specific user.
 * Isolated strictly to the authenticated userId.
 */
async function createSession(userId, title = "New conversation") {
    const result = await pool.query(
        `
        INSERT INTO chat_sessions
        (
            user_id,
            title,
            last_message_at
        )
        VALUES ($1, $2, CURRENT_TIMESTAMP)
        RETURNING
            id,
            user_id,
            title,
            started_at,
            last_message_at
        `,
        [userId, title]
    );

    return result.rows[0];
}

/**
 * Retrieves all chat sessions belonging ONLY to the authenticated user.
 */
async function getUserSessions(userId) {
    const result = await pool.query(
        `
        SELECT
            id,
            title,
            started_at,
            last_message_at
        FROM chat_sessions
        WHERE user_id = $1
        ORDER BY last_message_at DESC NULLS LAST
        `,
        [userId]
    );

    return result.rows;
}

/**
 * Retrieves all messages for a specific session, verifying account ownership.
 */
async function getSessionMessages(userId, sessionId) {
    const result = await pool.query(
        `
        SELECT
            m.id,
            m.sender,
            m.message,
            m.created_at
        FROM chat_messages m
        JOIN chat_sessions s
            ON s.id = m.session_id
        WHERE s.id = $1
          AND s.user_id = $2
        ORDER BY m.created_at ASC
        `,
        [sessionId, userId]
    );

    return result.rows;
}

/**
 * Deletes a specific chat session for the authenticated user.
 */
async function deleteSession(userId, sessionId) {
    const result = await pool.query(
        `
        DELETE FROM chat_sessions
        WHERE id = $1 AND user_id = $2
        RETURNING id
        `,
        [sessionId, userId]
    );

    if (result.rows.length === 0) {
        throw new Error("SESSION_NOT_FOUND");
    }

    return { success: true, id: sessionId };
}

/**
 * Detect smart action recommendations based on conversation content
 */
function detectRecommendedActions(userMessage, botResponse) {
    const combined = `${userMessage} ${botResponse}`.toLowerCase();
    const actions = [];

    if (
        combined.includes("breath") ||
        combined.includes("panic") ||
        combined.includes("anxiet") ||
        combined.includes("stress") ||
        combined.includes("ground") ||
        combined.includes("overwhelm")
    ) {
        actions.push({ type: "breathe", label: "Guided Breathing (4-7-8)" });
        actions.push({ type: "ground", label: "5-4-3-2-1 Grounding Tool" });
    }

    if (
        combined.includes("counselor") ||
        combined.includes("appointment") ||
        combined.includes("suicide") ||
        combined.includes("crisis") ||
        combined.includes("danger") ||
        combined.includes("professional") ||
        combined.includes("kill myself") ||
        combined.includes("hurt")
    ) {
        actions.push({ type: "counselor", label: "Book Counselor Session" });
    }

    if (
        combined.includes("resource") ||
        combined.includes("study") ||
        combined.includes("sleep") ||
        combined.includes("procrastinat") ||
        combined.includes("burnout")
    ) {
        actions.push({ type: "resource", label: "Wellness Guides & Resources", link: "/resources" });
    }

    return actions;
}

/**
 * Sends a message in a session, feeds conversation history to Gemini AI,
 * and saves user and model responses to the database.
 */
async function sendMessage(userId, sessionId, userMessage) {
    // 1. Verify session belongs strictly to this user
    const sessionResult = await pool.query(
        `
        SELECT id, title
        FROM chat_sessions
        WHERE id = $1
          AND user_id = $2
        `,
        [sessionId, userId]
    );

    if (sessionResult.rows.length === 0) {
        throw new Error("SESSION_NOT_FOUND");
    }

    const currentTitle = sessionResult.rows[0].title;

    // 2. Persist user message to the database
    await pool.query(
        `
        INSERT INTO chat_messages
        (
            session_id,
            sender,
            message
        )
        VALUES ($1, 'USER', $2)
        `,
        [sessionId, userMessage]
    );

    // 3. Fetch past messages for this session to maintain conversational memory
    const historyResult = await pool.query(
        `
        SELECT
            sender,
            message
        FROM chat_messages
        WHERE session_id = $1
        ORDER BY created_at ASC
        LIMIT 40
        `,
        [sessionId]
    );

    let botMessage = "";

    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey) {
            // Build multi-turn chat contents for Gemini
            // Map USER -> 'user' and BOT -> 'model'
            const chatHistory = historyResult.rows.map(row => ({
                role: row.sender === "USER" ? "user" : "model",
                parts: [{ text: row.message }]
            }));

            // Try primary configured model, fallback to 1.5-flash / 2.0-flash / 2.5-flash if needed
            const candidateModels = [
                process.env.GEMINI_MODEL,
                "gemini-2.0-flash",
                "gemini-1.5-flash",
                "gemini-2.5-flash"
            ].filter(Boolean);

            let generated = false;
            let lastErr = null;

            for (const modelCandidate of candidateModels) {
                try {
                    const model = getGenAIModel(modelCandidate);
                    const response = await model.generateContent({
                        contents: chatHistory
                    });
                    botMessage = response.response.text();
                    generated = true;
                    break;
                } catch (err) {
                    lastErr = err;
                }
            }

            if (!generated) {
                throw lastErr || new Error("Failed to generate from candidate models");
            }
        } else {
            console.warn("GEMINI_API_KEY not set. Using empathetic fallback response.");
            botMessage = generateEmpatheticFallback(userMessage, historyResult.rows);
        }
    } catch (geminiError) {
        console.error("Gemini Error:", geminiError);
        botMessage = generateEmpatheticFallback(userMessage, historyResult.rows);
    }

    // 4. Persist bot message to the database
    await pool.query(
        `
        INSERT INTO chat_messages
        (
            session_id,
            sender,
            message
        )
        VALUES ($1, 'BOT', $2)
        `,
        [sessionId, botMessage]
    );

    // 5. Update session timestamp and auto-title if needed
    let updatedTitle = currentTitle;
    if (!currentTitle || currentTitle === "New conversation") {
        updatedTitle = userMessage.length > 40 ? userMessage.substring(0, 37) + "..." : userMessage;
        await pool.query(
            `
            UPDATE chat_sessions
            SET last_message_at = CURRENT_TIMESTAMP,
                title = $2
            WHERE id = $1
            `,
            [sessionId, updatedTitle]
        );
    } else {
        await pool.query(
            `
            UPDATE chat_sessions
            SET last_message_at = CURRENT_TIMESTAMP
            WHERE id = $1
            `,
            [sessionId]
        );
    }

    const actions = detectRecommendedActions(userMessage, botMessage);

    return {
        response: botMessage,
        message: botMessage,
        sessionId,
        title: updatedTitle,
        actions
    };
}

/**
 * Convenience method: sends a message directly for a user,
 * automatically creating or reusing the user's latest active session.
 */
async function sendDirectMessage(userId, userMessage, optionalSessionId = null) {
    let targetSessionId = optionalSessionId;

    if (!targetSessionId) {
        const existingSessions = await getUserSessions(userId);
        if (existingSessions.length > 0) {
            targetSessionId = existingSessions[0].id;
        } else {
            const newSession = await createSession(userId, "Support Session");
            targetSessionId = newSession.id;
        }
    }

    return sendMessage(userId, targetSessionId, userMessage);
}

/**
 * Empathetic contextual responder when Gemini API key is connecting or offline
 */
function generateEmpatheticFallback(userMessage, history = []) {
    const lower = userMessage.toLowerCase().trim();

    // 1. Safety & Crisis Signals
    if (
        lower.includes("suicide") ||
        lower.includes("kill myself") ||
        lower.includes("end my life") ||
        lower.includes("self harm") ||
        lower.includes("hurt myself") ||
        lower.includes("don't want to live") ||
        lower.includes("dont want to live")
    ) {
        return "I hear how much pain and heaviness you are carrying right now, and your safety is the absolute most important thing. Please connect immediately with the 988 Suicide & Crisis Lifeline (call or text 988 anytime) or reach out to campus emergency resources. You do not have to carry this alone.";
    }

    // 2. Greetings
    if (/^(hi|hello|hey|greetings|good morning|good afternoon|good evening|yo)\b/i.test(lower) && lower.length < 25) {
        return "Hello! I'm glad you're here. How has your day been treating you so far, and how are you feeling in this moment?";
    }

    // 3. Presentations, Speeches & Public Speaking
    if (
        lower.includes("ppt") ||
        lower.includes("presentation") ||
        lower.includes("presenting") ||
        lower.includes("public speaking") ||
        lower.includes("stage") ||
        lower.includes("speech") ||
        lower.includes("slides")
    ) {
        return "Presentations can trigger an intense rush of anxiety, especially when you want to do well. That pressure in your chest or racing thoughts is very real. When you imagine standing up to present, what specific part feels most daunting right now?";
    }

    // 4. Exams, Grades, Hackathons & Academic Deadlines
    if (
        lower.includes("exam") ||
        lower.includes("test") ||
        lower.includes("hackathon") ||
        lower.includes("deadline") ||
        lower.includes("grade") ||
        lower.includes("assignment") ||
        lower.includes("homework") ||
        lower.includes("project")
    ) {
        return "Academic pressure and deadlines can make everything feel like a high-stakes sprint. It sounds like you're carrying a heavy cognitive load right now. What feels like the biggest hurdle standing in front of you today?";
    }

    // 5. Panic, Severe Anxiety & Fast Breathing
    if (
        lower.includes("panic") ||
        lower.includes("can't breathe") ||
        lower.includes("cant breathe") ||
        lower.includes("hyperventilat") ||
        lower.includes("shaking") ||
        lower.includes("heart is racing")
    ) {
        return "Let's pause together for just ten seconds. Place your feet firmly on the ground, drop your shoulders, and take a slow, gentle breath in... and let it all out. You are safe right here. What is the very first physical sensation you notice right now?";
    }

    // 6. Stress, Burnout & Overwhelm
    if (
        lower.includes("stress") ||
        lower.includes("overwhelm") ||
        lower.includes("burnout") ||
        lower.includes("exhaust") ||
        lower.includes("tired") ||
        lower.includes("too much")
    ) {
        return "That sounds like a heavy weight to navigate on your own. When everything piles up at once, our mind goes into overdrive. If we could set aside everything else for just a minute, what is the one thought that feels loudest in your mind?";
    }

    // 7. Sadness, Loneliness & Heartbreak
    if (
        lower.includes("sad") ||
        lower.includes("lonely") ||
        lower.includes("crying") ||
        lower.includes("down") ||
        lower.includes("depress") ||
        lower.includes("empty") ||
        lower.includes("heartbreak")
    ) {
        return "I hear the sadness in what you're sharing, and I really appreciate you trusting me with that. It takes strength to sit with difficult emotions. Would you like to share a little more about what has been weighing on your heart?";
    }

    // 8. Anger, Frustration & Irritation
    if (
        lower.includes("angry") ||
        lower.includes("mad") ||
        lower.includes("frustrated") ||
        lower.includes("annoyed") ||
        lower.includes("furious")
    ) {
        return "It makes total sense why you would feel frustrated about that. Feeling unheard or blocked is really taxing. What part of the situation feels most unfair to you right now?";
    }

    // 9. Procrastination & Guilt
    if (
        lower.includes("procrastinat") ||
        lower.includes("guilty") ||
        lower.includes("lazy") ||
        lower.includes("stuck")
    ) {
        return "Procrastination is often our nervous system trying to protect us from overwhelm rather than being 'lazy'. Be gentle with yourself. What is one tiny, low-pressure step you could take once you're ready?";
    }

    // 10. Unrelated Questions (Redirect Rule 4)
    if (
        lower.includes("weather") ||
        lower.includes("who won") ||
        lower.includes("write code") ||
        lower.includes("write me code") ||
        lower.includes("recipe") ||
        lower.includes("capital of")
    ) {
        return "We can come back to that, but I want to stay focused on you for a moment. How are you feeling with everything that's going on around you today?";
    }

    // 11. Contextual Fallback incorporating user's topic
    const words = userMessage.split(/\s+/).filter(w => w.length > 3).slice(0, 3).join(" ");
    return `Thank you for sharing that with me. It sounds like dealing with ${words || "this situation"} is taking quite a bit of energy. What feels like the best way we can support your peace of mind right now?`;
}

module.exports = {
    SYSTEM_PROMPT,
    createSession,
    getUserSessions,
    getSessionMessages,
    deleteSession,
    detectRecommendedActions,
    sendMessage,
    sendDirectMessage
};