BEGIN;

-- ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.academic_assignments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id uuid NOT NULL REFERENCES public.academic_programs(id),
    semester_id uuid NOT NULL REFERENCES public.academic_semesters(id),
    cohort_id uuid NOT NULL REFERENCES public.academic_cohorts(id),
    subject_id uuid NOT NULL REFERENCES public.academic_subjects(id),
    title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 180),
    description text,
    instructions text,
    due_at timestamptz,
    total_marks numeric(8,2),
    attachment_path text,
    status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','published','archived')),
    created_by uuid NOT NULL REFERENCES auth.users(id),
    published_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (program_id, semester_id, cohort_id)
        REFERENCES public.academic_cohorts(program_id, semester_id, id),
    FOREIGN KEY (program_id, semester_id, subject_id)
        REFERENCES public.academic_subjects(program_id, semester_id, id)
);

CREATE TABLE IF NOT EXISTS public.academic_assignment_submissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id uuid NOT NULL REFERENCES public.academic_assignments(id) ON DELETE CASCADE,
    student_id uuid NOT NULL REFERENCES auth.users(id),
    answer_text text,
    file_path text,
    submitted_at timestamptz NOT NULL DEFAULT now(),
    status text NOT NULL DEFAULT 'submitted'
        CHECK (status IN ('submitted','late','reviewed')),
    marks_obtained numeric(8,2),
    faculty_feedback text,
    reviewed_by uuid REFERENCES auth.users(id),
    reviewed_at timestamptz,
    UNIQUE (assignment_id, student_id)
);

-- TIMETABLE
CREATE TABLE IF NOT EXISTS public.academic_timetable_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id uuid NOT NULL REFERENCES public.academic_programs(id),
    semester_id uuid NOT NULL REFERENCES public.academic_semesters(id),
    cohort_id uuid NOT NULL REFERENCES public.academic_cohorts(id),
    subject_id uuid NOT NULL REFERENCES public.academic_subjects(id),
    weekday smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    starts_at time NOT NULL,
    ends_at time NOT NULL CHECK (ends_at > starts_at),
    room text,
    session_type text NOT NULL DEFAULT 'lecture'
        CHECK (session_type IN ('lecture','practical','tutorial','exam')),
    effective_from date,
    effective_until date,
    status text NOT NULL DEFAULT 'published'
        CHECK (status IN ('draft','published','archived')),
    created_by uuid NOT NULL REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (effective_until IS NULL OR effective_from IS NULL OR effective_until >= effective_from),
    FOREIGN KEY (program_id, semester_id, cohort_id)
        REFERENCES public.academic_cohorts(program_id, semester_id, id),
    FOREIGN KEY (program_id, semester_id, subject_id)
        REFERENCES public.academic_subjects(program_id, semester_id, id)
);

-- EXAM RESOURCES / PREVIOUS PAPERS / MODEL PAPERS
CREATE TABLE IF NOT EXISTS public.academic_exam_resources (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id uuid NOT NULL REFERENCES public.academic_programs(id),
    semester_id uuid NOT NULL REFERENCES public.academic_semesters(id),
    subject_id uuid NOT NULL REFERENCES public.academic_subjects(id),
    title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 180),
    resource_type text NOT NULL
        CHECK (resource_type IN ('previous_year_paper','model_paper','important_questions','study_guide')),
    exam_year integer CHECK (exam_year BETWEEN 1990 AND 2100),
    source_name text NOT NULL,
    source_reference text,
    file_path text,
    description text,
    status text NOT NULL DEFAULT 'published'
        CHECK (status IN ('draft','published','archived')),
    created_by uuid NOT NULL REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (program_id, semester_id, subject_id)
        REFERENCES public.academic_subjects(program_id, semester_id, id)
);

