# Guía de Testing - Xalenge

## 🧪 Modos de Testing

### ⭐ Opción 1: OTP Fijo (Recomendado - Más Seguro)

En modo `TEST_MODE`, el sistema usa un **OTP fijo predefinido** para todos los emails. Esto permite:
- ✅ Probar con múltiples emails sin exponer OTPs en respuestas
- ✅ Testing automatizado más rápido (no necesitas obtener el OTP)
- ✅ Más seguro: los OTPs nunca se exponen en respuestas de la API

**Configuración:**
```env
TEST_MODE=true
TEST_OTP_CODE=123456  # OTP fijo (puedes cambiarlo)
```

**Uso:**
1. Solicita OTP normalmente: `POST /api/auth/request-otp` con cualquier email
2. Usa siempre el mismo código: `123456` (o el que configuraste en `TEST_OTP_CODE`)
3. El sistema no envía emails en modo test (más rápido)

**Ejemplo con Playwright:**
```typescript
// Solicitar OTP
await page.fill('input[type="email"]', 'user@test.com');
await page.click('button:has-text("Solicitar")');

// Usar OTP fijo directamente
await page.fill('input[type="text"]', '123456');
await page.click('button:has-text("Verificar")');
```

### Opción 2: Endpoint de Testing para Obtener OTP

Endpoint especial para obtener el OTP sin necesidad de email:

```bash
GET /api/test/get-otp?email=user@test.com
```

**Respuesta:**
```json
{
  "email": "user@test.com",
  "code": "123456",
  "expiresAt": "2024-01-01T12:05:00.000Z"
}
```

**Solo disponible en desarrollo/test mode**

### Opción 3: Crear Usuarios Dummy Automáticamente

Endpoint para crear todos los usuarios de prueba de una vez:

```bash
POST /api/test/create-dummy-users
```

**Crea:**
- SuperAdmin: `superadmin@test.com` (o el de SUPERADMIN_EMAIL)
- OrgAdmin: `orgadmin@test.com`
- TeamAdmin: `teamadmin@test.com`
- TeamMembers: `member1@test.com`, `member2@test.com`, `member3@test.com`
- Organización: "Organización Test"
- Xalenge: "Xalenge Test"
- 3 Comportamientos de ejemplo

**Solo disponible en desarrollo/test mode**

## 🎭 Ejemplo de Flujo con Playwright

```typescript
import { test, expect } from '@playwright/test';

test('Login como SuperAdmin', async ({ page }) => {
  // 1. Ir a login
  await page.goto('http://localhost:3000/auth/login');

  // 2. Solicitar OTP
  await page.fill('input[type="email"]', 'superadmin@test.com');
  await page.click('button:has-text("Solicitar Clave de Acceso")');

  // 3. Obtener OTP del endpoint de testing
  const response = await fetch('http://localhost:3000/api/test/get-otp?email=superadmin@test.com');
  const { code } = await response.json();

  // 4. Ingresar OTP
  await page.fill('input[type="text"]', code);
  await page.click('button:has-text("Verificar Código")');

  // 5. Verificar que entró al dashboard
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.locator('text=SuperAdmin')).toBeVisible();
});

test('Crear Organización', async ({ page }) => {
  // Asumiendo que ya estás logueado como SuperAdmin
  await page.goto('http://localhost:3000/dashboard');
  
  await page.click('a:has-text("Nueva Organización")');
  await page.fill('input[name="nombre"]', 'Mi Organización Test');
  await page.fill('input[name="orgAdminEmail"]', 'newadmin@test.com');
  await page.click('button:has-text("Crear Organización")');
  
  await expect(page).toHaveURL(/\/dashboard\/organizaciones/);
});
```

## 🔧 Configuración para Testing

Agrega a tu `.env.local`:

```env
# Activar modo test (usa OTP fijo, no envía emails)
TEST_MODE=true
TEST_OTP_CODE=123456  # OTP fijo para todos los emails (opcional, por defecto es 123456)

# O usa el modo desarrollo normal (envía emails reales)
NODE_ENV=development
```

**Nota importante:** 
- Con `TEST_MODE=true`: Usa OTP fijo, **NO envía emails**, más rápido para testing
- Con `NODE_ENV=development` (sin TEST_MODE): Envía emails reales, OTPs aleatorios

## 📝 Script de Setup para Testing

Crea un script que prepare todo:

```bash
# setup-test.sh
#!/bin/bash

# Crear usuarios dummy
curl -X POST http://localhost:3000/api/test/create-dummy-users

echo "✅ Usuarios dummy creados"
echo ""
echo "Usuarios disponibles:"
echo "  - SuperAdmin: superadmin@test.com"
echo "  - OrgAdmin: orgadmin@test.com"
echo "  - TeamAdmin: teamadmin@test.com"
echo "  - TeamMembers: member1@test.com, member2@test.com, member3@test.com"
```

## ⚠️ Seguridad

- Los endpoints de testing **solo funcionan en desarrollo/test mode**
- En producción, estos endpoints retornan 403
- **NUNCA uses `TEST_MODE=true` en producción** - permitiría login con OTP fijo
- Los OTPs **NUNCA se exponen en respuestas de la API** (solo en consola del servidor en desarrollo)
- Con `TEST_MODE=true`, los emails **NO se envían** (ahorra recursos y es más rápido)

## 🤖 Prueba Automatizada Completa (Sin Playwright)

**La forma más rápida de probar todo:**

```bash
# Asegúrate de que el servidor esté corriendo
npm run dev

# En otra terminal, ejecuta:
npm run test:all
```

Este script automatizado:
- ✅ Verifica que el servidor esté corriendo
- ✅ Crea usuarios dummy
- ✅ Prueba login de todos los roles
- ✅ Crea Organización → Comportamiento → Xalenge → TeamMember
- ✅ Prueba invitación de TeamMember
- ✅ Crea y modera destaques
- ✅ Obtiene estadísticas
- ✅ Muestra un resumen completo

**Ideal para verificar que todo funciona después de cambios en el código.**

## 🎯 Flujo Recomendado para Playwright

1. **Setup inicial** (una vez):
   ```typescript
   await fetch('http://localhost:3000/api/test/create-dummy-users', { method: 'POST' });
   ```

2. **En cada test de login** (con TEST_MODE=true):
   ```typescript
   // Solicitar OTP
   await page.fill('input[type="email"]', 'user@test.com');
   await page.click('button:has-text("Solicitar")');
   
   // Usar OTP fijo directamente (más rápido y seguro)
   const testOtp = process.env.TEST_OTP_CODE || '123456';
   await page.fill('input[type="text"]', testOtp);
   await page.click('button:has-text("Verificar")');
   ```
   
   **Alternativa** (sin TEST_MODE, usando endpoint):
   ```typescript
   // Obtener OTP del endpoint de testing
   const { code } = await fetch(`http://localhost:3000/api/test/get-otp?email=user@test.com`).then(r => r.json());
   await page.fill('input[type="text"]', code);
   ```

3. **Continuar con el test** normalmente

## 🚀 Alternativa: Bypass Auth (Solo Desarrollo Local)

Si quieres saltarte completamente la autenticación en desarrollo local:

```env
BYPASS_AUTH=true
NODE_ENV=development
```

**Nota:** Esto requiere modificar el middleware de autenticación. No recomendado para tests automatizados, mejor usar los endpoints de testing.

