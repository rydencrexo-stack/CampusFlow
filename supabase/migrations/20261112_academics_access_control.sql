
-- CampusFlow Academics Access Control
-- Students: own active enrolment and academic catalogue
-- Faculty: assigned academic scope only
-- Central Admin: full access
-- Director: read-only access

-- 1. STUDENT SCOPE HELPER

CREATE OR REPLACE FUNCTION private.academics_student_scope(
  p_program_id uuid DEFAULT NULL,
  p_semester_id uuid DEFAULT NULL,
  p_cohort_id uuid DEFAULT NULL,
  p_session_id uuid DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.academic_enrolments e
    JOIN public.academic_cohorts c ON c.id = e.cohort_id
    JOIN public.profiles p ON p.id = e.student_id
    WHERE e.student_id = (SELECT auth.uid())
      AND e.enrolment_status = 'active'
      AND p.role = 'student'
      AND p.account_status = 'active'
      AND p.verification_status = 'verified'
      AND (p_program_id IS NULL OR c.program_id = p_program_id)
      AND (p_semester_id IS NULL OR c.semester_id = p_semester_id)
      AND (p_cohort_id IS NULL OR c.id = p_cohort_id)
      AND (p_session_id IS NULL OR c.session_id = p_session_id)
  );
$$;

-- 2. FACULTY SCOPE HELPER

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
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.academic_faculty_assignments a
    JOIN public.academic_subjects s ON s.id = a.subject_id
    JOIN public.academic_cohorts c ON c.id = a.cohort_id
    JOIN public.profiles p ON p.id = a.faculty_id
    WHERE a.faculty_id = (SELECT auth.uid())
      AND a.is_active = true
      AND p.role = 'faculty'
      AND p.account_status = 'active'
      AND (p_program_id IS NULL OR s.program_id = p_program_id)
      AND (p_semester_id IS NULL OR s.semester_id = p_semester_id)
      AND (p_cohort_id IS NULL OR c.id = p_cohort_id)
      AND (p_session_id IS NULL OR c.session_id = p_session_id)
      AND (p_subject_id IS NULL OR s.id = p_subject_id)
      AND CASE p_permission
        WHEN NULL THEN true
        WHEN 'notes' THEN a.can_manage_notes
        WHEN 'assignments' THEN a.can_manage_assignments
        WHEN 'attendance' THEN a.can_manage_attendance
        WHEN 'timetable' THEN a.can_manage_timetable
        WHEN 'question_bank' THEN a.can_manage_question_bank
        WHEN 'exam_material' THEN a.can_manage_exam_material
        ELSE false
      END
  );
$$;

-- 3. FUNCTION PERMISSIONS

REVOKE ALL ON FUNCTION
  private.academics_student_scope(uuid, uuid, uuid, uuid)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION
  private.academics_faculty_scope(uuid, uuid, uuid, uuid, uuid, text)
FROM PUBLIC, anon;

GRANT USAGE ON SCHEMA private TO authenticated;

GRANT EXECUTE ON FUNCTION
  private.academics_student_scope(uuid, uuid, uuid, uuid)
TO authenticated;

GRANT EXECUTE ON FUNCTION
  private.academics_faculty_scope(uuid, uuid, uuid, uuid, uuid, text)
TO authenticated;

-- 4. TABLE PRIVILEGES

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.academic_programs,
   public.academic_sessions,
   public.academic_semesters,
   public.academic_cohorts,
   public.academic_subjects,
   public.academic_enrolments,
   public.academic_faculty_assignments
TO authenticated;

GRANT ALL PRIVILEGES
ON public.academic_programs,
   public.academic_sessions,
   public.academic_semesters,
   public.academic_cohorts,
   public.academic_subjects,
   public.academic_enrolments,
   public.academic_faculty_assignments
TO service_role;

-- 5. CENTRAL ADMIN POLICIES

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'academic_programs',
    'academic_sessions',
    'academic_semesters',
    'academic_cohorts',
    'academic_subjects',
    'academic_enrolments',
    'academic_faculty_assignments'
  ]
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS academics_central_admin_all ON public.%I',
      t
    );

    EXECUTE format(
      'CREATE POLICY academics_central_admin_all
       ON public.%I
       FOR ALL TO authenticated
       USING ((SELECT private.is_central_admin()))
       WITH CHECK ((SELECT private.is_central_admin()))',
      t
    );
  END LOOP;
END;
$$;

-- 6. DIRECTOR READ-ONLY POLICIES

DROP POLICY IF EXISTS academics_director_read ON public.academic_programs;
CREATE POLICY academics_director_read
ON public.academic_programs
FOR SELECT TO authenticated
USING ((SELECT private.is_director()));

DROP POLICY IF EXISTS academics_director_read ON public.academic_sessions;
CREATE POLICY academics_director_read
ON public.academic_sessions
FOR SELECT TO authenticated
USING ((SELECT private.is_director()));

DROP POLICY IF EXISTS academics_director_read ON public.academic_semesters;
CREATE POLICY academics_director_read
ON public.academic_semesters
FOR SELECT TO authenticated
USING ((SELECT private.is_director()));

