# ¿Qué es `list-users`?

## 📋 Descripción

`list-users` es un **script de utilidad** que te permite ver **todos los usuarios y datos** de tu aplicación Xalenge desde la terminal, sin necesidad de abrir el navegador.

## 🎯 ¿Para qué sirve?

Te muestra:
- ✅ **Usuarios del sistema** (SuperAdmin, OrgAdmin, TeamAdmin) con sus emails y roles
- ✅ **TeamMembers** con su estado, Xalenge asignado y supervisor
- ✅ **Organizaciones** creadas
- ✅ **Xalenges** con sus TeamAdmins y comportamientos
- ✅ **Estadísticas globales** (totales)

## 🚀 Cómo usarlo

```bash
# Asegúrate de que el servidor esté corriendo
npm run dev

# En otra terminal, ejecuta:
npm run list-users
```

## 📊 Ejemplo de salida

```
👥 LISTANDO USUARIOS DE XALENGE
============================================================

🔐 Autenticando como SuperAdmin...
   ✅ Autenticado

📊 Obteniendo información...

📈 ESTADÍSTICAS GLOBALES:
   Organizaciones: 4
   Xalenges: 1
   Miembros: 3
   Destaques: 0

👤 USUARIOS DEL SISTEMA:
   1. Super Admin
      Email: la.carrasco@gmail.com
      Rol: superadmin
      ID: ...

   2. Org Admin
      Email: orgadmin@test.com
      Rol: orgadmin
      ID: ...

👥 TEAM MEMBERS:
   1. Test Member 1
      Email: testmember1@test.com
      Xalenge: Xalenge Test
      Estado: Invitado
      Supervisor: Supervisor Test
      ID: ...

🏢 ORGANIZACIONES:
   1. Organización Test
      OrgAdmin: orgadmin@test.com
      Modo: ModoIntra
      ID: ...
```

## 💡 ¿Cuándo usarlo?

- ✅ Ver rápidamente qué usuarios tienes
- ✅ Verificar que los usuarios dummy se crearon correctamente
- ✅ Revisar el estado de TeamMembers
- ✅ Ver qué organizaciones y Xalenges existen
- ✅ Debugging: verificar que todo está bien configurado

## 🔧 Notas

- Requiere que el servidor esté corriendo
- Se autentica automáticamente como SuperAdmin
- Solo muestra información, no modifica nada
- Es seguro: solo lee datos, no los cambia


