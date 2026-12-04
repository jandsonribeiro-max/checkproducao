CREATE TYPE public.app_role AS ENUM ('tecnico', 'adm', 'gerencial');

-- 1. User roles (authoritative role storage for signed-up users)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own role"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Security definer role check function (avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;

-- 2. Pending role assignments for pre-registered emails before signup
CREATE TABLE public.pending_roles (
  email TEXT PRIMARY KEY,
  role public.app_role NOT NULL DEFAULT 'tecnico',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.pending_roles TO authenticated;
GRANT ALL ON public.pending_roles TO service_role;

ALTER TABLE public.pending_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Adm and gerencial can read pending roles"
  ON public.pending_roles
  FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  );

-- 3. Profissionais (no role column stored here; roles live in user_roles / pending_roles)
CREATE TABLE public.profissionais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE,
  email TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL DEFAULT 'Equipe Técnica',
  cobrar_diario BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profissionais TO authenticated;
GRANT ALL ON public.profissionais TO service_role;

ALTER TABLE public.profissionais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own profissional and managers read all"
  ON public.profissionais
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  );

CREATE POLICY "Managers can insert profissionais"
  ON public.profissionais
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  );

CREATE POLICY "Managers can update profissionais"
  ON public.profissionais
  FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  );

-- 4. Procedimentos monitorados
CREATE TABLE public.procedimentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.procedimentos TO authenticated;
GRANT ALL ON public.procedimentos TO service_role;

ALTER TABLE public.procedimentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read procedimentos"
  ON public.procedimentos
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers can insert procedimentos"
  ON public.procedimentos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  );

CREATE POLICY "Managers can delete procedimentos"
  ON public.procedimentos
  FOR DELETE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  );

-- 5. Lancamentos de producao diaria
CREATE TABLE public.lancamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data DATE NOT NULL,
  mes_ref TEXT NOT NULL,
  turno TEXT NOT NULL CHECK (turno IN ('Diurno', 'Noturno')),
  usuario TEXT NOT NULL,
  procedimento TEXT NOT NULL,
  profissional_user_id UUID NOT NULL,
  profissional_email TEXT NOT NULL,
  profissional_nome TEXT NOT NULL,
  categoria TEXT NOT NULL DEFAULT '',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_lancamentos_mes_ref ON public.lancamentos (mes_ref);
CREATE INDEX idx_lancamentos_prof_mes ON public.lancamentos (profissional_user_id, mes_ref);
CREATE INDEX idx_lancamentos_data ON public.lancamentos (data);

GRANT SELECT, INSERT, DELETE ON public.lancamentos TO authenticated;
GRANT ALL ON public.lancamentos TO service_role;

ALTER TABLE public.lancamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own lancamentos and managers read all"
  ON public.lancamentos
  FOR SELECT
  TO authenticated
  USING (
    profissional_user_id = auth.uid()
    OR public.has_role(auth.uid(), 'adm')
    OR public.has_role(auth.uid(), 'gerencial')
  );

CREATE POLICY "Users insert own lancamentos"
  ON public.lancamentos
  FOR INSERT
  TO authenticated
  WITH CHECK (profissional_user_id = auth.uid());

CREATE POLICY "Only gerencial can delete lancamentos"
  ON public.lancamentos
  FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'gerencial'));

-- 6. Trigger on auth.users to provision profissional + user_roles on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
  v_role public.app_role;
  v_pending_role public.app_role;
