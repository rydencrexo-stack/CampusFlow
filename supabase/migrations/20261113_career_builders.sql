
-- ============================================================
-- CAMPUSFLOW - STUDENT CAREER BUILDERS
-- Resume Builder + Portfolio Builder
-- ============================================================

CREATE TABLE IF NOT EXISTS public.student_career_profiles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id uuid NOT NULL UNIQUE
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    resume_data jsonb NOT NULL DEFAULT '{}'::jsonb,
    portfolio_data jsonb NOT NULL DEFAULT '{}'::jsonb,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT student_career_profiles_resume_object
        CHECK (jsonb_typeof(resume_data) = 'object'),

    CONSTRAINT student_career_profiles_portfolio_object
        CHECK (jsonb_typeof(portfolio_data) = 'object')
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.student_career_profiles
    ENABLE ROW LEVEL SECURITY;

-- Students can read only their own career profile.
CREATE POLICY "Students can view their own career profile"
ON public.student_career_profiles
FOR SELECT
TO authenticated
USING (
    auth.uid() = user_id
);

-- Students can create only their own career profile.
CREATE POLICY "Students can create their own career profile"
ON public.student_career_profiles
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = user_id
);

-- Students can update only their own career profile.
CREATE POLICY "Students can update their own career profile"
ON public.student_career_profiles
FOR UPDATE
TO authenticated
USING (
    auth.uid() = user_id
)
WITH CHECK (
    auth.uid() = user_id
);

-- Students cannot delete career profiles through this table.
-- No DELETE policy is intentionally created.

-- ============================================================
-- PERMISSIONS
-- ============================================================

GRANT SELECT, INSERT, UPDATE
ON public.student_career_profiles
TO authenticated;

REVOKE ALL
ON public.student_career_profiles
FROM anon;

-- ============================================================
-- INDEX
-- ============================================================

CREATE INDEX IF NOT EXISTS
    student_career_profiles_updated_at_idx
ON public.student_career_profiles(updated_at DESC);

-- ============================================================
-- END
-- ============================================================
