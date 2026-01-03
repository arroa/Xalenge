import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import TeamMember from "@/lib/models/TeamMember";
import Xalenge from "@/lib/models/Xalenge";
import Organizacion from "@/lib/models/Organizacion";
import User from "@/lib/models/User";
import { EmailService } from "@/lib/services/EmailService";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isTeamAdminDeXalenge, isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * GET /api/team-members?xalengeId=xxx
 * Lista TeamMembers de un Xalenge
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const xalengeId = searchParams.get("xalengeId");
    const status = searchParams.get("status");

    if (!xalengeId) {
      return NextResponse.json(
        { error: "xalengeId es requerido" },
        { status: 400 }
      );
    }

    // Verificar que el Xalenge existe
    const xalenge = await Xalenge.findById(xalengeId);
    if (!xalenge) {
      return NextResponse.json(
        { error: "Xalenge no encontrado" },
        { status: 404 }
      );
    }

    // Verificar permisos
    // SuperAdmin, TeamAdmin, OrgAdmin pueden ver y gestionar
    // TeamMember puede ver la lista (solo lectura) para saber a quién destacar
    const organizacion = await Organizacion.findById(xalenge.organizacion);
    const esTeamAdmin = await isTeamAdminDeXalenge(user.userId, xalengeId);
    const esOrgAdmin = organizacion ? await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString()) : false;
    
    // Verificar si es TeamMember del Xalenge
    const User = (await import("@/lib/models/User")).default;
    const userDoc = await User.findById(user.userId);
    let esTeamMember = false;
    if (userDoc) {
      const teamMember = await TeamMember.findOne({
        email: userDoc.email.toLowerCase(),
        xalenge: xalengeId,
        status: "Invitado", // Solo miembros invitados pueden ver
      });
      esTeamMember = !!teamMember;
    }
    
    const isAuthorized = isSuperAdmin(user) || esTeamAdmin || esOrgAdmin || esTeamMember;

    if (!isAuthorized) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const filter: any = { xalenge: xalengeId };
    if (status) {
      filter.status = status;
    }

    const teamMembers = await TeamMember.find(filter).sort({ createdAt: -1 });

    return NextResponse.json({ teamMembers });
  } catch (error) {
    console.error("Error listando TeamMembers:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/team-members
 * Crea un TeamMember (TeamAdmin o OrgAdmin)
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { email, nombre, xalengeId, supervisorEmail, supervisorNombre } =
      await request.json();

    if (!email || !nombre || !xalengeId || !supervisorEmail || !supervisorNombre) {
      return NextResponse.json(
        { error: "Todos los campos son requeridos" },
        { status: 400 }
      );
    }

    // Verificar que el Xalenge existe
    const xalenge = await Xalenge.findById(xalengeId);
    if (!xalenge) {
      return NextResponse.json(
        { error: "Xalenge no encontrado" },
        { status: 404 }
      );
    }

    // Verificar permisos (SuperAdmin, TeamAdmin del Xalenge, o OrgAdmin de la organización)
    const Organizacion = require("@/lib/models/Organizacion").default;
    const organizacion = await Organizacion.findById(xalenge.organizacion);
    const esTeamAdmin = await isTeamAdminDeXalenge(user.userId, xalengeId);
    const esOrgAdmin = organizacion ? await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString()) : false;
    const isAuthorized = isSuperAdmin(user) || esTeamAdmin || esOrgAdmin;

    if (!isAuthorized) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Verificar que no existe ya
    const existing = await TeamMember.findOne({
      email: email.toLowerCase(),
      xalenge: xalengeId,
    });

    if (existing) {
      return NextResponse.json(
        { error: "Este TeamMember ya existe en este Xalenge" },
        { status: 400 }
      );
    }

    // Crear o obtener User para el TeamMember
    let userDoc = await User.findOne({ email: email.toLowerCase() });
    if (!userDoc) {
      userDoc = await User.create({
        email: email.toLowerCase(),
        nombre,
      });
    }

    // Crear TeamMember
    const teamMember = await TeamMember.create({
      email: email.toLowerCase(),
      nombre,
      xalenge: xalengeId,
      supervisorEmail: supervisorEmail.toLowerCase(),
      supervisorNombre,
      status: "Creado",
    });

    return NextResponse.json({ teamMember }, { status: 201 });
  } catch (error) {
    console.error("Error creando TeamMember:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


