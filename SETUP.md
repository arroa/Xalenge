# Guía de Configuración - Xalenge

## 1. Variables de Entorno

Copia este contenido en tu archivo `.env.local`:

```env
# MongoDB (Local para desarrollo)
MONGODB_URI=mongodb://localhost:27017/Xalenge

# AWS SES (Para envío de emails)
AWS_ACCESS_KEY_ID=tu_access_key_aqui
AWS_SECRET_ACCESS_KEY=tu_secret_key_aqui
AWS_REGION=us-east-1
EMAIL_FROM=noreply@xalenge.com
EMAIL_FROM_NAME=Xalenge

# Cloudinary (Para almacenar iconos de comportamientos)
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret

# JWT Secret (Genera uno seguro)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=genera_un_secret_super_seguro_aqui_minimo_32_caracteres

# SuperAdmin (Tu email para acceder como SuperAdmin)
SUPERADMIN_EMAIL=tu_email@ejemplo.com
```

## 2. Generar JWT Secret

Puedes generar un secret seguro ejecutando en Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

O usar cualquier generador de strings aleatorios (mínimo 32 caracteres).

## 3. Verificar MongoDB

Asegúrate de que MongoDB esté corriendo localmente:

```bash
# En Windows, verifica que el servicio esté corriendo
# O inicia MongoDB Compass
```

## 4. Configuración Mínima para Probar

**Para empezar a probar sin configurar todo:**

### Opción A: Solo MongoDB (sin emails ni imágenes)
```env
MONGODB_URI=mongodb://localhost:27017/Xalenge
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=cualquier_secret_de_32_caracteres_minimo
SUPERADMIN_EMAIL=tu_email@ejemplo.com
```

⚠️ **Nota**: Sin AWS SES configurado, no podrás recibir OTPs por email. Pero puedes probar la estructura.

### Opción B: Configuración Completa

1. **AWS SES**: 
   - Ve a AWS Console → SES
   - Crea credenciales IAM con permisos de SES
   - Verifica tu dominio/email (en sandbox solo emails verificados)

2. **Cloudinary**:
   - Crea cuenta en cloudinary.com
   - Obtén Cloud Name, API Key y API Secret del dashboard

## 5. Inicializar SuperAdmin

Una vez configurado, el SuperAdmin se crea automáticamente la primera vez que:
1. Ingresas con el email configurado en `SUPERADMIN_EMAIL`
2. Solicitas OTP (aunque no llegue el email, el usuario se crea)
3. Verificas el OTP

## 6. Próximos Pasos

1. ✅ Configurar `.env.local`
2. ✅ Verificar MongoDB corriendo
3. ⏭️ Instalar dependencias: `npm install` (ya hecho)
4. ⏭️ Iniciar servidor: `npm run dev`
5. ⏭️ Acceder a http://localhost:3000
6. ⏭️ Probar login como SuperAdmin

## Troubleshooting

- **Error de conexión a MongoDB**: Verifica que MongoDB esté corriendo
- **OTP no llega**: Verifica configuración de AWS SES
- **Error al subir imágenes**: Verifica configuración de Cloudinary


