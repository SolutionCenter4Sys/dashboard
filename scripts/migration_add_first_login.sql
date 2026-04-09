-- Migration: Add first_login flag to profiles
-- Run this in the Supabase SQL Editor

-- 1. Add first_login column (default false for existing users)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS first_login BOOLEAN NOT NULL DEFAULT false;

-- 2. Update the handle_new_user() trigger to set first_login = true
--    for every new non-master user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  v_master_email TEXT := 'leticia.goncalves@foursys.com.br';
BEGIN
  -- Se o perfil já existir com outro id mas mesmo e-mail, atualiza o id
  IF EXISTS (SELECT 1 FROM public.profiles WHERE email = new.email AND id != new.id) THEN
    UPDATE public.profiles
    SET id         = new.id,
        updated_at = now()
    WHERE email = new.email;
  ELSE
    INSERT INTO public.profiles (id, email, role, first_login)
    VALUES (
      new.id,
      new.email,
      CASE
        WHEN new.email = v_master_email THEN 'Admin'::user_role
        ELSE 'User QA'::user_role
      END,
      -- Novos usuários (não-master) precisam trocar a senha no primeiro login
      CASE WHEN new.email = v_master_email THEN false ELSE true END
    )
    ON CONFLICT (id) DO UPDATE
      SET email      = EXCLUDED.email,
          updated_at = now();
  END IF;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Allow users to update their own first_login flag
--    (needed for ChangePassword.tsx to clear the flag)
DROP POLICY IF EXISTS "Users can update own first_login" ON public.profiles;
CREATE POLICY "Users can update own first_login" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);
