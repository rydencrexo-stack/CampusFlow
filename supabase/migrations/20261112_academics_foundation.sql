
-- ============================================================
-- CAMPUSFLOW - ACADEMICS FOUNDATION
-- Migration: 20261112_academics_foundation.sql
-- Version: 1.0
--
-- Creates:
-- 1. Academic programmes
-- 2. Academic sessions
-- 3. Academic semesters
-- 4. Academic cohorts
-- 5. Academic subjects
-- 6. Student enrolments
-- 7. Faculty assignments
--
-- Existing profiles, SNN, authentication and portal tables
-- remain unchanged.
-- ============================================================


-- ============================================================
-- 1. ACADEMIC PROGRAMMES
-- ============================================================

CREATE TABLE public.academic_programs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    course_code text NOT NULL
        CHECK (
            course_code IN (
                'BMS',
                'BBA',
                'BCom',
                'BSc CS',
                'BSc IT',
                'Other'
            )
        ),

    display_name text NOT NULL
        CHECK (length(trim(display_name)) > 0),

    description text,

    is_active boolean NOT NULL DEFAULT true,

    created_by uuid
        REFERENCES public.profiles(id),

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (course_code, display_name)
);

-- Only one programme per predefined course code.
CREATE UNIQUE INDEX academic_programs_standard_course_unique
    ON public.academic_programs(course_code)
    WHERE course_code <> 'Other';

-- Custom programmes must have unique names.
CREATE UNIQUE INDEX academic_programs_custom_name_unique
    ON public.academic_programs(lower(trim(display_name)))
    WHERE course_code = 'Other';


-- ============================================================
-- 2. ACADEMIC SESSIONS
-- ============================================================

CREATE TABLE public.academic_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    session_name text NOT NULL UNIQUE,

    starts_on date NOT NULL,
    ends_on date NOT NULL,

    is_active boolean NOT NULL DEFAULT false,

    created_by uuid
        REFERENCES public.profiles(id),

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT academic_sessions_valid_dates
        CHECK (ends_on > starts_on)
);


-- ============================================================
-- 3. ACADEMIC SEMESTERS
-- ============================================================

CREATE TABLE public.academic_semesters (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    program_id uuid NOT NULL
        REFERENCES public.academic_programs(id)
        ON DELETE RESTRICT,

    semester_number smallint NOT NULL
        CHECK (semester_number BETWEEN 1 AND 6),

    semester_name text NOT NULL,

    is_active boolean NOT NULL DEFAULT true,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (program_id, semester_number),

    UNIQUE (id, program_id)
);


-- ============================================================
-- 4. ACADEMIC COHORTS
-- ============================================================

CREATE TABLE public.academic_cohorts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    program_id uuid NOT NULL,
    semester_id uuid NOT NULL,

    session_id uuid NOT NULL
        REFERENCES public.academic_sessions(id)
        ON DELETE RESTRICT,

    division text NOT NULL
        CHECK (length(trim(division)) > 0),

    cohort_code text NOT NULL
        CHECK (length(trim(cohort_code)) > 0),

    is_active boolean NOT NULL DEFAULT true,

    created_by uuid
        REFERENCES public.profiles(id),

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT academic_cohorts_semester_program_fk
        FOREIGN KEY (semester_id, program_id)
        REFERENCES public.academic_semesters(id, program_id)
        ON DELETE RESTRICT,

    UNIQUE (semester_id, session_id, division),

    UNIQUE (cohort_code, session_id),

    UNIQUE (id, program_id, semester_id)
);


-- ============================================================
-- 5. ACADEMIC SUBJECTS
-- ============================================================

CREATE TABLE public.academic_subjects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    program_id uuid NOT NULL,
    semester_id uuid NOT NULL,

    subject_code text NOT NULL,

    subject_name text NOT NULL
        CHECK (length(trim(subject_name)) > 0),

    description text,

    is_active boolean NOT NULL DEFAULT true,

    created_by uuid
        REFERENCES public.profiles(id),

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT academic_subjects_semester_program_fk
        FOREIGN KEY (semester_id, program_id)
        REFERENCES public.academic_semesters(id, program_id)
        ON DELETE RESTRICT,

    UNIQUE (semester_id, subject_code),

    UNIQUE (id, semester_id, program_id)
);


-- ============================================================
-- 6. STUDENT ACADEMIC ENROLMENTS
-- ============================================================

CREATE TABLE public.academic_enrolments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    student_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    cohort_id uuid NOT NULL
        REFERENCES public.academic_cohorts(id)
        ON DELETE RESTRICT,

    enrolment_status text NOT NULL DEFAULT 'active'
        CHECK (
            enrolment_status IN (
                'active',
                'completed',
                'transferred',
                'withdrawn'
            )
        ),

    assigned_by uuid
        REFERENCES public.profiles(id),

    enrolled_at timestamptz NOT NULL DEFAULT now(),

    ended_at timestamptz,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT academic_enrolments_valid_end_date
        CHECK (
            ended_at IS NULL
            OR ended_at >= enrolled_at
        )
);

