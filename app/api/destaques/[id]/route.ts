import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Destaque from "@/lib/models/Destaque";
import Xalenge from "@/lib/models/Xalenge";
import TeamMember from "@/lib/models/TeamMember";
import User from "@/lib/models/User";
import { EmailService } from "@/lib/services/EmailService";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isTeamAdminDeXalenge, isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * GET /api/destaques/[id]
 * Obtiene un destaque específico
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const destaque = await Destaque.findById(id)
      .populate("destacadoPor", "nombre email")
      .populate("destacadoA", "nombre email")
      .populate("comportamientos", "nombre descripcion iconoUrl")
      .populate("xalenge", "nombre");

    if (!destaque) {
      return NextResponse.json(
        { error: "Destaque no encontrado" },
        { status: 404 }
      );
    }

    // TODO: Aplicar lógica de visibilidad

    return NextResponse.json({ destaque });
  } catch (error) {
    console.error("Error obteniendo destaque:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/destaques/[id]
 * Modera un destaque (TeamAdmin): Aprobar, Moderar, Anular
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const destaque = await Destaque.findById(id)
      .populate("xalenge")
      .populate("destacadoPor")
      .populate("destacadoA");

    if (!destaque) {
      return NextResponse.json(
        { error: "Destaque no encontrado" },
        { status: 404 }
      );
    }

    const xalenge = destaque.xalenge as any;
    const Organizacion = (await import("@/lib/models/Organizacion")).default;
    const organizacion = await Organizacion.findById(xalenge.organizacion);

    // Verificar permisos: SuperAdmin, OrgAdmin de la organización, o TeamAdmin del Xalenge
    const esTeamAdmin = await isTeamAdminDeXalenge(user.userId, xalenge._id.toString());
    const esOrgAdmin = organizacion ? await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString()) : false;
    const isAuthorized = isSuperAdmin(user) || esTeamAdmin || esOrgAdmin;

    if (!isAuthorized) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const { action, motivoModeracion } = await request.json();

    if (!["Aprobado", "Moderado", "Anulado"].includes(action)) {
      return NextResponse.json(
        { error: "Acción inválida" },
        { status: 400 }
      );
    }

    // Actualizar estado
    destaque.status = action;
    destaque.moderadoPor = user.userId as any;
    destaque.moderadoAt = new Date();
    if (motivoModeracion) {
      destaque.motivoModeracion = motivoModeracion;
    }

    await destaque.save();

    // Enviar notificaciones según acción
    const emailService = new EmailService();
    const destacadoPor = destaque.destacadoPor as any;
    const destacadoA = destaque.destacadoA as any;

    if (action === "Aprobado") {
      // Notificar a TeamMember y supervisor
      const teamMemberDestacadoPor = await TeamMember.findById(
        destacadoPor._id
      );
      if (teamMemberDestacadoPor) {
        await emailService.notifyDestaqueAprobado(
          teamMemberDestacadoPor.email,
          teamMemberDestacadoPor.supervisorEmail,
          destacadoPor.nombre,
          destacadoA.nombre,
          xalenge.nombre
        );
      }
    } else if (action === "Moderado") {
      // Notificar a TeamMember
      const teamMemberDestacadoPor = await TeamMember.findById(
        destacadoPor._id
      );
      if (teamMemberDestacadoPor) {
        await emailService.notifyDestaqueModerado(
          teamMemberDestacadoPor.email,
          motivoModeracion || "Tu destaque requiere edición",
          xalenge.nombre
        );
      }
    }
    // Anulado no envía email

    const destaquePopulated = await Destaque.findById(destaque._id)
      .populate("destacadoPor", "nombre email")
      .populate("destacadoA", "nombre email")
      .populate("comportamientos", "nombre descripcion iconoUrl")
      .populate("xalenge", "nombre")
      .populate("moderadoPor", "nombre email");

    return NextResponse.json({ destaque: destaquePopulated });
  } catch (error) {
    console.error("Error moderando destaque:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/destaques/[id]
 * Elimina físicamente un destaque (TeamAdmin, con confirmación)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const destaque = await Destaque.findById(id).populate("xalenge");

    if (!destaque) {
      return NextResponse.json(
        { error: "Destaque no encontrado" },
        { status: 404 }
      );
    }

    const xalenge = destaque.xalenge as any;
    const Organizacion = (await import("@/lib/models/Organizacion")).default;
    const organizacion = await Organizacion.findById(xalenge.organizacion);

    // Verificar permisos: SuperAdmin, OrgAdmin de la organización, o TeamAdmin del Xalenge
    const esTeamAdmin = await isTeamAdminDeXalenge(user.userId, xalenge._id.toString());
    const esOrgAdmin = organizacion ? await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString()) : false;
    const isAuthorized = isSuperAdmin(user) || esTeamAdmin || esOrgAdmin;

    if (!isAuthorized) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Eliminar físicamente
    await Destaque.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Destaque eliminado permanentemente",
    });
  } catch (error) {
    console.error("Error eliminando destaque:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