DROP POLICY IF EXISTS academics_director_read ON public.academic_cohorts;
CREATE POLICY academics_director_read
ON public.academic_cohorts
FOR SELECT TO authenticated
USING ((SELECT private.is_director()));

DROP POLICY IF EXISTS academics_director_read ON public.academic_subjects;
CREATE POLICY academics_director_read
ON public.academic_subjects
FOR SELECT TO authenticated
USING ((SELECT private.is_director()));

DROP POLICY IF EXISTS academics_director_read ON public.academic_enrolments;
CREATE POLICY academics_director_read
ON public.academic_enrolments
FOR SELECT TO authenticated
USING ((SELECT private.is_director()));

DROP POLICY IF EXISTS academics_director_read ON public.academic_faculty_assignments;
CREATE POLICY academics_director_read
ON public.academic_faculty_assignments
FOR SELECT TO authenticated
USING ((SELECT private.is_director()));

-- 7. STUDENT CATALOGUE ACCESS

DROP POLICY IF EXISTS academics_student_read ON public.academic_programs;
CREATE POLICY academics_student_read
ON public.academic_programs
FOR SELECT TO authenticated
USING (private.academics_student_scope(id, NULL, NULL, NULL));

DROP POLICY IF EXISTS academics_student_read ON public.academic_sessions;
CREATE POLICY academics_student_read
ON public.academic_sessions
FOR SELECT TO authenticated
USING (private.academics_student_scope(NULL, NULL, NULL, id));

DROP POLICY IF EXISTS academics_student_read ON public.academic_semesters;
CREATE POLICY academics_student_read
ON public.academic_semesters
FOR SELECT TO authenticated
USING (private.academics_student_scope(program_id, id, NULL, NULL));

DROP POLICY IF EXISTS academics_student_read ON public.academic_cohorts;
CREATE POLICY academics_student_read
ON public.academic_cohorts
FOR SELECT TO authenticated
USING (
  private.academics_student_scope(program_id, semester_id, id, session_id)
);

DROP POLICY IF EXISTS academics_student_read ON public.academic_subjects;
CREATE POLICY academics_student_read
ON public.academic_subjects
FOR SELECT TO authenticated
USING (private.academics_student_scope(program_id, semester_id, NULL, NULL));

DROP POLICY IF EXISTS academics_student_read ON public.academic_enrolments;
CREATE POLICY academics_student_read
ON public.academic_enrolments
FOR SELECT TO authenticated
USING (
  student_id = (SELECT auth.uid())
  AND enrolment_status = 'active'
  AND private.academics_student_scope(NULL, NULL, cohort_id, NULL)
);

-- 8. FACULTY CATALOGUE ACCESS

DROP POLICY IF EXISTS academics_faculty_read ON public.academic_programs;
CREATE POLICY academics_faculty_read
ON public.academic_programs
FOR SELECT TO authenticated
USING (
  private.academics_faculty_scope(id, NULL, NULL, NULL, NULL, NULL)
);

DROP POLICY IF EXISTS academics_faculty_read ON public.academic_sessions;
CREATE POLICY academics_faculty_read
ON public.academic_sessions
FOR SELECT TO authenticated
USING (
  private.academics_faculty_scope(NULL, NULL, NULL, id, NULL, NULL)
);

DROP POLICY IF EXISTS academics_faculty_read ON public.academic_semesters;
CREATE POLICY academics_faculty_read
ON public.academic_semesters
FOR SELECT TO authenticated
USING (
  private.academics_faculty_scope(program_id, id, NULL, NULL, NULL, NULL)
);

DROP POLICY IF EXISTS academics_faculty_read ON public.academic_cohorts;
CREATE POLICY academics_faculty_read
ON public.academic_cohorts
FOR SELECT TO authenticated
USING (
  private.academics_faculty_scope(program_id, semester_id, id, session_id, NULL, NULL)
);

DROP POLICY IF EXISTS academics_faculty_read ON public.academic_subjects;
CREATE POLICY academics_faculty_read
ON public.academic_subjects
FOR SELECT TO authenticated
USING (
  private.academics_faculty_scope(program_id, semester_id, NULL, NULL, id, NULL)
);

-- Faculty may view student enrolment IDs only when assigned
-- attendance-management permission for that cohort.

DROP POLICY IF EXISTS academics_faculty_read ON public.academic_enrolments;
CREATE POLICY academics_faculty_read
ON public.academic_enrolments
FOR SELECT TO authenticated
USING (
  private.academics_faculty_scope(
    NULL, NULL, cohort_id, NULL, NULL, 'attendance'
  )
);

-- Faculty may view only their own active assignments.

DROP POLICY IF EXISTS academics_faculty_own_assignments
ON public.academic_faculty_assignments;

CREATE POLICY academics_faculty_own_assignments
ON public.academic_faculty_assignments
FOR SELECT TO authenticated
USING (
  faculty_id = (SELECT auth.uid())
  AND is_active = true
);

-- End of Academics access-control migration
