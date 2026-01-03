# Xalenge

Aplicación para valorar comportamientos destacados de compañeros de trabajo dentro de un proyecto.

## Stack Tecnológico

- **Framework**: Next.js 15.5.4 (App Router)
- **Base de datos**: MongoDB (local para desarrollo, Atlas para producción)
- **ODM**: Mongoose
- **Autenticación**: Sistema personalizado con JWT (OTP por email)
- **Email**: AWS SES
- **Imágenes**: Cloudinary
- **UI**: Tailwind CSS

## Variables de Entorno

Crea un archivo `.env.local` con:

```
# MongoDB
MONGODB_URI=mongodb://localhost:27017/Xalenge

# AWS SES
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
EMAIL_FROM=noreply@xalenge.com
EMAIL_FROM_NAME=Xalenge

# Cloudinary
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret

# JWT (Autenticación personalizada)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=tu_secret_super_seguro

# SuperAdmin
SUPERADMIN_EMAIL=tu_email@ejemplo.com

# Testing (opcional, solo para desarrollo)
TEST_MODE=true
TEST_OTP_CODE=123456  # OTP fijo para testing (solo funciona con TEST_MODE=true)
```

## Desarrollo

```bash
npm install
npm run dev
```

La aplicación estará disponible en http://localhost:3000

## Testing

Para testing automatizado con Playwright, ver [TESTING.md](./TESTING.md)

### Setup rápido para testing:

1. Instalar Playwright:
```bash
npm install -D @playwright/test
npx playwright install
```

2. Asegúrate de que el servidor esté corriendo en otra terminal:
```bash
npm run dev
```

3. Crear usuarios dummy (en otra terminal):
```bash
npm run test:setup
```

3. Ejecutar tests:
```bash
# Opción A: Prueba automatizada rápida (recomendado para verificar que todo funciona)
npm run test:all

# Opción B: Tests con Playwright (más detallados, requieren instalación)
npm install -D @playwright/test
npx playwright install
npm run test
# O en modo interactivo:
npm run test:ui
```