-- QUESTION BANK
CREATE TABLE IF NOT EXISTS public.academic_questions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id uuid NOT NULL REFERENCES public.academic_programs(id),
    semester_id uuid NOT NULL REFERENCES public.academic_semesters(id),
    subject_id uuid NOT NULL REFERENCES public.academic_subjects(id),
    question_text text NOT NULL,
    question_type text NOT NULL DEFAULT 'short'
        CHECK (question_type IN ('mcq','short','long')),
    options jsonb,
    correct_answer text,
    explanation text,
    topic text,
    difficulty text NOT NULL DEFAULT 'medium'
        CHECK (difficulty IN ('easy','medium','hard')),
    source_name text NOT NULL,
    source_reference text,
    marks numeric(6,2),
    status text NOT NULL DEFAULT 'published'
        CHECK (status IN ('draft','published','archived')),
    created_by uuid NOT NULL REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (program_id, semester_id, subject_id)
        REFERENCES public.academic_subjects(program_id, semester_id, id)
);

-- OFFICIAL ATTENDANCE
CREATE TABLE IF NOT EXISTS public.academic_attendance (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL REFERENCES auth.users(id),
    cohort_id uuid NOT NULL REFERENCES public.academic_cohorts(id),
    subject_id uuid NOT NULL REFERENCES public.academic_subjects(id),
    class_date date NOT NULL,
    attendance_status text NOT NULL
        CHECK (attendance_status IN ('present','absent','late','excused')),
    recorded_by uuid NOT NULL REFERENCES auth.users(id),
    remarks text,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (student_id, subject_id, class_date)
);

-- PRIVATE STUDY PLANNER
CREATE TABLE IF NOT EXISTS public.academic_study_tasks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
    subject_id uuid REFERENCES public.academic_subjects(id),
    title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 180),
    description text,
    planned_for date,
    estimated_minutes integer CHECK (estimated_minutes IS NULL OR estimated_minutes BETWEEN 1 AND 1440),
    completed boolean NOT NULL DEFAULT false,
    completed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (student_id = auth.uid())
);

CREATE INDEX IF NOT EXISTS academic_assignments_cohort_due_idx
    ON public.academic_assignments(cohort_id, due_at);
CREATE INDEX IF NOT EXISTS academic_submissions_student_idx
    ON public.academic_assignment_submissions(student_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS academic_timetable_cohort_day_idx
    ON public.academic_timetable_entries(cohort_id, weekday, starts_at);
CREATE INDEX IF NOT EXISTS academic_exam_resources_subject_idx
    ON public.academic_exam_resources(subject_id, exam_year DESC);
CREATE INDEX IF NOT EXISTS academic_questions_subject_idx
    ON public.academic_questions(subject_id, topic);
CREATE INDEX IF NOT EXISTS academic_attendance_student_date_idx
    ON public.academic_attendance(student_id, class_date DESC);
CREATE INDEX IF NOT EXISTS academic_study_tasks_student_date_idx
    ON public.academic_study_tasks(student_id, planned_for);

-- ENABLE RLS
ALTER TABLE public.academic_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_timetable_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_exam_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_study_tasks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.academic_assignments,
    public.academic_assignment_submissions,
    public.academic_timetable_entries,
    public.academic_exam_resources,
    public.academic_questions,
    public.academic_attendance,
    public.academic_study_tasks
TO authenticated;

GRANT ALL ON
    public.academic_assignments,
    public.academic_assignment_submissions,
    public.academic_timetable_entries,
    public.academic_exam_resources,
    public.academic_questions,
    public.academic_attendance,
    public.academic_study_tasks
TO service_role;

-- STUDENTS: READ PUBLISHED COHORT CONTENT
CREATE POLICY "students_read_published_assignments"
ON public.academic_assignments FOR SELECT TO authenticated
USING (
    status = 'published'
    AND private.academics_student_scope(program_id, semester_id, cohort_id, NULL)
);

CREATE POLICY "students_read_published_timetable"
ON public.academic_timetable_entries FOR SELECT TO authenticated
USING (
    status = 'published'
    AND private.academics_student_scope(program_id, semester_id, cohort_id, NULL)
);

CREATE POLICY "students_read_published_exam_resources"
ON public.academic_exam_resources FOR SELECT TO authenticated
USING (
    status = 'published'
    AND private.academics_student_scope(program_id, semester_id, NULL, NULL)
);

CREATE POLICY "students_read_published_questions"
ON public.academic_questions FOR SELECT TO authenticated
USING (
    status = 'published'
    AND private.academics_student_scope(program_id, semester_id, NULL, NULL)
);

CREATE POLICY "students_read_own_attendance"
ON public.academic_attendance FOR SELECT TO authenticated
USING (
    student_id = auth.uid()
    AND private.academics_student_scope(NULL, NULL, cohort_id, NULL)
);

-- STUDENT SUBMISSIONS
CREATE POLICY "students_read_own_submissions"
ON public.academic_assignment_submissions FOR SELECT TO authenticated
USING (student_id = auth.uid());

CREATE POLICY "students_submit_own_work"
ON public.academic_assignment_submissions FOR INSERT TO authenticated
WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (
        SELECT 1
        FROM public.academic_assignments a
        WHERE a.id = assignment_id
          AND a.status = 'published'
          AND private.academics_student_scope(
              a.program_id, a.semester_id, a.cohort_id, NULL
          )
    )
);

