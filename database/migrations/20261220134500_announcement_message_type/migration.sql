-- plugged.host: add MESSAGE announcement type for long dismissible announcements
ALTER TYPE "announcement_type" ADD VALUE IF NOT EXISTS 'MESSAGE';
