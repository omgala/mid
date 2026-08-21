-- ============================================
-- Reddit-Style Avatar & Student Preferences
-- ============================================

ALTER TABLE student_profiles
ADD COLUMN IF NOT EXISTS avatar_seed VARCHAR(100) DEFAULT 'mindgrid-anonymous',
ADD COLUMN IF NOT EXISTS avatar_style VARCHAR(50) DEFAULT 'bottts',
ADD COLUMN IF NOT EXISTS avatar_bg_color VARCHAR(20) DEFAULT '#0d9488',
ADD COLUMN IF NOT EXISTS daily_reminder VARCHAR(20) DEFAULT '08:30 PM',
ADD COLUMN IF NOT EXISTS share_anonymized_data BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS emergency_contact_json TEXT;
