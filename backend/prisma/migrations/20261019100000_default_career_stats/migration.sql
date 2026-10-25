-- Every player now starts with career stats of 0/0/0 instead of "no stats".
-- Backfill existing players that never had any stats entered.
UPDATE "Player"
SET "careerStats" = '{"appearances": 0, "goals": 0, "assists": 0}'::jsonb
WHERE "careerStats" IS NULL;
