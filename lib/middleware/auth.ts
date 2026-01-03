import { NextRequest } from "next/server";
import { verifyToken, JWTPayload } from "../utils/auth";
import { UserRole } from "../types";

export interface AuthRequest extends NextRequest {
  user?: JWTPayload;
}

/**
 * Middleware para verificar autenticación
 */
export function getAuthUser(request: NextRequest): JWTPayload | null {
  const token = request.cookies.get("xalenge-token")?.value;

  if (!token) {
    return null;
  }

  return verifyToken(token);
}

/**
 * Verifica que el usuario tenga uno de los roles permitidos
 */
export function hasRole(user: JWTPayload | null, allowedRoles: UserRole[]): boolean {
  if (!user || !user.role) return false;
  return allowedRoles.includes(user.role);
}

/**
 * Verifica si es SuperAdmin
 */
export function isSuperAdmin(user: JWTPayload | null): boolean {
  return user?.role === "superadmin";
}

/**
 * Verifica si es OrgAdmin
 * NOTA: Esta función verifica el role en el JWT, pero el rol real se determina
 * por la relación Organizacion.orgAdmin. Usar isOrgAdminDeOrganizacion() para verificación contextual.
 * @deprecated Usar funciones contextuales en auth-contextual.ts
 */
export function isOrgAdmin(user: JWTPayload | null): boolean {
  // Mantenemos por compatibilidad, pero siempre retorna false
  // porque los roles ahora son contextuales
  return false;
}

/**
 * Verifica si es TeamAdmin
 * NOTA: Esta función verifica el role en el JWT, pero el rol real se determina
 * por la relación Xalenge.teamAdmins. Usar isTeamAdminDeXalenge() para verificación contextual.
 * @deprecated Usar funciones contextuales en auth-contextual.ts
 */
export function isTeamAdmin(user: JWTPayload | null): boolean {
  // Mantenemos por compatibilidad, pero siempre retorna false
  // porque los roles ahora son contextuales
  return false;
}

/**
 * Verifica si es TeamMember
 * NOTA: Esta función verifica el role en el JWT, pero el rol real se determina
 * por la relación TeamMember. Usar isTeamMemberDeXalenge() para verificación contextual.
 * @deprecated Usar funciones contextuales en auth-contextual.ts
 */
export function isTeamMember(user: JWTPayload | null): boolean {
  // Mantenemos por compatibilidad, pero siempre retorna false
  // porque los roles ahora son contextuales
  return false;
}


