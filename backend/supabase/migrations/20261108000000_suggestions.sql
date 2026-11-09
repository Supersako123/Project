CREATE TABLE public.suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  position smallint NOT NULL CHECK (position BETWEEN 1 AND 3),
  prompt text NOT NULL CHECK (length(trim(prompt)) BETWEEN 1 AND 2000),
  UNIQUE (company_id, position)
);

ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.suggestions FROM anon, authenticated;