BEGIN
  v_email := lower(trim(COALESCE(NEW.email, '')));
  IF v_email = '' THEN
    RETURN NEW;
  END IF;

  IF v_email = 'j_rsilva@hotmail.com' THEN
    v_role := 'gerencial';
  ELSE
    SELECT role INTO v_pending_role
    FROM public.pending_roles
    WHERE email = v_email;

    v_role := COALESCE(v_pending_role, 'tecnico');
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, v_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  DELETE FROM public.pending_roles WHERE email = v_email;

  INSERT INTO public.profissionais (user_id, email, nome, categoria, cobrar_diario)
  VALUES (
    NEW.id,
    v_email,
    split_part(v_email, '@', 1),
    CASE WHEN v_role = 'gerencial' THEN 'Gestão' ELSE 'Equipe Técnica' END,
    (v_role = 'tecnico')
  )
  ON CONFLICT (email) DO UPDATE
  SET user_id = EXCLUDED.user_id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 7. RPC: get_my_profile (returns current authenticated user's profile + role, auto-healing if needed)
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS TABLE (
  id UUID,
  user_id UUID,
  email TEXT,
  nome TEXT,
  categoria TEXT,
  cobrar_diario BOOLEAN,
  role public.app_role
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_role public.app_role;
  v_pending_role public.app_role;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  SELECT lower(trim(u.email)) INTO v_email
  FROM auth.users u
  WHERE u.id = v_uid;

  SELECT ur.role INTO v_role
  FROM public.user_roles ur
  WHERE ur.user_id = v_uid
  LIMIT 1;

  IF v_role IS NULL THEN
    IF v_email = 'j_rsilva@hotmail.com' THEN
      v_role := 'gerencial';
    ELSE
      SELECT pr.role INTO v_pending_role
      FROM public.pending_roles pr
      WHERE pr.email = v_email;
      v_role := COALESCE(v_pending_role, 'tecnico');
    END IF;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_uid, v_role)
    ON CONFLICT (user_id, role) DO NOTHING;

    DELETE FROM public.pending_roles WHERE pending_roles.email = v_email;
  END IF;

  INSERT INTO public.profissionais (user_id, email, nome, categoria, cobrar_diario)
  VALUES (
    v_uid,
    v_email,
    split_part(v_email, '@', 1),
    CASE WHEN v_role = 'gerencial' THEN 'Gestão' ELSE 'Equipe Técnica' END,
    (v_role = 'tecnico')
  )
  ON CONFLICT (email) DO UPDATE
  SET user_id = COALESCE(public.profissionais.user_id, EXCLUDED.user_id);

  RETURN QUERY
  SELECT
    p.id,
    p.user_id,
    p.email,
    p.nome,
    p.categoria,
    p.cobrar_diario,
    v_role AS role
  FROM public.profissionais p
  WHERE p.user_id = v_uid OR p.email = v_email
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_profile() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated, service_role;

-- 8. RPC: list_profissionais_with_roles (ADM and Gerencial only)
CREATE OR REPLACE FUNCTION public.list_profissionais_with_roles()
RETURNS TABLE (
  id UUID,
  user_id UUID,
  email TEXT,
  nome TEXT,
  categoria TEXT,
  cobrar_diario BOOLEAN,
  role public.app_role
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'adm') OR public.has_role(auth.uid(), 'gerencial')) THEN
    RAISE EXCEPTION 'Sem permissão para listar profissionais';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.user_id,
    p.email,
    p.nome,
    p.categoria,
    p.cobrar_diario,
    COALESCE(ur.role, pr.role, 'tecnico'::public.app_role) AS role
  FROM public.profissionais p
  LEFT JOIN public.user_roles ur ON ur.user_id = p.user_id
  LEFT JOIN public.pending_roles pr ON pr.email = p.email
  ORDER BY p.nome ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_profissionais_with_roles() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.list_profissionais_with_roles() TO authenticated, service_role;

