import connectDB from "../db/mongoose";
import Organizacion from "../models/Organizacion";
import Xalenge from "../models/Xalenge";
import TeamMember from "../models/TeamMember";
import { JWTPayload } from "../utils/auth";

/**
 * Verifica si un usuario es OrgAdmin de una organización específica
 * Basado en la relación: Organizacion.orgAdmin === userId
 */
export async function isOrgAdminDeOrganizacion(
  userId: string,
  organizacionId: string
): Promise<boolean> {
  await connectDB();
  const organizacion = await Organizacion.findById(organizacionId);
  if (!organizacion) return false;
  return organizacion.orgAdmin.toString() === userId;
}

/**
 * Verifica si un usuario es TeamAdmin de un Xalenge específico
 * Basado en la relación: Xalenge.teamAdmins.includes(userId)
 */
export async function isTeamAdminDeXalenge(
  userId: string,
  xalengeId: string
): Promise<boolean> {
  await connectDB();
  const xalenge = await Xalenge.findById(xalengeId);
  if (!xalenge) return false;
  return xalenge.teamAdmins.some(
    (adminId) => adminId.toString() === userId
  );
}

/**
 * Verifica si un usuario es TeamMember de un Xalenge específico
 * Basado en la relación: TeamMember existe con xalenge y email del usuario
 */
export async function isTeamMemberDeXalenge(
  userId: string,
  xalengeId: string
): Promise<boolean> {
  await connectDB();
  // Necesitamos el email del usuario para buscar en TeamMember
  const User = (await import("../models/User")).default;
  const user = await User.findById(userId);
  if (!user) return false;
  
  const teamMember = await TeamMember.findOne({
    email: user.email.toLowerCase(),
    xalenge: xalengeId,
  });
  return !!teamMember;
}

/**
 * Verifica si un usuario tiene acceso a un Xalenge (como TeamAdmin o TeamMember)
 */
export async function tieneAccesoAXalenge(
  userId: string,
  xalengeId: string
): Promise<boolean> {
  const esTeamAdmin = await isTeamAdminDeXalenge(userId, xalengeId);
  const esTeamMember = await isTeamMemberDeXalenge(userId, xalengeId);
  return esTeamAdmin || esTeamMember;
}

/**
 * Obtiene todas las organizaciones donde el usuario es OrgAdmin
 */
export async function getOrganizacionesComoOrgAdmin(
  userId: string
): Promise<string[]> {
  await connectDB();
  const organizaciones = await Organizacion.find({
    orgAdmin: userId,
  });
  return organizaciones.map((org) => org._id.toString());
}

/**
 * Obtiene todos los Xalenges donde el usuario es TeamAdmin
 */
export async function getXalengesComoTeamAdmin(
  userId: string
): Promise<string[]> {
  await connectDB();
  const xalenges = await Xalenge.find({
    teamAdmins: userId,
  });
  return xalenges.map((x) => x._id.toString());
}

/**
 * Obtiene todos los Xalenges donde el usuario es TeamMember
 */
export async function getXalengesComoTeamMember(
  userId: string
): Promise<string[]> {
  await connectDB();
  const User = (await import("../models/User")).default;
  const user = await User.findById(userId);
  if (!user) return [];
  
  const teamMembers = await TeamMember.find({
    email: user.email.toLowerCase(),
  });
  return teamMembers.map((tm) => tm.xalenge.toString());
}

