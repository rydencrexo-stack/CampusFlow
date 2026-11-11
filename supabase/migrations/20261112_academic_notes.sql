-- ============================================================
-- CAMPUSFLOW - ACADEMIC NOTES LIBRARY
-- Migration: 20261112_academic_notes.sql
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. NOTES TABLE
-- ------------------------------------------------------------

CREATE TABLE public.academic_notes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    program_id uuid NOT NULL,
    semester_id uuid NOT NULL,
    cohort_id uuid NOT NULL,
    subject_id uuid NOT NULL,

    title text NOT NULL
        CHECK (length(trim(title)) BETWEEN 2 AND 180),

    description text,

    file_path text NOT NULL UNIQUE,
    original_file_name text NOT NULL,
    mime_type text NOT NULL,
    file_size_bytes bigint NOT NULL
        CHECK (file_size_bytes > 0 AND file_size_bytes <= 20971520),

    status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived')),

    uploaded_by uuid NOT NULL
        REFERENCES public.profiles(id),

    published_by uuid
        REFERENCES public.profiles(id),

    published_at timestamptz,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    FOREIGN KEY (cohort_id, program_id, semester_id)
        REFERENCES public.academic_cohorts(id, program_id, semester_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (subject_id, semester_id, program_id)
        REFERENCES public.academic_subjects(id, semester_id, program_id)
        ON DELETE RESTRICT,

    CHECK (
        status <> 'published'
        OR (
            published_at IS NOT NULL
            AND published_by IS NOT NULL
        )
    )
);

CREATE INDEX academic_notes_scope_idx
ON public.academic_notes (
    cohort_id,
    subject_id,
    status,
    created_at DESC
);

CREATE INDEX academic_notes_uploaded_by_idx
ON public.academic_notes(uploaded_by);

-- ------------------------------------------------------------
-- 2. VALIDATE NOTE OWNERSHIP AND ACADEMIC SCOPE
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.validate_academic_note()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    cohort_record record;
    subject_record record;
BEGIN
    SELECT
        c.program_id,
        c.semester_id,
        c.session_id,
        c.is_active
    INTO cohort_record
    FROM public.academic_cohorts c
    WHERE c.id = NEW.cohort_id;

    IF NOT FOUND OR NOT cohort_record.is_active THEN
        RAISE EXCEPTION 'The selected academic cohort is not active.';
    END IF;

    SELECT
        s.program_id,
        s.semester_id,
        s.is_active
    INTO subject_record
    FROM public.academic_subjects s
    WHERE s.id = NEW.subject_id;

    IF NOT FOUND OR NOT subject_record.is_active THEN
        RAISE EXCEPTION 'The selected subject is not active.';
    END IF;

    IF NEW.program_id <> cohort_record.program_id
       OR NEW.semester_id <> cohort_record.semester_id
       OR NEW.program_id <> subject_record.program_id
       OR NEW.semester_id <> subject_record.semester_id THEN
        RAISE EXCEPTION 'The note academic scope does not match.';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.uploaded_by IS DISTINCT FROM auth.uid() THEN
            RAISE EXCEPTION 'Uploader identity mismatch.';
        END IF;

        IF NOT private.is_central_admin()
           AND NOT private.academics_faculty_scope(
               NEW.program_id,
               NEW.semester_id,
               NEW.cohort_id,
               cohort_record.session_id,
               NEW.subject_id,
               'can_manage_notes'
           ) THEN
            RAISE EXCEPTION 'You are not assigned to manage notes for this subject.';
        END IF;
    ELSE
        IF NEW.uploaded_by IS DISTINCT FROM OLD.uploaded_by THEN
            RAISE EXCEPTION 'Uploader identity cannot be changed.';
        END IF;

        IF NEW.file_path IS DISTINCT FROM OLD.file_path
           AND NOT private.is_central_admin() THEN
            RAISE EXCEPTION 'Only Central Admin can change a note file path.';
        END IF;
    END IF;

    IF NEW.status = 'published'
       AND OLD.status IS DISTINCT FROM 'published' THEN
        NEW.published_at := now();
        NEW.published_by := auth.uid();
    END IF;

    IF NEW.status <> 'published' THEN
        NEW.published_at := NULL;
        NEW.published_by := NULL;
    END IF;

    NEW.updated_at := now();

    RETURN NEW;
END;
$$;

CREATE TRIGGER academic_notes_validation
BEFORE INSERT OR UPDATE ON public.academic_notes
FOR EACH ROW
EXECUTE FUNCTION public.validate_academic_note();

-- ------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- ------------------------------------------------------------

ALTER TABLE public.academic_notes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.academic_notes
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.academic_notes TO authenticated;

GRANT ALL ON public.academic_notes TO service_role;

-- CENTRAL ADMIN: FULL ACCESS

CREATE POLICY academic_notes_admin_all
ON public.academic_notes
FOR ALL
TO authenticated
USING (
    private.is_central_admin()
)
WITH CHECK (
    private.is_central_admin()
);

-- DIRECTOR: READ ONLY

CREATE POLICY academic_notes_director_read
ON public.academic_notes
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'director'
          AND p.account_status = 'active'
    )
);

-- STUDENTS: PUBLISHED NOTES IN THEIR ACTIVE COHORT ONLY

CREATE POLICY academic_notes_student_read
ON public.academic_notes
FOR SELECT
TO authenticated
USING (
    status = 'published'
    AND private.academics_student_scope(
        program_id,
        semester_id,
        cohort_id,
        (
            SELECT c.session_id
            FROM public.academic_cohorts c
            WHERE c.id = academic_notes.cohort_id
        )
    )
);

