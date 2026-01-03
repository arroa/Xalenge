import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import TeamMember from "@/lib/models/TeamMember";
import Xalenge from "@/lib/models/Xalenge";
import Organizacion from "@/lib/models/Organizacion";
import { EmailService } from "@/lib/services/EmailService";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isTeamAdminDeXalenge, isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * POST /api/team-members/invitar
 * Invita a un TeamMember (cambia estado a Invitado y envía email)
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { teamMemberId } = await request.json();

    if (!teamMemberId) {
      return NextResponse.json(
        { error: "teamMemberId es requerido" },
        { status: 400 }
      );
    }

    const teamMember = await TeamMember.findById(teamMemberId).populate("xalenge");
    if (!teamMember) {
      return NextResponse.json(
        { error: "TeamMember no encontrado" },
        { status: 404 }
      );
    }

    const xalenge = teamMember.xalenge as any;

    // Verificar permisos
    const organizacion = await Organizacion.findById(xalenge.organizacion);
    if (!organizacion) {
      return NextResponse.json(
        { error: "Organización no encontrada" },
        { status: 404 }
      );
    }
    const esTeamAdmin = await isTeamAdminDeXalenge(user.userId, xalenge._id.toString());
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString());
    const isAuthorized = isSuperAdmin(user) || esTeamAdmin || esOrgAdmin;

    if (!isAuthorized) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Actualizar estado y enviar email
    teamMember.status = "Invitado";
    teamMember.invitadoAt = new Date();
    await teamMember.save();

    const emailService = new EmailService();
    const invitacionUrl = `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/auth/login`;
    await emailService.sendInvitation(
      teamMember.email,
      teamMember.nombre,
      xalenge.nombre,
      invitacionUrl
    );

    return NextResponse.json({
      success: true,
      message: "Invitación enviada",
      teamMember,
    });
  } catch (error) {
    console.error("Error invitando TeamMember:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