-- A student can have only one active enrolment.
CREATE UNIQUE INDEX academic_enrolments_one_active_per_student
    ON public.academic_enrolments(student_id)
    WHERE enrolment_status = 'active';

CREATE INDEX academic_enrolments_cohort_idx
    ON public.academic_enrolments(cohort_id);


-- ============================================================
-- 7. FACULTY ACADEMIC ASSIGNMENTS
-- ============================================================

CREATE TABLE public.academic_faculty_assignments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    faculty_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    subject_id uuid NOT NULL
        REFERENCES public.academic_subjects(id)
        ON DELETE RESTRICT,

    cohort_id uuid NOT NULL
        REFERENCES public.academic_cohorts(id)
        ON DELETE RESTRICT,

    can_manage_notes boolean NOT NULL DEFAULT false,

    can_manage_assignments boolean NOT NULL DEFAULT false,

    can_manage_attendance boolean NOT NULL DEFAULT false,

    can_manage_timetable boolean NOT NULL DEFAULT false,

    can_manage_question_bank boolean NOT NULL DEFAULT false,

    can_manage_exam_material boolean NOT NULL DEFAULT false,

    is_active boolean NOT NULL DEFAULT true,

    assigned_by uuid NOT NULL
        REFERENCES public.profiles(id),

    assigned_at timestamptz NOT NULL DEFAULT now(),

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (faculty_id, subject_id, cohort_id)
);

CREATE INDEX academic_faculty_assignments_faculty_idx
    ON public.academic_faculty_assignments(faculty_id);

CREATE INDEX academic_faculty_assignments_cohort_idx
    ON public.academic_faculty_assignments(cohort_id);

CREATE INDEX academic_faculty_assignments_subject_idx
    ON public.academic_faculty_assignments(subject_id);


-- ============================================================
-- 8. STUDENT ENROLMENT VALIDATION
-- ============================================================

CREATE OR REPLACE FUNCTION public.validate_academic_enrolment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    student_record record;
    cohort_record record;
    semester_year text;
BEGIN

    -- Only Central Admin can manage enrolments.
    IF NOT private.is_central_admin() THEN
        RAISE EXCEPTION
            'Only Central Admin can manage student enrolments.';
    END IF;

    -- Prevent reassignment of the original actor on updates.
    IF TG_OP = 'INSERT' THEN

        IF NEW.assigned_by IS DISTINCT FROM (SELECT auth.uid()) THEN
            RAISE EXCEPTION
                'The enrolment actor does not match the authenticated user.';
        END IF;

    ELSE

        IF NEW.assigned_by IS DISTINCT FROM OLD.assigned_by THEN
            RAISE EXCEPTION
                'The original enrolment actor cannot be changed.';
        END IF;

    END IF;

    -- Verify student identity and role.
    SELECT
    role,
    account_status,
    verification_status,
    course,
    custom_course,
    academic_year
INTO student_record
    FROM public.profiles
    WHERE id = NEW.student_id;

    IF NOT FOUND OR student_record.role <> 'student' THEN
        RAISE EXCEPTION
            'The selected account is not a student.';
    END IF;

    -- Verify the selected cohort and its academic structure.
    SELECT
        c.program_id,
        c.semester_id,
        c.is_active AS cohort_active,
        s.semester_number,
        s.is_active AS semester_active,
        p.course_code,
        p.display_name,
        p.is_active AS program_active
    INTO cohort_record
    FROM public.academic_cohorts AS c
    JOIN public.academic_semesters AS s
        ON s.id = c.semester_id
    JOIN public.academic_programs AS p
        ON p.id = c.program_id
    WHERE c.id = NEW.cohort_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'The selected academic cohort does not exist.';
    END IF;

    -- Active enrolments require active accounts and academic records.
    IF NEW.enrolment_status = 'active' THEN

        IF student_record.account_status <> 'active'
   OR student_record.verification_status <> 'verified' THEN
            RAISE EXCEPTION
                'Only active student accounts can be enrolled.';
        END IF;

        IF NOT cohort_record.cohort_active
           OR NOT cohort_record.semester_active
           OR NOT cohort_record.program_active THEN

            RAISE EXCEPTION
                'The selected academic cohort is inactive.';
        END IF;

        -- Map semester number to the existing academic_year field.
        semester_year := CASE
            WHEN cohort_record.semester_number IN (1, 2)
                THEN 'FY'
            WHEN cohort_record.semester_number IN (3, 4)
                THEN 'SY'
            WHEN cohort_record.semester_number IN (5, 6)
                THEN 'TY'
        END;

        -- Match the student's existing course and academic year.
        IF student_record.course IS DISTINCT FROM cohort_record.course_code
           OR student_record.academic_year IS DISTINCT FROM semester_year THEN

            RAISE EXCEPTION
                'The selected cohort does not match the student profile.';
        END IF;

        -- Validate custom course names.
        IF cohort_record.course_code = 'Other'
           AND lower(trim(coalesce(student_record.custom_course, '')))
               <> lower(trim(cohort_record.display_name)) THEN

            RAISE EXCEPTION
                'The custom course does not match the selected programme.';
        END IF;

    END IF;

    RETURN NEW;

