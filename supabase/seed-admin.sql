-- ============================================================
-- Grupo Zafiro · Registrar cuenta Admin autorizada en Supabase
-- ============================================================
-- Paso 1: Crea primero el usuario en:
--   Supabase Dashboard -> Authentication -> Users -> Add user
--   (Marca "Auto Confirm User" y usa el mismo correo de abajo).
--
-- Paso 2: Reemplaza 'tu-correo@dominio.com' con tu correo real
--   y ejecuta este script en el SQL Editor de Supabase.
--
-- Nota: Cuando ZAFIRO_SUPABASE_URL y ZAFIRO_SUPABASE_ANON_KEY
--   están configurados en Render, la contraseña se valida
--   directamente contra Supabase Auth (GoTrue).
-- ============================================================

INSERT INTO public.admin_users (username, email, password_hash, role, failed_attempts, locked_until)
VALUES (
    'admin',
    'tu-correo@dominio.com',
    '$2a$12$SupabaseAuthManagedPlaceholderHashDoNotUseDirectly000000',
    'ADMIN',
    0,
    NULL
)
ON CONFLICT (email) DO UPDATE
SET role = 'ADMIN',
    failed_attempts = 0,
    locked_until = NULL;
