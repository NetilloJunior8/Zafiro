# Grupo Zafiro · Plataforma Web Oficial (3 Sedes)

Aplicación web full-stack de **Grupo Zafiro** (Culiacán, Sinaloa — WhatsApp oficial **`+52 667 198 4514`**) que integra de forma inteligente las **3 sedes del grupo** con sus **logos originales**:

1. **Salón de Eventos Imperio Zafiro** (`@imperiozafiro`) — Av. Eclipse #3135, Col. Agustina Ramírez, C.P. 80028 · Área Refrigerada y Jardín (100–500 pers.).
2. **Salón de Eventos Campestre Zafiro** (`@campestrezafiro`) — Magisterio Nacional #3251, Col. Agustina Ramírez, C.P. 80028 · Palapa Entelada y Jardín (hasta 200 pers.).
3. **Piscina Zafiro** (`@piscinazafiro`) — Dentro del complejo Imperio Zafiro (Av. Eclipse #3135) · Alberca privada, terraza y salón refrigerado (30–120 pers., capacidad editable).

---

## Arquitectura

- **Frontend (`frontend/`)**: Angular 21 (standalone + Signals + SCSS), 4 temas dinámicos (`Los 3`, `Imperio`, `Campestre`, `Piscina`), optimizado para iOS Safari y dispositivos móviles.
- **Backend (`backend/`)**: Java 21 / Spring Boot 3.4.3, Spring Security 6, JWT (BCrypt 12), WAF de inspección de consultas/JSON, Proof-of-Work invisible SHA-256 + HMAC nonce + honeypot + rate limiting, y **subida segura de imágenes validada por bytes mágicos** (JPG/PNG/WebP, máx. 5 MB).
- **Base de datos y archivos**:
  - **Local inmediata**: SQLite en modo WAL (`backend/data/zafiro.db`) + almacenamiento local seguro (`backend/uploads/`).
  - **Producción Supabase**: PostgreSQL + Auth por correo + Storage (`zafiro-media`) + Row Level Security (RLS) listo en [`supabase/schema.sql`](./supabase/schema.sql). Compatible tanto con las llaves modernas de Supabase (`sb_publishable_...` / `sb_secret_...`) como con las llaves JWT heredadas.

---

## Acceso Administrativo Discreto

El panel no aparece en la barra de navegación pública ni en el menú móvil. Formas de entrar:
- URL directa: **`/acceso-privado`** (o `/admin`)
- Atajo de teclado en escritorio: **`Ctrl + Shift + Z`**
- Símbolo discreto **`◆`** en la esquina inferior derecha del pie de página.

**Credenciales locales iniciales (solo SQLite local; cámbialas en producción con variables de entorno):**
- Correo: `admin@grupozafiro.mx`
- Contraseña: `ZafiroAdmin2026!` (variable `ZAFIRO_ADMIN_PASSWORD`)

Desde el panel puedes:
- Editar **toda la información y foto principal de las 3 sedes** (pestaña *Salones*).
- **Subir fotos reales** desde tu dispositivo o arrastrándolas (pestaña *Galería* y *Salones*).
- Modificar **precios, apartados, capacidades y descripciones** de paquetes y extras.
- Administrar **fechas apartadas**, **cotizaciones**, **correos autorizados** y revisar el **registro de seguridad** en vivo.

---

## Despliegue en Producción (Supabase + Render + Vercel)

### 1. Cuenta Admin en Supabase
1. Ya ejecutado [`supabase/schema.sql`](./supabase/schema.sql), ve a **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
2. Ingresa tu correo y contraseña real y marca **Auto Confirm User**.
3. Abre [`supabase/seed-admin.sql`](./supabase/seed-admin.sql), reemplaza `'tu-correo@dominio.com'` con ese mismo correo y ejecútalo en el **SQL Editor**.

### 2. Backend Java en Render (`backend/`)
1. En Render selecciona **New → Web Service** (o **Blueprint** usando [`render.yaml`](./render.yaml)), conecta este repositorio y configura:
   - **Runtime**: Docker (`rootDir: backend`)
   - **Health Check Path**: `/api/v1/health`
2. Variables de entorno en Render:
   | Variable | Valor |
   | --- | --- |
   | `SPRING_PROFILES_ACTIVE` | `supabase` |
   | `ZAFIRO_SUPABASE_DB_URL` | `jdbc:postgresql://<HOST-SESSION-POOLER>:5432/postgres?sslmode=require` *(usa el Session Pooler IPv4 en Supabase → Connect)* |
   | `ZAFIRO_SUPABASE_DB_USER` | `postgres.<PROJECT-REF>` |
   | `ZAFIRO_SUPABASE_DB_PASSWORD` | Tu contraseña de base de datos Supabase |
   | `ZAFIRO_SUPABASE_URL` | `https://<PROJECT-REF>.supabase.co` |
   | `ZAFIRO_SUPABASE_ANON_KEY` | Tu **Publishable key** (`sb_publishable_...`) |
   | `ZAFIRO_SUPABASE_SERVICE_KEY` | Tu **Secret key** (`sb_secret_...`) |
   | `ZAFIRO_SUPABASE_BUCKET` | `zafiro-media` |
   | `ZAFIRO_CORS_ORIGINS` | `https://<tu-app>.vercel.app,https://*.vercel.app` |
   | `ZAFIRO_JWT_SECRET` | Cadena aleatoria segura (o generada por Render) |
   | `ZAFIRO_CHALLENGE_SECRET` | Cadena aleatoria segura (o generada por Render) |
   | `ZAFIRO_ADMIN_EMAIL` | Tu correo admin (opcional para auto-seed inicial) |
   | `ZAFIRO_ADMIN_PASSWORD` | Contraseña fuerte (opcional para auto-seed inicial) |

> **Nota de seguridad**: `sb_secret_...` nunca debe exponerse en Vercel ni en el frontend. El backend envía las llaves modernas exclusivamente en el header `apikey`.

### 3. Frontend Angular en Vercel (`frontend/`)
1. Si tu URL de Render es distinta a `https://zafiro-backend.onrender.com`, actualízala en [`frontend/vercel.json`](./frontend/vercel.json).
2. En Vercel importa el repositorio con:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Angular
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist/frontend/browser`
3. Despliega. Las llamadas `/api/*` se redirigen de forma transparente a tu backend en Render.

---

## Ejecución Local

```powershell
# Terminal 1 — Backend Java (:8080)
cd backend
mvn spring-boot:run

# Terminal 2 — Frontend Angular (:4200)
cd frontend
npm start
```
