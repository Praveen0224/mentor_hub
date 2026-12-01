-- MentorHub Row Level Security (RLS) & Storage Policies Migration (002)

-- Helper function: checks if the current authenticated user is an active mentor.
-- Uses SECURITY DEFINER to avoid recursive RLS lookups on public.profiles.
CREATE OR REPLACE FUNCTION public.is_mentor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'mentor'
      AND status = 'active'
  );
$$;

-- Trigger guards to enforce column-level restrictions for students
CREATE OR REPLACE FUNCTION public.guard_profile_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_mentor() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
      OR NEW.status IS DISTINCT FROM OLD.status
      OR NEW.student_code IS DISTINCT FROM OLD.student_code
      OR NEW.email IS DISTINCT FROM OLD.email
      OR NEW.joining_date IS DISTINCT FROM OLD.joining_date
    THEN
      RAISE EXCEPTION 'Students cannot modify role, status, student_code, email, or joining_date.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_update ON public.profiles;
CREATE TRIGGER trg_guard_profile_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_update();

CREATE OR REPLACE FUNCTION public.guard_task_assignment_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_mentor() THEN
    IF NEW.task_id IS DISTINCT FROM OLD.task_id
      OR NEW.student_id IS DISTINCT FROM OLD.student_id
    THEN
      RAISE EXCEPTION 'Students cannot reassign tasks.';
    END IF;
    IF NEW.status NOT IN ('in_progress', 'submitted') THEN
      RAISE EXCEPTION 'Students can only update task status to in_progress or submitted.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_task_assignment_update ON public.task_assignments;
CREATE TRIGGER trg_guard_task_assignment_update
  BEFORE UPDATE ON public.task_assignments
  FOR EACH ROW EXECUTE FUNCTION public.guard_task_assignment_update();

CREATE OR REPLACE FUNCTION public.guard_daily_report_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_mentor() THEN
    IF NOT OLD.allow_edit THEN
      RAISE EXCEPTION 'Daily report cannot be edited unless permitted by the mentor.';
    END IF;
    IF NEW.mentor_feedback IS DISTINCT FROM OLD.mentor_feedback
      OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
      OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
      OR NEW.allow_edit IS DISTINCT FROM OLD.allow_edit
      OR NEW.student_id IS DISTINCT FROM OLD.student_id
      OR NEW.report_date IS DISTINCT FROM OLD.report_date
    THEN
      RAISE EXCEPTION 'Students cannot modify mentor review fields or report ownership.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_daily_report_update ON public.daily_reports;
CREATE TRIGGER trg_guard_daily_report_update
  BEFORE UPDATE ON public.daily_reports
  FOR EACH ROW EXECUTE FUNCTION public.guard_daily_report_update();

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sheets_sync_logs ENABLE ROW LEVEL SECURITY;

-- 1. Profiles policies
CREATE POLICY "Mentor full access to profiles"
  ON public.profiles FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Students update own permitted profile fields"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 2. Courses policies
CREATE POLICY "Mentor full access to courses"
  ON public.courses FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view enrolled courses"
  ON public.courses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.course_id = courses.id
        AND e.student_id = auth.uid()
    )
  );

-- 3. Enrollments policies
CREATE POLICY "Mentor full access to enrollments"
  ON public.enrollments FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view own enrollments"
  ON public.enrollments FOR SELECT
  USING (student_id = auth.uid());

-- 4. Class Sessions policies
CREATE POLICY "Mentor full access to class_sessions"
  ON public.class_sessions FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view sessions for enrolled courses"
  ON public.class_sessions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.course_id = class_sessions.course_id
        AND e.student_id = auth.uid()
    )
  );

-- 5. Attendance policies
CREATE POLICY "Mentor full access to attendance"
  ON public.attendance FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view own attendance"
  ON public.attendance FOR SELECT
  USING (student_id = auth.uid());

-- 6. Tasks policies
CREATE POLICY "Mentor full access to tasks"
  ON public.tasks FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view assigned tasks"
  ON public.tasks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.task_assignments ta
      WHERE ta.task_id = tasks.id
        AND ta.student_id = auth.uid()
    )
  );

-- 7. Task Assignments policies
CREATE POLICY "Mentor full access to task_assignments"
  ON public.task_assignments FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view own task assignments"
  ON public.task_assignments FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students update own task assignment progress"
  ON public.task_assignments FOR UPDATE
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

-- 8. Task Submissions policies
CREATE POLICY "Mentor full access to task_submissions"
  ON public.task_submissions FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view own task submissions"
  ON public.task_submissions FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students create own task submissions"
  ON public.task_submissions FOR INSERT
  WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.task_assignments ta
      WHERE ta.id = task_submissions.task_assignment_id
        AND ta.student_id = auth.uid()
    )
  );

-- 9. Task Feedback policies
CREATE POLICY "Mentor full access to task_feedback"
  ON public.task_feedback FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view feedback on own assignments"
  ON public.task_feedback FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.task_assignments ta
      WHERE ta.id = task_feedback.task_assignment_id
        AND ta.student_id = auth.uid()
    )
  );

-- 10. Daily Reports policies
CREATE POLICY "Mentor full access to daily_reports"
  ON public.daily_reports FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view own daily reports"
  ON public.daily_reports FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students create own daily reports"
  ON public.daily_reports FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students update own editable daily reports"
  ON public.daily_reports FOR UPDATE
  USING (student_id = auth.uid() AND allow_edit = true)
  WITH CHECK (student_id = auth.uid());

-- 11. Announcements policies
CREATE POLICY "Mentor full access to announcements"
  ON public.announcements FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

CREATE POLICY "Students view published announcements"
  ON public.announcements FOR SELECT
  USING (status = 'published');

-- 12. Weekly Summaries policies (Mentor-only)
CREATE POLICY "Mentor full access to weekly_summaries"
  ON public.weekly_summaries FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

-- 13. Google Sheets Sync Logs policies (Mentor-only)
CREATE POLICY "Mentor full access to sheets_sync_logs"
  ON public.sheets_sync_logs FOR ALL
  USING (public.is_mentor())
  WITH CHECK (public.is_mentor());

-- Storage Bucket Setup (Private bucket for all MentorHub files)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'mentorhub-files',
  'mentorhub-files',
  false,
  10485760,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'text/plain',
    'application/zip',
    'application/x-zip-compressed',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS Policies on storage.objects
CREATE POLICY "Mentor full access to mentorhub-files"
  ON storage.objects FOR ALL
  USING (bucket_id = 'mentorhub-files' AND public.is_mentor())
  WITH CHECK (bucket_id = 'mentorhub-files' AND public.is_mentor());

CREATE POLICY "Students upload own files to mentorhub-files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'mentorhub-files'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] IN ('student-photos', 'task-submissions', 'daily-reports')
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

CREATE POLICY "Students read own files in mentorhub-files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'mentorhub-files'
    AND auth.uid() IS NOT NULL
    AND (
      (
        (storage.foldername(name))[1] IN ('student-photos', 'task-submissions', 'daily-reports')
        AND (storage.foldername(name))[2] = auth.uid()::text
      )
      OR (storage.foldername(name))[1] = 'task-references'
    )
  );
