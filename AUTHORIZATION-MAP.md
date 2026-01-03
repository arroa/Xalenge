# Mapa de Autorizaciones - Xalenge

## Regla General
**SuperAdmin puede hacer TODO** - Tiene acceso completo a todas las funcionalidades del sistema.

## Endpoints por Rol

### 🔴 SuperAdmin
**Acceso completo a todo el sistema**

| Endpoint | Método | Acción |
|----------|--------|--------|
| `/api/organizaciones` | GET, POST | Listar y crear organizaciones |
| `/api/organizaciones/[id]` | GET, PATCH, DELETE | Ver, editar y eliminar cualquier organización |
| `/api/comportamientos` | GET, POST | Listar y crear comportamientos (debe permitir SuperAdmin) |
| `/api/comportamientos/[id]` | PATCH | Editar cualquier comportamiento (debe permitir SuperAdmin) |
| `/api/xalenges` | GET, POST | Listar y crear Xalenges (debe permitir SuperAdmin) |
| `/api/xalenges/[id]` | GET, DELETE | Ver y eliminar cualquier Xalenge |
| `/api/team-members` | GET, POST | Listar y crear TeamMembers |
| `/api/team-members/[id]` | DELETE | Eliminar cualquier TeamMember |
| `/api/destaques` | GET | Ver todos los destaques |
| `/api/destaques/[id]` | PATCH, DELETE | Moderar y eliminar cualquier destaque |
| `/api/stats` | GET | Ver estadísticas globales |
| `/api/users/list` | GET | Listar todos los usuarios |

### 🟡 OrgAdmin
**Gestiona su organización y sus recursos**

| Endpoint | Método | Acción | Restricción |
|----------|--------|--------|-------------|
| `/api/comportamientos` | GET, POST | Listar y crear comportamientos | Solo de su organización |
| `/api/comportamientos/[id]` | PATCH | Editar comportamientos | Solo de su organización |
| `/api/xalenges` | GET, POST | Listar y crear Xalenges | Solo de su organización |
| `/api/xalenges/[id]` | GET, DELETE | Ver y eliminar Xalenges | Solo de su organización |
| `/api/team-members` | GET, POST | Listar y crear TeamMembers | Solo de su organización |
| `/api/team-members/invitar` | POST | Invitar TeamMembers | Solo de su organización |
| `/api/team-members/[id]` | DELETE | Eliminar TeamMembers | Solo de su organización |
| `/api/stats` | GET | Ver estadísticas | Solo de su organización |

### 🟢 TeamAdmin
**Gestiona su Xalenge y TeamMembers**

| Endpoint | Método | Acción | Restricción |
|----------|--------|--------|-------------|
| `/api/team-members` | GET, POST | Listar y crear TeamMembers | Solo de sus Xalenges |
| `/api/team-members/invitar` | POST | Invitar TeamMembers | Solo de sus Xalenges |
| `/api/team-members/[id]` | DELETE | Eliminar TeamMembers | Solo de sus Xalenges |
| `/api/destaques` | GET | Ver destaques | Solo de sus Xalenges |
| `/api/destaques/[id]` | PATCH, DELETE | Moderar destaques | Solo de sus Xalenges |
| `/api/stats` | GET | Ver estadísticas | Solo de sus Xalenges |

### 🔵 TeamMember
**Puede destacar a otros TeamMembers**

| Endpoint | Método | Acción | Restricción |
|----------|--------|--------|-------------|
| `/api/destaques` | GET, POST | Ver y crear destaques | Solo de su Xalenge |
| `/api/stats` | GET | Ver estadísticas | Solo de su Xalenge |

## Problemas Identificados

### ❌ Endpoints que NO permiten SuperAdmin (deben corregirse):

1. **`/api/comportamientos` (POST)**
   - Actual: Solo `isOrgAdmin`
   - Debe: `isSuperAdmin || isOrgAdmin`

2. **`/api/comportamientos/[id]` (PATCH)**
   - Actual: Solo `isOrgAdmin`
   - Debe: `isSuperAdmin || isOrgAdmin`

3. **`/api/xalenges` (GET, POST)**
   - Actual: Solo `isOrgAdmin` con validación de pertenencia
   - Debe: `isSuperAdmin || (isOrgAdmin && pertenece)`

## Notas

- SuperAdmin puede hacer **cualquier acción** en **cualquier organización/Xalenge**
- OrgAdmin solo puede gestionar **su propia organización**
- TeamAdmin solo puede gestionar **sus Xalenges asignados**
- TeamMember solo puede **crear destaques** en su Xalenge

