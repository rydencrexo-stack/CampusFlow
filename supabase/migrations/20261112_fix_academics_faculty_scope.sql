CREATE OR REPLACE FUNCTION private.academics_faculty_scope(
    p_program_id uuid DEFAULT NULL,
    p_semester_id uuid DEFAULT NULL,
    p_cohort_id uuid DEFAULT NULL,
    p_session_id uuid DEFAULT NULL,
    p_subject_id uuid DEFAULT NULL,
    p_permission text DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.academic_faculty_assignments a
        JOIN public.academic_subjects s
            ON s.id = a.subject_id
        JOIN public.academic_cohorts c
            ON c.id = a.cohort_id
        JOIN public.profiles p
            ON p.id = a.faculty_id
        WHERE a.faculty_id = (SELECT auth.uid())
          AND a.is_active = true
          AND p.role = 'faculty'
          AND p.account_status = 'active'

          AND (
              p_program_id IS NULL
              OR s.program_id = p_program_id
          )

          AND (
              p_semester_id IS NULL
              OR s.semester_id = p_semester_id
          )

          AND (
              p_cohort_id IS NULL
              OR c.id = p_cohort_id
          )

          AND (
              p_session_id IS NULL
              OR c.session_id = p_session_id
          )

          AND (
              p_subject_id IS NULL
              OR s.id = p_subject_id
          )

          AND CASE
              WHEN p_permission IS NULL THEN true

              WHEN p_permission IN (
                  'notes',
                  'can_manage_notes'
              ) THEN a.can_manage_notes

              WHEN p_permission IN (
                  'assignments',
                  'can_manage_assignments'
              ) THEN a.can_manage_assignments

              WHEN p_permission IN (
                  'attendance',
                  'can_manage_attendance'
              ) THEN a.can_manage_attendance

              WHEN p_permission IN (
                  'timetable',
                  'can_manage_timetable'
              ) THEN a.can_manage_timetable

              WHEN p_permission IN (
                  'question_bank',
                  'can_manage_question_bank'
              ) THEN a.can_manage_question_bank

              WHEN p_permission IN (
                  'exam_material',
                  'can_manage_exam_material'
              ) THEN a.can_manage_exam_material

              ELSE false
          END
    );
$function$;

REVOKE ALL
ON FUNCTION private.academics_faculty_scope(
    uuid, uuid, uuid, uuid, uuid, text
)
FROM PUBLIC, anon;

GRANT EXECUTE
ON FUNCTION private.academics_faculty_scope(
    uuid, uuid, uuid, uuid, uuid, text
)
TO authenticated;