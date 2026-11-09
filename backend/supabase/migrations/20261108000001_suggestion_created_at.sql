ALTER TABLE public.suggestions
  DROP COLUMN position,
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX suggestions_company_created_at_idx
  ON public.suggestions (company_id, created_at DESC, id DESC);
