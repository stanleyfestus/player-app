-- Richer player profile. Existing rows (created with the old, smaller
-- shape) are backfilled so the new NOT NULL columns can be enforced:
--   position  -> positions[0]
--   club      -> currentClub.name   ("Without a club" if empty)
--   videoUrl  -> videos[0].url
--   age       -> dateOfBirth approximated as (createdAt - age years)
-- Legacy rows get nationality 'Unknown' and preferredFoot 'RIGHT' as
-- placeholders; fix them by hand (or let the players edit their profile).

-- CreateEnum
CREATE TYPE "PreferredFoot" AS ENUM ('LEFT', 'RIGHT', 'BOTH');

-- AlterTable: add new columns (nullable first, so existing rows are valid)
ALTER TABLE "Player"
  ADD COLUMN "dateOfBirth" TIMESTAMP(3),
  ADD COLUMN "nationality" TEXT,
  ADD COLUMN "positions" TEXT[],
  ADD COLUMN "preferredFoot" "PreferredFoot",
  ADD COLUMN "currentClub" JSONB,
  ADD COLUMN "videos" JSONB,
  ADD COLUMN "confirmedAdultAt" TIMESTAMP(3),
  ADD COLUMN "avatarUrl" TEXT,
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "height" INTEGER,
  ADD COLUMN "weight" INTEGER,
  ADD COLUMN "previousClubs" JSONB,
  ADD COLUMN "careerStats" JSONB,
  ADD COLUMN "socialLinks" JSONB,
  ADD COLUMN "isAvailableForTransfer" BOOLEAN;

-- Backfill existing rows from the old columns
UPDATE "Player" SET
  "dateOfBirth" = "createdAt" - make_interval(years => COALESCE("age", 25)),
  "nationality" = 'Unknown',
  "positions" = ARRAY["position"],
  "preferredFoot" = 'RIGHT',
  "currentClub" = jsonb_build_object('name', COALESCE(NULLIF("club", ''), 'Without a club')),
  "videos" = CASE
    WHEN "videoUrl" IS NULL OR "videoUrl" = '' THEN '[]'::jsonb
    ELSE jsonb_build_array(jsonb_build_object('url', "videoUrl"))
  END,
  "confirmedAdultAt" = "createdAt";

-- Now that every row has a value, enforce NOT NULL on the required ones
ALTER TABLE "Player"
  ALTER COLUMN "dateOfBirth" SET NOT NULL,
  ALTER COLUMN "nationality" SET NOT NULL,
  ALTER COLUMN "preferredFoot" SET NOT NULL,
  ALTER COLUMN "currentClub" SET NOT NULL,
  ALTER COLUMN "videos" SET NOT NULL,
  ALTER COLUMN "confirmedAdultAt" SET NOT NULL;

-- Drop the old columns
ALTER TABLE "Player"
  DROP COLUMN "position",
  DROP COLUMN "age",
  DROP COLUMN "club",
  DROP COLUMN "videoUrl";
