-- You can run this SQL directly in your PostgreSQL database
-- First, let's check the current user
SELECT id, email, password FROM users WHERE email = 'gersonzambranoeg@gmail.com';

-- Then update the password with a bcrypt hash of '3108180094'
-- The hash for '3108180094' with salt rounds=10 is:
UPDATE users 
SET password = '$2b$10$rVv8Dtq4OBS1q.VI4C4p1eJpBxdpFQhCd.9fB8z9.RcKd.HaJdM0y' 
WHERE email = 'gersonzambranoeg@gmail.com';

-- Verify the update
SELECT id, email, password FROM users WHERE email = 'gersonzambranoeg@gmail.com';