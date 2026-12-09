-- MentorHub Online Tests & Quizzes Migration (003)

-- 1. Tests / Quizzes
CREATE TABLE IF NOT EXISTS public.tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'Other',
  description text,
  time_limit_minutes integer NOT NULL DEFAULT 15 CHECK (time_limit_minutes >= 0),
  passing_percentage integer NOT NULL DEFAULT 60 CHECK (passing_percentage BETWEEN 0 AND 100),
  allow_retake boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tests_status ON public.tests(status);

CREATE TRIGGER trg_tests_updated_at
  BEFORE UPDATE ON public.tests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Student Test Attempts
CREATE TABLE IF NOT EXISTS public.test_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  score integer NOT NULL DEFAULT 0,
  max_score integer NOT NULL DEFAULT 0,
  percentage integer NOT NULL DEFAULT 0,
  passed boolean NOT NULL DEFAULT false,
  time_taken_seconds integer NOT NULL DEFAULT 0,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_test_attempts_test ON public.test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_student ON public.test_attempts(student_id);

-- 3. Enable RLS
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts ENABLE ROW LEVEL SECURITY;

-- Tests policies
CREATE POLICY "Mentor full access to tests"
  ON public.tests FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view published tests"
  ON public.tests FOR SELECT
  USING (status = 'published');

-- Test attempts policies
CREATE POLICY "Mentor views all test attempts"
  ON public.test_attempts FOR SELECT
  USING (public.is_mentor());

CREATE POLICY "Students view own test attempts"
  ON public.test_attempts FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students insert own test attempts"
  ON public.test_attempts FOR INSERT
  WITH CHECK (student_id = auth.uid());
