import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Heart, 
  LifeBuoy, 
  CalendarCheck, 
  Wind, 
  RotateCcw, 
  User, 
  MessageSquare,
  BookOpen,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Clock
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { useWellness } from '../../context/WellnessContext';
import { Link } from 'react-router-dom';

const INITIAL_GREETING = {
  id: 'msg-welcome',
  sender: 'ai',
  text: "Hello, I'm your MindGrid AI Companion 🌿. I'm here to listen, offer gentle grounding exercises, or help you sort through study stress. How is your day feeling so far?",
  timestamp: 'Just now',
  actions: [
    { type: 'breathe', label: 'Try 4-7-8 Breathing' },
    { type: 'ground', label: 'Grounding Exercise' }
  ]
};

const SUGGESTED_PROMPTS = [
  "I have an exam in 2 hours and feel sudden panic",
  "I'm procrastinating on a paper and feeling guilty",
  "Help me unwind before sleep tonight",
  "Guide me through a quick grounding breath"
];

export const AIAssistant = () => {
  const { user, token } = useAuth();
  const chatUserId = user?.id || user?.email;

  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const { openCrisisModal } = useWellness();
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Fetch or initialize sessions when user logs in
  useEffect(() => {
    if (!token || !chatUserId) {
      setSessions([]);
      setActiveSessionId(null);
      setMessages([INITIAL_GREETING]);
      return;
    }

    const fetchSessions = async () => {
      setLoadingSessions(true);
      try {
        const res = await fetch('http://localhost:5000/api/chat/sessions', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          const list = data.sessions || [];
          setSessions(list);
          if (list.length > 0) {
            setActiveSessionId(list[0].id);
          } else {
            // Create initial session
            handleCreateNewSession();
          }
        } else {
          handleCreateNewSession();
        }
      } catch (err) {
        console.error('Failed to load user chat sessions:', err);
      } finally {
        setLoadingSessions(false);
      }
    };

    fetchSessions();
  }, [token, chatUserId]);

  // Load messages when activeSessionId changes
  useEffect(() => {
    if (!activeSessionId || !chatUserId) return;

    const sessionCacheKey = `mindgrid_chat_${chatUserId}_${activeSessionId}`;
    const cached = localStorage.getItem(sessionCacheKey);
    if (cached) {
      try {
        setMessages(JSON.parse(cached));
      } catch (e) {
        console.error('Cache parse error:', e);
      }
    }

    const fetchSessionMessages = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/chat/sessions/${activeSessionId}/messages`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.messages && data.messages.length > 0) {
            const formatted = data.messages.map(m => ({
              id: m.id || `msg-${Date.now()}-${Math.random()}`,
              sender: m.sender === 'USER' ? 'user' : 'ai',
              text: m.message,
              timestamp: new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              actions: m.sender === 'BOT' ? [
                { type: 'breathe', label: 'Guided Breathing' },
                { type: 'ground', label: '5-4-3-2-1 Grounding' }
              ] : []
            }));
            setMessages(formatted);
            localStorage.setItem(sessionCacheKey, JSON.stringify(formatted));
          } else if (!cached) {
            setMessages([INITIAL_GREETING]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch session messages:', err);
      }
    };

    fetchSessionMessages();
  }, [activeSessionId, token, chatUserId]);

  // Save current messages to user/session specific localStorage
  useEffect(() => {
    if (chatUserId && activeSessionId && messages.length > 0) {
      const sessionCacheKey = `mindgrid_chat_${chatUserId}_${activeSessionId}`;
      localStorage.setItem(sessionCacheKey, JSON.stringify(messages));
    }
  }, [messages, activeSessionId, chatUserId]);

  // Create a brand new isolated chat session
  const handleCreateNewSession = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/chat/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: 'New conversation' })
      });

      if (res.ok) {
        const data = await res.json();
        const newSession = data.session || { id: data.id, title: 'New conversation' };
        setSessions(prev => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
        setMessages([INITIAL_GREETING]);
      }
    } catch (err) {
      console.error('Failed to create new session:', err);
    }
  };

  // Delete a session
  const handleDeleteSession = async (sessionIdToDelete, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation history?')) return;

    try {
      await fetch(`http://localhost:5000/api/chat/sessions/${sessionIdToDelete}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (chatUserId) {
        localStorage.removeItem(`mindgrid_chat_${chatUserId}_${sessionIdToDelete}`);
      }

      const updated = sessions.filter(s => s.id !== sessionIdToDelete);
      setSessions(updated);

      if (activeSessionId === sessionIdToDelete) {
        if (updated.length > 0) {
          setActiveSessionId(updated[0].id);
        } else {
          handleCreateNewSession();
        }
      }
    } catch (err) {
      console.error('Failed to delete session:', err);
    }
  };

  // Send a message
  const handleSendMessage = async (textToSend = input) => {
    if (!textToSend.trim()) return;

    let targetSessionId = activeSessionId;

    // Ensure we have a valid session before sending
    if (!targetSessionId) {
      try {
        const res = await fetch('http://localhost:5000/api/chat/sessions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ title: textToSend.substring(0, 35) })
        });
        const data = await res.json();
        const created = data.session || { id: data.id };
        targetSessionId = created.id;
        setActiveSessionId(targetSessionId);
        setSessions(prev => [created, ...prev]);
      } catch (err) {
        console.error('Failed creating fallback session:', err);
      }
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await fetch(`http://localhost:5000/api/chat/sessions/${targetSessionId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: textToSend })
      });

      if (!res.ok) throw new Error('AI request failed');

      const data = await res.json();

      const aiMsg = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.response || data.message,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actions: data.actions || []
      };

      setMessages(prev => [...prev, aiMsg]);

      // Update session title in sidebar if updated
      if (data.title) {
        setSessions(prev =>
          prev.map(s => (s.id === targetSessionId ? { ...s, title: data.title } : s))
        );
      }
    } catch (error) {
      console.error('Failed to get AI response:', error);
      const fallbackMsg = {
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        text: "I hear that you're going through something meaningful right now. Let's take a slow, gentle breath together. What feels like the heaviest part of this today?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actions: [
          { type: 'breathe', label: 'Try 4-7-8 Breathing' },
          { type: 'ground', label: 'Grounding Exercise' }
        ]
      };
      setMessages(prev => [...prev, fallbackMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm('Reset current conversation view?')) {
      setMessages([INITIAL_GREETING]);
      if (chatUserId && activeSessionId) {
        localStorage.removeItem(`mindgrid_chat_${chatUserId}_${activeSessionId}`);
      }
    }
  };

  const handleActionClick = (action) => {
    if (action.type === 'breathe') {
      openCrisisModal('breathe');
    } else if (action.type === 'ground') {
      openCrisisModal('ground');
    }
  };

  return (
    <div className="space-y-3 max-w-5xl mx-auto h-[calc(100vh-8rem)] flex flex-col animate-in fade-in-50 duration-300">
      {/* Top Disclaimer Header */}
      <div className="bg-gradient-to-r from-calm-50 to-serene-50/70 p-3.5 rounded-2xl border border-calm-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-calm-600 text-white flex items-center justify-center shadow-soft flex-shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-800">MindGrid AI Companion</h2>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-calm-200 text-calm-900">
                Empathetic Guide
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Supportive wellness listening & grounding. Not a clinical diagnosis or crisis replacement.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Link to="/counselors">
            <Button variant="soft" size="xs" icon={CalendarCheck}>
              Talk to a Counselor
            </Button>
          </Link>
          <button
            onClick={handleClearChat}
            title="Reset conversation view"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white transition-colors text-xs flex items-center gap-1 border border-transparent hover:border-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Chat Box Container with Session Sidebar */}
      <div className="flex-1 flex gap-3 overflow-hidden">
        {/* Session History Sidebar */}
        <div
          className={`${
            sidebarOpen ? 'w-64' : 'w-0 -mr-3 overflow-hidden hidden sm:block sm:w-12'
          } transition-all duration-200 flex flex-col bg-white rounded-2xl border border-slate-200/80 shadow-soft overflow-hidden flex-shrink-0`}
        >
          {sidebarOpen ? (
            <div className="flex-1 flex flex-col p-3 overflow-hidden">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-2">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-calm-600" />
                  Chat Sessions
                </span>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-50"
                  title="Collapse sidebar"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <Button
                variant="outline"
                size="xs"
                icon={Plus}
                onClick={handleCreateNewSession}
                className="w-full justify-center mb-2.5 text-calm-700 border-calm-200 hover:bg-calm-50"
              >
                New Conversation
              </Button>

              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {sessions.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-4">No past sessions</p>
                ) : (
                  sessions.map(s => {
                    const isActive = s.id === activeSessionId;
                    return (
                      <div
                        key={s.id}
                        onClick={() => setActiveSessionId(s.id)}
                        className={`group flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer transition-all ${
                          isActive
                            ? 'bg-calm-100 text-calm-900 font-semibold border border-calm-200 shadow-2xs'
                            : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate flex-1 mr-1">
                          <MessageSquare className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-calm-600' : 'text-slate-400'}`} />
                          <span className="truncate text-[11px]">{s.title || 'Conversation'}</span>
                        </div>
                        <button
                          onClick={(e) => handleDeleteSession(s.id, e)}
                          title="Delete session"
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 rounded transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="p-2 flex flex-col items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                title="Expand sessions"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={handleCreateNewSession}
                className="p-1.5 rounded-lg text-calm-700 bg-calm-50 hover:bg-calm-100 transition-colors"
                title="New conversation"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Chat Message Window */}
        <Card className="flex-1 flex flex-col p-4 bg-white shadow-soft overflow-hidden border-slate-200/80">
          {/* Header toggler when sidebar collapsed */}
          {!sidebarOpen && (
            <div className="sm:hidden pb-2 border-b border-slate-100 mb-2 flex items-center justify-between">
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-xs font-semibold text-calm-700 flex items-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" /> View Sessions
              </button>
              <Button size="xs" variant="ghost" icon={Plus} onClick={handleCreateNewSession}>
                New Chat
              </Button>
            </div>
          )}

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-8 h-8 rounded-xl bg-calm-100 text-calm-700 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-lg space-y-2`}>
                    <div
                      className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-2xs ${
                        isUser
                          ? 'bg-calm-600 text-white rounded-tr-none font-medium'
                          : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-100'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>
                      <span
                        className={`block text-[10px] mt-1.5 ${
                          isUser ? 'text-calm-100 text-right' : 'text-slate-400'
                        }`}
                      >
                        {msg.timestamp}
                      </span>
                    </div>

                    {/* Smart Actions embedded in AI messages */}
                    {!isUser && msg.actions && msg.actions.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.actions.map((act, i) => {
                          if (act.type === 'counselor') {
                            return (
                              <Link key={i} to="/counselors">
                                <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-calm-100 hover:bg-calm-200 text-calm-800 border border-calm-200 transition-colors shadow-2xs">
                                  <CalendarCheck className="w-3.5 h-3.5" />
                                  <span>{act.label}</span>
                                </button>
                              </Link>
                            );
                          }
                          if (act.type === 'resource') {
                            return (
                              <Link key={i} to={act.link || '/resources'}>
                                <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors shadow-2xs">
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>{act.label}</span>
                                </button>
                              </Link>
                            );
                          }
                          return (
                            <button
                              key={i}
                              onClick={() => handleActionClick(act)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-calm-50 hover:bg-calm-100 text-calm-800 border border-calm-200 transition-colors shadow-2xs"
                            >
                              <Wind className="w-3.5 h-3.5" />
                              <span>{act.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-calm-100 text-calm-700 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl rounded-tl-none">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-calm-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-calm-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-calm-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="pt-3 pb-2 flex flex-wrap gap-1.5 border-t border-slate-100">
            {SUGGESTED_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-50 hover:bg-calm-50 text-slate-600 hover:text-calm-800 border border-slate-200/80 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2 pt-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a thought, stressor, or question..."
              className="flex-1 text-xs sm:text-sm px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-calm-500/20 focus:border-calm-500 transition-all"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={Send}
              disabled={!input.trim()}
            >
              Send
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