CREATE POLICY "students_update_own_submission"
ON public.academic_assignment_submissions FOR UPDATE TO authenticated
USING (
    student_id = auth.uid()
    AND status IN ('submitted','late')
    AND reviewed_at IS NULL
)
WITH CHECK (
    student_id = auth.uid()
    AND reviewed_at IS NULL
    AND marks_obtained IS NULL
    AND faculty_feedback IS NULL
);

-- PRIVATE STUDY PLANNER
CREATE POLICY "students_manage_own_study_tasks"
ON public.academic_study_tasks FOR ALL TO authenticated
USING (student_id = auth.uid())
WITH CHECK (student_id = auth.uid());

-- CENTRAL ADMIN OVERSIGHT / MANAGEMENT
CREATE POLICY "central_admin_manage_assignments"
ON public.academic_assignments FOR ALL TO authenticated
USING (private.is_central_admin())
WITH CHECK (private.is_central_admin());

CREATE POLICY "central_admin_manage_submissions"
ON public.academic_assignment_submissions FOR ALL TO authenticated
USING (private.is_central_admin())
WITH CHECK (private.is_central_admin());

CREATE POLICY "central_admin_manage_timetable"
ON public.academic_timetable_entries FOR ALL TO authenticated
USING (private.is_central_admin())
WITH CHECK (private.is_central_admin());

CREATE POLICY "central_admin_manage_exam_resources"
ON public.academic_exam_resources FOR ALL TO authenticated
USING (private.is_central_admin())
WITH CHECK (private.is_central_admin());

CREATE POLICY "central_admin_manage_questions"
ON public.academic_questions FOR ALL TO authenticated
USING (private.is_central_admin())
WITH CHECK (private.is_central_admin());

CREATE POLICY "central_admin_manage_attendance"
ON public.academic_attendance FOR ALL TO authenticated
USING (private.is_central_admin())
WITH CHECK (private.is_central_admin());

-- DIRECTOR READ-ONLY
CREATE POLICY "director_read_assignments"
ON public.academic_assignments FOR SELECT TO authenticated
USING (private.is_director());

CREATE POLICY "director_read_submissions"
ON public.academic_assignment_submissions FOR SELECT TO authenticated
USING (private.is_director());

CREATE POLICY "director_read_timetable"
ON public.academic_timetable_entries FOR SELECT TO authenticated
USING (private.is_director());

CREATE POLICY "director_read_exam_resources"
ON public.academic_exam_resources FOR SELECT TO authenticated
USING (private.is_director());

CREATE POLICY "director_read_questions"
ON public.academic_questions FOR SELECT TO authenticated
USING (private.is_director());

CREATE POLICY "director_read_attendance"
ON public.academic_attendance FOR SELECT TO authenticated
USING (private.is_director());

COMMIT;