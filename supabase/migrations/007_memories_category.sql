-- ============================================
-- 007: MEMORIES CATEGORY COLUMN + DATA CLEANUP
-- ============================================
-- Adds a dedicated `category` column to the `memories` table so memory facts
-- no longer need a `[category]` prefix stuffed into the fact text. This fixes:
--   1. The dual-write bug where prefixed (UI) and unprefixed (RAG) rows diverged.
--   2. The `unique_user_fact` constraint collision between prefixed/unprefixed
--      variants of the same fact.
--   3. RAG retrieval never surfacing manually-added memories (which previously
--      had no embedding and an unprefixed/prefixed mismatch).
--
-- Run with: supabase db push
-- Safe to re-run (all statements are idempotent).
-- ============================================

-- 1. Add the category column if it doesn't exist.
ALTER TABLE public.memories
    ADD COLUMN IF NOT EXISTS category TEXT;

-- 2. Backfill category from any existing prefixed facts, e.g.
--    "[personal_info] User lives in Colombo." → category = 'personal_info'
UPDATE public.memories
SET category = substring(fact FROM '^\[([a-z_]+)\]')
WHERE fact ~ '^\[[a-z_]+\]'
  AND category IS NULL;

-- 3. Strip the prefix tag from the fact text for clean rows.
UPDATE public.memories
SET fact = regexp_replace(fact, '^\[[a-z_]+\]\s*', '', 'i')
WHERE fact ~ '^\[[a-z_]+\]';

-- 4. Set a sensible default for any rows still lacking a category.
UPDATE public.memories
SET category = 'other'
WHERE category IS NULL;

-- 5. Deduplicate rows that became identical after stripping the prefix.
--    Keeps the row with the non-null embedding (or the oldest if both/neither),
--    so we don't throw away a RAG-retrievable copy in favour of a bare one.
DELETE FROM public.memories a
USING public.memories b
WHERE a.user_id = b.user_id
  AND a.fact = b.fact
  AND (
      -- Prefer to delete the one without an embedding.
      (a.embedding IS NULL AND b.embedding IS NOT NULL)
      -- If embeddings are equal in availability, delete the higher-id (newer) dup.
      OR (a.id > b.id
          AND (a.embedding IS NULL) = (b.embedding IS NULL))
  );

-- 6. Add a CHECK constraint to keep category values valid going forward.
ALTER TABLE public.memories
    DROP CONSTRAINT IF EXISTS memories_category_check;
ALTER TABLE public.memories
    ADD CONSTRAINT memories_category_check CHECK (
        category IN (
            'personal_info',
            'preference',
            'life_event',
            'goal',
            'work_context',
            'emotion_pattern',
            'relationship',
            'other'
        )
    );
