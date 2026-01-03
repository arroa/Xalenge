# Resumen de Pruebas Automatizadas

## ¿Qué prueba el script `test-all.js`?

El script automatizado prueba **todo el flujo completo** de la aplicación:

### 1. ✅ Verificación del Servidor
- Verifica que el servidor esté corriendo y respondiendo

### 2. ✅ Creación de Usuarios Dummy
- Crea SuperAdmin, OrgAdmin, TeamAdmin y TeamMembers de prueba
- Si ya existen, los reutiliza

### 3. ✅ Autenticación (Login)
- Prueba login como SuperAdmin
- Prueba login como OrgAdmin  
- Prueba login como TeamAdmin
- Prueba login como TeamMember

### 4. ✅ Gestión de Organizaciones (SuperAdmin)
- Crea una nueva organización
- Asigna un OrgAdmin
- Configura paleta de colores
- Configura modo de visibilidad

### 5. ✅ Gestión de Comportamientos (OrgAdmin)
- Crea un comportamiento nuevo
- Asigna icono (placeholder)
- Verifica que se guarda correctamente

### 6. ✅ Gestión de Xalenges (OrgAdmin)
- Crea un nuevo Xalenge
- Hereda comportamientos de la organización
- Asigna TeamAdmins

### 7. ✅ Gestión de TeamMembers (OrgAdmin/TeamAdmin)
- Crea un nuevo TeamMember
- Configura supervisor
- Invita al TeamMember (envía email)

### 8. ✅ Sistema de Destaques (TeamMember)
- Crea un destaque nuevo
- Selecciona comportamientos
- Escribe descripción
- Verifica que se crea en estado "Propuesto"

### 9. ✅ Moderación de Destaques (TeamAdmin)
- Aproba un destaque
- Verifica que cambia a estado "Aprobado"
- Verifica que se envían notificaciones

### 10. ✅ Estadísticas (SuperAdmin)
- Obtiene estadísticas globales
- Verifica conteos de organizaciones, Xalenges, miembros y destaques

## Flujo Completo Probado

```
SuperAdmin
  └─> Crea Organización
       └─> Crea Comportamiento
            └─> OrgAdmin
                 └─> Crea Xalenge
                      └─> Crea TeamMember
                           └─> Invita TeamMember
                                └─> TeamMember
                                     └─> Crea Destaque
                                          └─> TeamAdmin
                                               └─> Aprueba Destaque
                                                    └─> SuperAdmin
                                                         └─> Ve Estadísticas
```

## Si el script se detiene

El script ahora muestra:
- ✅ Qué está probando en cada paso
- ⚠️  Errores si algo falla (con detalles)
- 📊 Resumen final de lo que funcionó

Si se detiene en algún punto, revisa:
1. Los mensajes de error en rojo
2. El status code de la respuesta
3. Los detalles del error en JSON

## Ejecutar

```bash
npm run test:all
```