-- FACULTY: READ NOTES WITHIN ASSIGNED SUBJECT SCOPE

CREATE POLICY academic_notes_faculty_read
ON public.academic_notes
FOR SELECT
TO authenticated
USING (
    private.academics_faculty_scope(
        program_id,
        semester_id,
        cohort_id,
        (
            SELECT c.session_id
            FROM public.academic_cohorts c
            WHERE c.id = academic_notes.cohort_id
        ),
        subject_id,
        'can_manage_notes'
    )
);

-- FACULTY: CREATE NOTES ONLY IN ASSIGNED SCOPE

CREATE POLICY academic_notes_faculty_insert
ON public.academic_notes
FOR INSERT
TO authenticated
WITH CHECK (
    uploaded_by = (SELECT auth.uid())
    AND status = 'draft'
    AND private.academics_faculty_scope(
        program_id,
        semester_id,
        cohort_id,
        (
            SELECT c.session_id
            FROM public.academic_cohorts c
            WHERE c.id = academic_notes.cohort_id
        ),
        subject_id,
        'can_manage_notes'
    )
);

-- FACULTY: UPDATE NOTES ONLY IN ASSIGNED SCOPE

CREATE POLICY academic_notes_faculty_update
ON public.academic_notes
FOR UPDATE
TO authenticated
USING (
    private.academics_faculty_scope(
        program_id,
        semester_id,
        cohort_id,
        (
            SELECT c.session_id
            FROM public.academic_cohorts c
            WHERE c.id = academic_notes.cohort_id
        ),
        subject_id,
        'can_manage_notes'
    )
)
WITH CHECK (
    uploaded_by = (SELECT auth.uid())
    AND private.academics_faculty_scope(
        program_id,
        semester_id,
        cohort_id,
        (
            SELECT c.session_id
            FROM public.academic_cohorts c
            WHERE c.id = academic_notes.cohort_id
        ),
        subject_id,
        'can_manage_notes'
    )
);

-- ------------------------------------------------------------
-- 4. PRIVATE STORAGE BUCKET
-- ------------------------------------------------------------

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'academic-notes',
    'academic-notes',
    false,
    20971520,
    ARRAY[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'text/plain'
    ]
)
ON CONFLICT (id)
DO UPDATE SET
    public = false,
    file_size_limit = 20971520,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ------------------------------------------------------------
-- 5. STORAGE POLICIES
--
-- FILE PATH FORMAT:
-- cohort_id/subject_id/note_id/filename
-- ------------------------------------------------------------

-- CENTRAL ADMIN: READ ALL NOTE FILES

CREATE POLICY academic_notes_storage_admin_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'academic-notes'
    AND private.is_central_admin()
);

-- DIRECTOR: READ ONLY

CREATE POLICY academic_notes_storage_director_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'academic-notes'
    AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'director'
          AND p.account_status = 'active'
    )
);

-- FACULTY: UPLOAD INTO ASSIGNED SUBJECT/COHORT

CREATE POLICY academic_notes_storage_faculty_insert
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'academic-notes'
    AND EXISTS (
        SELECT 1
        FROM public.academic_notes n
        JOIN public.academic_cohorts c
          ON c.id = n.cohort_id
        WHERE n.file_path = name
          AND n.uploaded_by = (SELECT auth.uid())
          AND n.status = 'draft'
          AND private.academics_faculty_scope(
              n.program_id,
              n.semester_id,
              n.cohort_id,
              c.session_id,
              n.subject_id,
              'can_manage_notes'
          )
    )
);

-- FACULTY: READ ASSIGNED NOTE FILES

CREATE POLICY academic_notes_storage_faculty_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'academic-notes'
    AND EXISTS (
        SELECT 1
        FROM public.academic_notes n
        JOIN public.academic_cohorts c
          ON c.id = n.cohort_id
        WHERE n.file_path = name
          AND private.academics_faculty_scope(
              n.program_id,
              n.semester_id,
              n.cohort_id,
              c.session_id,
              n.subject_id,
              'can_manage_notes'
          )
    )
);

-- FACULTY: DELETE ONLY THEIR OWN DRAFT FILES

CREATE POLICY academic_notes_storage_faculty_delete
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'academic-notes'
    AND EXISTS (
        SELECT 1
        FROM public.academic_notes n
        JOIN public.academic_cohorts c
          ON c.id = n.cohort_id
        WHERE n.file_path = name
          AND n.uploaded_by = (SELECT auth.uid())
          AND n.status = 'draft'
          AND private.academics_faculty_scope(
              n.program_id,
              n.semester_id,
              n.cohort_id,
              c.session_id,
              n.subject_id,
              'can_manage_notes'
          )
    )
);

-- STUDENTS: READ PUBLISHED NOTES IN THEIR COHORT

CREATE POLICY academic_notes_storage_student_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'academic-notes'
    AND EXISTS (
        SELECT 1
        FROM public.academic_notes n
        JOIN public.academic_cohorts c
          ON c.id = n.cohort_id
        WHERE n.file_path = name
          AND n.status = 'published'
          AND private.academics_student_scope(
              n.program_id,
              n.semester_id,
              n.cohort_id,
              c.session_id
          )
    )
);

COMMIT;

-- ============================================================
-- END OF ACADEMIC NOTES MIGRATION
-- ============================================================