END;
$$;


-- ============================================================
-- 9. FACULTY ASSIGNMENT VALIDATION
-- ============================================================

CREATE OR REPLACE FUNCTION public.validate_academic_faculty_assignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    faculty_record record;
    subject_record record;
    cohort_record record;
BEGIN

    -- Only Central Admin can assign faculty.
    IF NOT private.is_central_admin() THEN
        RAISE EXCEPTION
            'Only Central Admin can manage faculty assignments.';
    END IF;

    -- The original assigning administrator is immutable.
    IF TG_OP = 'INSERT' THEN

        IF NEW.assigned_by IS DISTINCT FROM (SELECT auth.uid()) THEN
            RAISE EXCEPTION
                'The assignment actor does not match the authenticated user.';
        END IF;

    ELSE

        IF NEW.assigned_by IS DISTINCT FROM OLD.assigned_by THEN
            RAISE EXCEPTION
                'The original assignment actor cannot be changed.';
        END IF;

    END IF;

    -- Verify faculty account.
    SELECT
        role,
        account_status
    INTO faculty_record
    FROM public.profiles
    WHERE id = NEW.faculty_id;

    IF NOT FOUND OR faculty_record.role <> 'faculty' THEN
        RAISE EXCEPTION
            'The selected account is not a faculty member.';
    END IF;

    -- An active assignment requires an active faculty account.
    IF NEW.is_active
       AND faculty_record.account_status <> 'active' THEN

        RAISE EXCEPTION
            'Only active faculty accounts can receive active assignments.';
    END IF;

    -- Verify that the subject exists.
    SELECT
        program_id,
        semester_id,
        is_active
    INTO subject_record
    FROM public.academic_subjects
    WHERE id = NEW.subject_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'The selected academic subject does not exist.';
    END IF;

    -- Verify that the cohort exists.
    SELECT
        program_id,
        semester_id,
        is_active
    INTO cohort_record
    FROM public.academic_cohorts
    WHERE id = NEW.cohort_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'The selected academic cohort does not exist.';
    END IF;

    -- Subject and cohort must belong to the same programme
    -- and semester.
    IF subject_record.program_id <> cohort_record.program_id
       OR subject_record.semester_id <> cohort_record.semester_id THEN

        RAISE EXCEPTION
            'The subject and cohort must belong to the same programme and semester.';
    END IF;

    -- Active assignments require active academic records.
    IF NEW.is_active
       AND (
           NOT subject_record.is_active
           OR NOT cohort_record.is_active
       ) THEN

        RAISE EXCEPTION
            'Inactive academic subjects or cohorts cannot receive active faculty assignments.';
    END IF;

    RETURN NEW;

END;
$$;


-- ============================================================
-- 10. VALIDATION TRIGGERS
-- ============================================================

CREATE TRIGGER academic_enrolment_validation
BEFORE INSERT OR UPDATE
ON public.academic_enrolments
FOR EACH ROW
EXECUTE FUNCTION public.validate_academic_enrolment();

CREATE TRIGGER academic_faculty_assignment_validation
BEFORE INSERT OR UPDATE
ON public.academic_faculty_assignments
FOR EACH ROW
EXECUTE FUNCTION public.validate_academic_faculty_assignment();


-- ============================================================
-- 11. ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.academic_programs
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.academic_sessions
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.academic_semesters
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.academic_cohorts
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.academic_subjects
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.academic_enrolments
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.academic_faculty_assignments
    ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- 12. REMOVE DEFAULT CLIENT ACCESS
-- ============================================================

REVOKE ALL ON TABLE
    public.academic_programs,
    public.academic_sessions,
    public.academic_semesters,
    public.academic_cohorts,
    public.academic_subjects,
    public.academic_enrolments,
    public.academic_faculty_assignments
FROM PUBLIC, anon, authenticated;


-- Trigger functions should not be directly callable by clients.
REVOKE ALL ON FUNCTION public.validate_academic_enrolment()
    FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.validate_academic_faculty_assignment()
    FROM PUBLIC, anon, authenticated;


-- ============================================================
-- END OF CAMPUSFLOW ACADEMICS FOUNDATION
--
-- RLS policies and client grants will be added separately
-- after the access model has been reviewed.
-- ============================================================
