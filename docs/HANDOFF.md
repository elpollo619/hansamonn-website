# Handoff: hansamonn.ch (3 de diciembre de 2026)

## Estado (verificado el 3.12.2026, 16:45)
- Repositorio: https://github.com/elpollo619/hansamonn-website
- **Producción**: `main` @ `8934cbd`, Vercel, https://www.hansamonn.ch. Se publicaron hoy:
  - la web nueva: [PR #1](https://github.com/elpollo619/hansamonn-website/pull/1), despliegue `dpl_rYM5JrNewkbm4cSnqua4Z1ZKrkzY`;
  - las correcciones de seguridad: [PR #2](https://github.com/elpollo619/hansamonn-website/pull/2), despliegue `dpl_GicayNE1ojPyrZ9nprkUGJpZdCFs`.
  - Volver a la web antigua: en Vercel, «Instant Rollback» a `dpl_2PnzjiawDo5tmVoJtUE9ctrS9LAy` (commit `fc6a9ec`).
- Rama de trabajo: `claude/awesome-ritchie-aht2pq`, igual que `main` más este archivo.
- **Supabase**:
  - Proyecto `teioztcidolgyqlwzlrb` («hansamonn-vermietung», eu-west-1), plan Free; se pausa tras una semana sin uso. Se reactivó hoy.
  - `supabase/migrations/004_staff_accounts.sql` se ejecutó hoy. Se comprobó con el linter de Supabase: existen las reglas «staff all» y se quitaron las de escritura pública.

## Dónde está lo que se hizo
- **Traducciones** (DE principal, luego FR, IT, EN, PT, ES):
  - `tr('texto alemán')` en los componentes;
  - traducciones en `src/i18n/texts/<idioma>.json`;
  - lo que falta: `npm run i18n`;
  - funcionamiento: `src/i18n/index.jsx`, `scripts/i18n-texts.cjs`.
- **Inicio de sesión del panel** `/admin`, con cuentas de Supabase y rol en `app_metadata.role` = `admin` o `staff`:
  - `src/data/staffAuth.js`
  - `src/context/AdminAuthContext.jsx`
  - `src/components/admin/UsersTab.jsx` (explica cómo añadir personas y genera la orden SQL)
- **Base de datos y archivos**: `supabase/migrations/004_staff_accounts.sql`. Crea el almacenamiento privado `bewerbungen` para documentos de solicitudes; `MietanfrageForm.jsx` sube allí y `MietanfragenTab.jsx` abre los documentos con enlaces de 5 minutos.
- **Funciones de Supabase**, código nuevo en el repo, **sin desplegar todavía**:
  - `supabase/functions/send-email/index.ts`: los visitantes solo escriben a la oficina, más una confirmación fija; el resto exige una cuenta del panel.
  - `supabase/functions/ical-proxy/index.ts`: solo calendarios de Airbnb o el guardado en el secreto `CASA_RETO_ICAL_URL`.
- **Cabeceras de seguridad**: `vercel.json`. Blog limpiado con DOMPurify: `src/pages/BlogPostPage.jsx`.
- **Vista previa en enlaces, preload y redirecciones**: `scripts/prerender-head.js`, `scripts/capture-meta.cjs`, `scripts/route-meta.json`, `vercel.json`.

## Próximo paso concreto
Crear las cuentas del panel: hoy **nadie puede entrar en /admin**.
1. Supabase → Authentication → Users → «Add user» → «Create new user».
   - Escribir e-mail y contraseña: **la contraseña la escribe Cris**.
   - Marcar «Auto Confirm User».
2. SQL editor (https://supabase.com/dashboard/project/teioztcidolgyqlwzlrb/sql/new):
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
   where email in ('correo@ejemplo.ch');
   ```
   Usar `"staff"` en lugar de `"admin"` para quien no deba poder borrar.
3. **Listo cuando** la persona puede iniciar sesión en https://www.hansamonn.ch/admin.

## Pendiente (por prioridad)
1. **Desplegar `send-email` e `ical-proxy`.**
   - Opción A, desde el panel: Supabase → Edge Functions → abrir la función → pegar el código del repo → Deploy.
   - Opción B, desde un checkout del repo:
     ```
     npx supabase login
     npx supabase functions deploy send-email --project-ref teioztcidolgyqlwzlrb
     ```
     y lo mismo con `ical-proxy`.
   - Secretos necesarios, en Edge Functions → Secrets:
     - `RESEND_API_KEY`
     - `FROM_EMAIL`, con un dominio verificado en Resend
     - `NOTIFICATION_EMAIL` = `office@reto-amonn.ch`
   - No se sabe si `send-email` ya existe en Supabase: comprobarlo primero.
   - **Listo cuando** la lista de funciones muestra la fecha de hoy y un envío de prueba del formulario de contacto llega a la oficina. Probarlo solo con datos de prueba y avisando a la oficina.
2. **Enlace del calendario de Airbnb de la Casa Reto**: el enlace actual con su clave está en el código público.
   - En Airbnb, si se puede, generar un enlace de exportación nuevo y guardarlo como secreto `CASA_RETO_ICAL_URL` en Supabase.
   - Después, un agente de código debe:
     - quitar el enlace de `src/data/rentalData.js`, `src/data/propertiesStore.js` y `src/data/settingsStore.js`;
     - hacer que la web pida `{ property: 'casa-reto' }` en lugar de la URL. Usos: `src/hooks/useAvailability.js`, `src/hooks/useNextFree.js` y `src/components/assistant/AssistantPanel.jsx`.
   - El enlace nuevo **no** va en el código ni en este archivo.
3. Valorar el plan Pro de Supabase, para que no se vuelva a pausar y se pierdan solicitudes.
4. Documentos de solicitudes antiguos: siguen en el almacenamiento público `bewerber-dokumente`. Moverlos o borrarlos desde Supabase → Storage cuando la oficina ya no los necesite.
5. Opcional:
   - revisión legal de privacidad, condiciones y cancelación;
   - revisión de las traducciones FR e IT por alguien nativo;
   - protección antispam en los formularios;
   - `react-router` v7 (2 avisos de `npm audit` que no afectan a esta web).

## Necesita a Cris
- Escribir las contraseñas de las cuentas del panel.
- Iniciar sesión en Airbnb.
- Abrir una cuenta de Resend con su clave API y el dominio del remitente.
- Decidir si contrata el plan Pro de Supabase.

## Gotchas de esta sesión
- Desde la sesión en la nube no se llega a `*.supabase.co`, y el acceso a la base de datos por MCP lo bloquea el clasificador. Los cambios en Supabase los hace Cris en el panel, o un agente con Computer use en su PC.
- Publicar en producción equivale a fusionar en `main`, y requiere el OK explícito de Cris.
- Después de cambiar títulos, textos de páginas, proyectos o equipo: `npm run build && npm run meta:capture && npm run build`.
