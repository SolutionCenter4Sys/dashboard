-- SQL Setup for DASHBOARD QA Authentication and RBAC

-- 1. Create custom types for roles
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('Admin', 'Supervisor', 'User QA');
    END IF;
END$$;

-- 2. Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'User QA'::user_role,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Triggers for automatic profile creation on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Se o perfil já existir (mesmo e-mail mas ID diferente), atualizamos o ID para o novo auth.uid()
  -- Isso resolve conflitos quando um usuário é deletado e recriado com o mesmo e-mail.
  IF EXISTS (SELECT 1 FROM public.profiles WHERE email = new.email AND id != new.id) THEN
    UPDATE public.profiles 
    SET id = new.id, 
        updated_at = now() 
    WHERE email = new.email;
  ELSE
    -- Se não existir conflito de e-mail, fazemos o INSERT ou UPSERT por ID
    INSERT INTO public.profiles (id, email, role)
    VALUES (
      new.id, 
      new.email, 
      CASE 
        WHEN new.email = 'leticia.goncalves@foursys.com.br' THEN 'Admin'::user_role 
        ELSE 'User QA'::user_role 
      END
    )
    ON CONFLICT (id) DO UPDATE SET 
      email = EXCLUDED.email,
      updated_at = now();
  END IF;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger execution
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Helper Function to check role (reusable in RLS)
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- 6. RLS Policies for all tables

-- Helper function to check if user is Admin
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean AS $$
  SELECT role = 'Admin' FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- Helper function to check if user is Supervisor
CREATE OR REPLACE FUNCTION public.is_supervisor() RETURNS boolean AS $$
  SELECT role = 'Supervisor' FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- --- TABLES RLS ---
-- PROFILES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Only Admins can update profiles" ON public.profiles;
CREATE POLICY "Only Admins can update profiles" ON public.profiles FOR UPDATE USING (public.is_admin());

-- CLIENTES
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Clientes viewable by all" ON public.clientes;
CREATE POLICY "Clientes viewable by all" ON public.clientes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin/Supervisor can insert/update clientes" ON public.clientes;
CREATE POLICY "Admin/Supervisor can insert/update clientes" ON public.clientes 
  FOR ALL USING (public.is_admin() OR public.is_supervisor())
  WITH CHECK (public.is_admin() OR public.is_supervisor());
DROP POLICY IF EXISTS "Only admin can delete clientes" ON public.clientes;
CREATE POLICY "Only admin can delete clientes" ON public.clientes FOR DELETE USING (public.is_admin());

-- PROJETOS
ALTER TABLE public.projetos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Projetos viewable by all" ON public.projetos;
CREATE POLICY "Projetos viewable by all" ON public.projetos FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin/Supervisor can insert/update projetos" ON public.projetos;
CREATE POLICY "Admin/Supervisor can insert/update projetos" ON public.projetos 
  FOR ALL USING (public.is_admin() OR public.is_supervisor())
  WITH CHECK (public.is_admin() OR public.is_supervisor());
DROP POLICY IF EXISTS "Only admin can delete projetos" ON public.projetos;
CREATE POLICY "Only admin can delete projetos" ON public.projetos FOR DELETE USING (public.is_admin());

-- SUITES_TESTES
ALTER TABLE public.suites_testes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Suites viewable by all" ON public.suites_testes;
CREATE POLICY "Suites viewable by all" ON public.suites_testes FOR SELECT USING (true);
DROP POLICY IF EXISTS "All roles can insert/update suites" ON public.suites_testes;
CREATE POLICY "All roles can insert/update suites" ON public.suites_testes 
  FOR ALL USING (true) 
  WITH CHECK (true);
DROP POLICY IF EXISTS "Only admin/supervisor can delete suites" ON public.suites_testes;
CREATE POLICY "Only admin/supervisor can delete suites" ON public.suites_testes 
  FOR DELETE USING (public.is_admin() OR public.is_supervisor());

-- PLANEJAMENTO_DIARIO
ALTER TABLE public.planejamento_diario ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Plans viewable by all" ON public.planejamento_diario;
CREATE POLICY "Plans viewable by all" ON public.planejamento_diario FOR SELECT USING (true);
DROP POLICY IF EXISTS "All roles can insert/update plans" ON public.planejamento_diario;
CREATE POLICY "All roles can insert/update plans" ON public.planejamento_diario 
  FOR ALL USING (true) 
  WITH CHECK (true);
DROP POLICY IF EXISTS "Only admin/supervisor can delete plans" ON public.planejamento_diario;
CREATE POLICY "Only admin/supervisor can delete plans" ON public.planejamento_diario 
  FOR DELETE USING (public.is_admin() OR public.is_supervisor());

-- FALHAS (Bugs)
ALTER TABLE public.falhas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Bugs viewable by all" ON public.falhas;
CREATE POLICY "Bugs viewable by all" ON public.falhas FOR SELECT USING (true);
DROP POLICY IF EXISTS "All roles can insert/update bugs" ON public.falhas;
CREATE POLICY "All roles can insert/update bugs" ON public.falhas 
  FOR ALL USING (true) 
  WITH CHECK (true);
DROP POLICY IF EXISTS "Only admin can delete bugs" ON public.falhas;
CREATE POLICY "Only admin can delete bugs" ON public.falhas FOR DELETE USING (public.is_admin());

-- 7. Ensure Leticia is Admin (Update if existing)
INSERT INTO public.profiles (id, email, role)
SELECT id, email, 'Admin'::user_role 
FROM auth.users 
WHERE email = 'leticia.goncalves@foursys.com.br'
ON CONFLICT (id) DO UPDATE SET role = 'Admin'::user_role;
