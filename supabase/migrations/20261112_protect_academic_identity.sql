CREATE OR REPLACE FUNCTION public.protect_academic_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Allow trusted backend operations and Central Admin.
  IF (SELECT auth.uid()) IS NULL
     OR (SELECT private.is_central_admin()) THEN
    RETURN NEW;
  END IF;

  -- Protect academic and security-sensitive profile fields.
  IF OLD.id = (SELECT auth.uid()) AND (
    NEW.role IS DISTINCT FROM OLD.role
    OR NEW.is_primary_admin IS DISTINCT FROM OLD.is_primary_admin
    OR NEW.course IS DISTINCT FROM OLD.course
    OR NEW.custom_course IS DISTINCT FROM OLD.custom_course
    OR NEW.academic_year IS DISTINCT FROM OLD.academic_year
    OR NEW.roll_number IS DISTINCT FROM OLD.roll_number
    OR NEW.date_of_birth IS DISTINCT FROM OLD.date_of_birth
    OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
    OR NEW.verification_reason IS DISTINCT FROM OLD.verification_reason
    OR NEW.account_status IS DISTINCT FROM OLD.account_status
    OR NEW.student_navigation_number IS DISTINCT FROM OLD.student_navigation_number
    OR NEW.email IS DISTINCT FROM OLD.email
  ) THEN
    RAISE EXCEPTION 'You cannot modify protected academic or account fields.';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_academic_identity()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_academic_identity_trigger
ON public.profiles;

CREATE TRIGGER protect_academic_identity_trigger
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_academic_identity();