
-- CampusFlow
-- Secure student submissions and faculty grading.
-- Uses the existing academic-assignment-files bucket and RLS policies.

CREATE OR REPLACE FUNCTION public.enforce_academic_submission_permissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_due_at timestamptz;
    v_assignment_status text;
    v_max_marks numeric;
    v_program_id uuid;
    v_semester_id uuid;
    v_cohort_id uuid;
    v_subject_id uuid;
BEGIN
    -- Central Admin retains full access.
    IF private.is_central_admin() THEN
        RETURN NEW;
    END IF;

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    -- STUDENT: create a submission.
    IF TG_OP = 'INSERT' THEN
        IF NEW.student_id IS DISTINCT FROM auth.uid() THEN
            RAISE EXCEPTION 'You can only submit your own work';
        END IF;

        SELECT
            a.due_at,
            a.status
        INTO
            v_due_at,
            v_assignment_status
        FROM public.academic_assignments a
        WHERE a.id = NEW.assignment_id;

        IF NOT FOUND OR v_assignment_status <> 'published' THEN
            RAISE EXCEPTION 'Assignment is not available for submission';
        END IF;

        IF NOT private.academics_student_scope(
            (SELECT program_id FROM public.academic_assignments WHERE id = NEW.assignment_id),
            (SELECT semester_id FROM public.academic_assignments WHERE id = NEW.assignment_id),
            (SELECT cohort_id FROM public.academic_assignments WHERE id = NEW.assignment_id),
            NULL::uuid
        ) THEN
            RAISE EXCEPTION 'You are not enrolled in this assignment cohort';
        END IF;

        IF NEW.file_path IS NOT NULL AND
           split_part(NEW.file_path, '/', 1) <> 'submission' THEN
            RAISE EXCEPTION 'Invalid submission file path';
        END IF;

        IF NEW.file_path IS NOT NULL AND
           split_part(NEW.file_path, '/', 2) <> NEW.assignment_id::text THEN
            RAISE EXCEPTION 'Submission file does not match the assignment';
        END IF;

        IF NEW.file_path IS NOT NULL AND
           split_part(NEW.file_path, '/', 3) <> NEW.student_id::text THEN
            RAISE EXCEPTION 'Submission file does not belong to this student';
        END IF;

        IF NULLIF(btrim(COALESCE(NEW.submission_text, '')), '') IS NULL
           AND NEW.file_path IS NULL THEN
            RAISE EXCEPTION 'Add an answer or upload a file before submitting';
        END IF;

        -- Students cannot supply grading information.
        NEW.marks_obtained := NULL;
        NEW.feedback := NULL;
        NEW.faculty_feedback := NULL;
        NEW.graded_by := NULL;
        NEW.graded_at := NULL;

        NEW.submitted_at := now();

        NEW.status := CASE
            WHEN v_due_at IS NOT NULL AND now() > v_due_at
                THEN 'late'
            ELSE 'submitted'
        END;

        NEW.updated_at := now();

        RETURN NEW;
    END IF;

    -- STUDENT: update their own ungraded submission.
    IF OLD.student_id = auth.uid() THEN
        IF OLD.status NOT IN ('submitted', 'late')
           OR OLD.marks_obtained IS NOT NULL
           OR OLD.graded_at IS NOT NULL THEN
            RAISE EXCEPTION 'This submission can no longer be edited';
        END IF;

        IF NEW.id IS DISTINCT FROM OLD.id
           OR NEW.assignment_id IS DISTINCT FROM OLD.assignment_id
           OR NEW.student_id IS DISTINCT FROM OLD.student_id
           OR NEW.marks_obtained IS DISTINCT FROM OLD.marks_obtained
           OR NEW.feedback IS DISTINCT FROM OLD.feedback
           OR NEW.faculty_feedback IS DISTINCT FROM OLD.faculty_feedback
           OR NEW.graded_by IS DISTINCT FROM OLD.graded_by
           OR NEW.graded_at IS DISTINCT FROM OLD.graded_at
           OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
            RAISE EXCEPTION 'You cannot change protected submission fields';
        END IF;

        SELECT
            a.due_at,
            a.status
        INTO
            v_due_at,
            v_assignment_status
        FROM public.academic_assignments a
        WHERE a.id = OLD.assignment_id;

        IF NOT FOUND OR v_assignment_status <> 'published' THEN
            RAISE EXCEPTION 'This assignment is no longer accepting submissions';
        END IF;

        IF NEW.file_path IS NOT NULL AND (
            split_part(NEW.file_path, '/', 1) <> 'submission'
            OR split_part(NEW.file_path, '/', 2) <> OLD.assignment_id::text
            OR split_part(NEW.file_path, '/', 3) <> OLD.student_id::text
        ) THEN
            RAISE EXCEPTION 'Invalid submission file path';
        END IF;

        IF NULLIF(btrim(COALESCE(NEW.submission_text, '')), '') IS NULL
           AND NEW.file_path IS NULL THEN
            RAISE EXCEPTION 'Add an answer or upload a file before submitting';
        END IF;

        NEW.submitted_at := now();

        NEW.status := CASE
            WHEN v_due_at IS NOT NULL AND now() > v_due_at
                THEN 'late'
            ELSE 'submitted'
        END;

        NEW.updated_at := now();

        RETURN NEW;
    END IF;

    -- FACULTY: grade a submission within their assigned scope.
    SELECT
        a.program_id,
        a.semester_id,
        a.cohort_id,
        a.subject_id,
        a.max_marks
    INTO
        v_program_id,
        v_semester_id,
        v_cohort_id,
        v_subject_id,
        v_max_marks
    FROM public.academic_assignments a
    WHERE a.id = OLD.assignment_id;

    IF NOT FOUND OR NOT private.academics_faculty_scope(
        v_program_id,
        v_semester_id,
        v_cohort_id,
        NULL::uuid,
        v_subject_id,
        'assignments'::text
    ) THEN
        RAISE EXCEPTION 'You do not have permission to grade this submission';
    END IF;

    IF OLD.status NOT IN ('submitted', 'late') THEN
        RAISE EXCEPTION 'This submission has already been graded';
    END IF;

    -- Faculty cannot alter the student's submitted content or identity.
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.assignment_id IS DISTINCT FROM OLD.assignment_id
       OR NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.submission_text IS DISTINCT FROM OLD.submission_text
       OR NEW.file_path IS DISTINCT FROM OLD.file_path
       OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
        RAISE EXCEPTION 'Faculty can only update grading fields';
    END IF;

    IF NEW.marks_obtained IS NOT NULL AND NEW.marks_obtained < 0 THEN
        RAISE EXCEPTION 'Marks cannot be negative';
    END IF;

    IF NEW.marks_obtained IS NOT NULL
       AND v_max_marks IS NOT NULL
       AND NEW.marks_obtained > v_max_marks THEN
        RAISE EXCEPTION 'Marks cannot exceed the assignment maximum';
    END IF;

    NEW.status := 'graded';
    NEW.graded_by := auth.uid();
    NEW.graded_at := now();
    NEW.updated_at := now();

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_academic_submission_permissions
ON public.academic_assignment_submissions;

CREATE TRIGGER trg_enforce_academic_submission_permissions
BEFORE INSERT OR UPDATE
ON public.academic_assignment_submissions
FOR EACH ROW
EXECUTE FUNCTION public.enforce_academic_submission_permissions();
