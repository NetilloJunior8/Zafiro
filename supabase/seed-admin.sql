-- ============================================================
-- Grupo Zafiro · Cuentas Admin autorizadas en Supabase
-- ============================================================
-- Nota: Al desplegar en Render, DataInitializer crea automáticamente
-- la cuenta de Jani (usuario: 'jani', correo: 'jani@grupozafiro.mx')
-- con rol ADMIN si aún no existe en public.admin_users.
--
-- Si deseas agregar otro correo adicional vía Supabase Auth:
-- 1. Créalo en Supabase Dashboard -> Authentication -> Users -> Add user
-- 2. Reemplaza 'tu-correo@dominio.com' abajo y ejecuta en SQL Editor.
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