-- 9. RPC: upsert_profissional (ADM and Gerencial, with Gerencial-only guard)
CREATE OR REPLACE FUNCTION public.upsert_profissional(
  p_email TEXT,
  p_nome TEXT,
  p_categoria TEXT,
  p_role public.app_role,
  p_cobrar_diario BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_is_gerencial BOOLEAN := public.has_role(auth.uid(), 'gerencial');
  v_is_adm BOOLEAN := public.has_role(auth.uid(), 'adm');
  v_existing_uid UUID;
  v_existing_role public.app_role;
  v_final_role public.app_role := p_role;
BEGIN
  IF NOT (v_is_adm OR v_is_gerencial) THEN
    RAISE EXCEPTION 'Sem permissão para cadastrar profissionais';
  END IF;

  IF v_email = '' OR trim(p_nome) = '' OR trim(p_categoria) = '' THEN
    RAISE EXCEPTION 'Nome, categoria e e-mail são obrigatórios';
  END IF;

  IF v_final_role = 'gerencial' AND NOT v_is_gerencial THEN
    RAISE EXCEPTION 'Apenas perfil Gerencial pode atribuir nível Gerencial';
  END IF;

  SELECT prof.user_id INTO v_existing_uid
  FROM public.profissionais prof
  WHERE prof.email = v_email;

  IF v_existing_uid IS NULL THEN
    SELECT u.id INTO v_existing_uid
    FROM auth.users u
    WHERE lower(trim(u.email)) = v_email
    LIMIT 1;
  END IF;

  IF v_existing_uid IS NOT NULL THEN
    SELECT ur.role INTO v_existing_role
    FROM public.user_roles ur
    WHERE ur.user_id = v_existing_uid
    LIMIT 1;
  ELSE
    SELECT pr.role INTO v_existing_role
    FROM public.pending_roles pr
    WHERE pr.email = v_email;
  END IF;

  IF v_existing_role = 'gerencial' AND NOT v_is_gerencial THEN
    RAISE EXCEPTION 'Apenas perfil Gerencial pode alterar um usuário Gerencial';
  END IF;

  INSERT INTO public.profissionais (user_id, email, nome, categoria, cobrar_diario)
  VALUES (v_existing_uid, v_email, trim(p_nome), trim(p_categoria), p_cobrar_diario)
  ON CONFLICT (email) DO UPDATE
  SET
    user_id = COALESCE(EXCLUDED.user_id, public.profissionais.user_id),
    nome = EXCLUDED.nome,
    categoria = EXCLUDED.categoria,
    cobrar_diario = EXCLUDED.cobrar_diario;

  IF v_existing_uid IS NOT NULL THEN
    DELETE FROM public.user_roles WHERE user_id = v_existing_uid;
    INSERT INTO public.user_roles (user_id, role) VALUES (v_existing_uid, v_final_role);
    DELETE FROM public.pending_roles WHERE email = v_email;
  ELSE
    INSERT INTO public.pending_roles (email, role, updated_at)
    VALUES (v_email, v_final_role, now())
    ON CONFLICT (email) DO UPDATE
    SET role = EXCLUDED.role, updated_at = now();
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_profissional(TEXT, TEXT, TEXT, public.app_role, BOOLEAN) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.upsert_profissional(TEXT, TEXT, TEXT, public.app_role, BOOLEAN) TO authenticated, service_role;

-- 10. RPC: update_profissional_role (ADM and Gerencial, with Gerencial-only guard)
CREATE OR REPLACE FUNCTION public.update_profissional_role(
  p_email TEXT,
  p_role public.app_role
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_is_gerencial BOOLEAN := public.has_role(auth.uid(), 'gerencial');
  v_is_adm BOOLEAN := public.has_role(auth.uid(), 'adm');
  v_existing_uid UUID;
  v_existing_role public.app_role;
BEGIN
  IF NOT (v_is_adm OR v_is_gerencial) THEN
    RAISE EXCEPTION 'Sem permissão para alterar perfis';
  END IF;

  IF p_role = 'gerencial' AND NOT v_is_gerencial THEN
    RAISE EXCEPTION 'Apenas perfil Gerencial pode atribuir nível Gerencial';
  END IF;

  SELECT prof.user_id INTO v_existing_uid
  FROM public.profissionais prof
  WHERE prof.email = v_email;

  IF v_existing_uid IS NOT NULL THEN
    SELECT ur.role INTO v_existing_role
    FROM public.user_roles ur
    WHERE ur.user_id = v_existing_uid
    LIMIT 1;
  ELSE
    SELECT pr.role INTO v_existing_role
    FROM public.pending_roles pr
    WHERE pr.email = v_email;
  END IF;

  IF v_existing_role = 'gerencial' AND NOT v_is_gerencial THEN
    RAISE EXCEPTION 'Apenas perfil Gerencial pode alterar um usuário Gerencial';
  END IF;

  IF v_existing_uid IS NOT NULL THEN
    DELETE FROM public.user_roles WHERE user_id = v_existing_uid;
    INSERT INTO public.user_roles (user_id, role) VALUES (v_existing_uid, p_role);
    DELETE FROM public.pending_roles WHERE email = v_email;
  ELSE
    INSERT INTO public.pending_roles (email, role, updated_at)
    VALUES (v_email, p_role, now())
    ON CONFLICT (email) DO UPDATE
    SET role = EXCLUDED.role, updated_at = now();
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.update_profissional_role(TEXT, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.update_profissional_role(TEXT, public.app_role) TO authenticated, service_role;