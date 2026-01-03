import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import connectDB from "@/lib/db/mongoose";
import User from "@/lib/models/User";
import TeamMember from "@/lib/models/TeamMember";
import {
  getOrganizacionesComoOrgAdmin,
  getXalengesComoTeamAdmin,
  getXalengesComoTeamMember,
} from "@/lib/middleware/auth-contextual";

/**
 * GET /api/auth/me
 * Obtiene información del usuario autenticado
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Obtener datos del usuario
    // Primero intentar buscar en User
    let userDoc = await User.findById(user.userId);
    
    // Si no se encuentra en User, puede ser un TeamMember
    if (!userDoc) {
      const teamMember = await TeamMember.findById(user.userId);
      if (teamMember) {
        // Crear o obtener User para el TeamMember
        userDoc = await User.findOne({ email: teamMember.email.toLowerCase() });
        if (!userDoc) {
          // Crear User si no existe
          userDoc = await User.create({
            email: teamMember.email.toLowerCase(),
            nombre: teamMember.nombre,
          });
        }
      } else {
        return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
      }
    }

    // Determinar roles contextuales basados en relaciones
    const organizacionesComoOrgAdmin = await getOrganizacionesComoOrgAdmin(user.userId);
    const xalengesComoTeamAdmin = await getXalengesComoTeamAdmin(user.userId);
    const xalengesComoTeamMember = await getXalengesComoTeamMember(user.userId);

    // Construir datos del usuario
    let userData: any = {
      userId: user.userId,
      email: user.email,
      nombre: userDoc.nombre,
      isSuperAdmin: isSuperAdmin(user), // Solo SuperAdmin tiene role en el modelo
      rolesContextuales: {
        organizacionesComoOrgAdmin: organizacionesComoOrgAdmin,
        xalengesComoTeamAdmin: xalengesComoTeamAdmin,
        xalengesComoTeamMember: xalengesComoTeamMember,
      },
    };

    // Determinar homeUrl basado en roles contextuales
    if (isSuperAdmin(user)) {
      // SuperAdmin va al dashboard general
      userData.homeUrl = "/dashboard";
    } else if (organizacionesComoOrgAdmin.length > 0) {
      // OrgAdmin: si tiene una organización, ir a ella; si tiene múltiples, al dashboard
      if (organizacionesComoOrgAdmin.length === 1) {
        userData.organizacionId = organizacionesComoOrgAdmin[0];
        userData.homeUrl = `/dashboard/organizaciones/${organizacionesComoOrgAdmin[0]}`;
      } else {
        userData.homeUrl = "/dashboard";
      }
    } else if (xalengesComoTeamAdmin.length > 0) {
      // TeamAdmin: si tiene un Xalenge, ir a él; si tiene múltiples, al dashboard
      if (xalengesComoTeamAdmin.length === 1) {
        userData.xalengeId = xalengesComoTeamAdmin[0];
        userData.homeUrl = `/dashboard/xalenges/${xalengesComoTeamAdmin[0]}`;
      } else {
        userData.homeUrl = "/dashboard";
      }
    } else if (xalengesComoTeamMember.length > 0) {
      // TeamMember: ir al primer Xalenge donde es miembro
      userData.xalengeId = xalengesComoTeamMember[0];
      userData.homeUrl = `/dashboard/xalenges/${xalengesComoTeamMember[0]}`;
    } else {
      // Sin roles contextuales, ir al dashboard
      userData.homeUrl = "/dashboard";
    }

    return NextResponse.json({ user: userData });
  } catch (error) {
    console.error("Error obteniendo usuario:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


