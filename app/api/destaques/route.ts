import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Destaque from "@/lib/models/Destaque";
import TeamMember from "@/lib/models/TeamMember";
import Xalenge from "@/lib/models/Xalenge";
import User from "@/lib/models/User";
import { EmailService } from "@/lib/services/EmailService";
import { getAuthUser } from "@/lib/middleware/auth";

/**
 * GET /api/destaques?xalengeId=xxx&status=xxx
 * Lista destaques según visibilidad y permisos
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
    const destacadoA = searchParams.get("destacadoA");
    const destacadoPor = searchParams.get("destacadoPor");

    const filter: any = {};
    if (xalengeId) filter.xalenge = xalengeId;
    if (status) filter.status = status;
    if (destacadoA) filter.destacadoA = destacadoA;
    if (destacadoPor) filter.destacadoPor = destacadoPor;

    // TODO: Aplicar lógica de visibilidad según modo de la organización
    // Por ahora, mostramos todos los destaques del Xalenge

    const destaques = await Destaque.find(filter)
      .populate("destacadoPor", "nombre email")
      .populate("destacadoA", "nombre email")
      .populate("comportamientos", "nombre descripcion iconoUrl")
      .populate("xalenge", "nombre")
      .sort({ createdAt: -1 });

    return NextResponse.json({ destaques });
  } catch (error) {
    console.error("Error listando destaques:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/destaques
 * Crea un nuevo destaque (TeamMember)
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { xalengeId, destacadoAId, comportamientos, descripcion } =
      await request.json();

    if (!xalengeId || !destacadoAId || !comportamientos || !descripcion) {
      return NextResponse.json(
        { error: "Todos los campos son requeridos" },
        { status: 400 }
      );
    }

    if (!Array.isArray(comportamientos) || comportamientos.length === 0) {
      return NextResponse.json(
        { error: "Debes seleccionar al menos un comportamiento" },
        { status: 400 }
      );
    }

    if (comportamientos.length > 5) {
      return NextResponse.json(
        { error: "Máximo 5 comportamientos" },
        { status: 400 }
      );
    }

    // Verificar que el TeamMember existe y está en estado Invitado
    // Buscar el User para obtener su email
    const userDoc = await User.findById(user.userId);
    if (!userDoc) {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 }
      );
    }

    // Buscar el TeamMember por email (no por _id, porque user.userId es el ID del User, no del TeamMember)
    const teamMemberDestacadoPor = await TeamMember.findOne({
      email: userDoc.email.toLowerCase(),
      xalenge: xalengeId,
      status: "Invitado",
    });

    if (!teamMemberDestacadoPor) {
      return NextResponse.json(
        { error: "No eres un TeamMember activo de este Xalenge" },
        { status: 403 }
      );
    }

    // Verificar que el Xalenge existe y el TeamMember pertenece a él
    const xalenge = await Xalenge.findById(xalengeId);
    if (!xalenge) {
      return NextResponse.json(
        { error: "Xalenge no encontrado" },
        { status: 404 }
      );
    }

    if (teamMemberDestacadoPor.xalenge.toString() !== xalengeId) {
      return NextResponse.json(
        { error: "No perteneces a este Xalenge" },
        { status: 403 }
      );
    }

    // Verificar que el destacadoA existe y pertenece al mismo Xalenge
    const teamMemberDestacadoA = await TeamMember.findById(destacadoAId);
    if (!teamMemberDestacadoA) {
      return NextResponse.json(
        { error: "TeamMember a destacar no encontrado" },
        { status: 404 }
      );
    }

    if (teamMemberDestacadoA.xalenge.toString() !== xalengeId) {
      return NextResponse.json(
        { error: "El TeamMember no pertenece a este Xalenge" },
        { status: 400 }
      );
    }

    // Verificar que los comportamientos pertenecen al Xalenge
    const comportamientosXalenge = xalenge.comportamientos.map((c) =>
      c.toString()
    );
    const comportamientosValidos = comportamientos.every((c: string) =>
      comportamientosXalenge.includes(c)
    );

    if (!comportamientosValidos) {
      return NextResponse.json(
        { error: "Algunos comportamientos no son válidos para este Xalenge" },
        { status: 400 }
      );
    }

    // Crear destaque
    const destaque = await Destaque.create({
      xalenge: xalengeId,
      destacadoPor: teamMemberDestacadoPor._id,
      destacadoA: teamMemberDestacadoA._id,
      comportamientos,
      descripcion,
      status: "Propuesto",
    });

    // Notificar a TeamAdmins
    const teamAdmins = await User.find({
      _id: { $in: xalenge.teamAdmins },
    });
    const teamAdminEmails = teamAdmins.map((admin) => admin.email);

    if (teamAdminEmails.length > 0) {
      const emailService = new EmailService();
      await emailService.notifyDestaquePropuesto(
        teamAdminEmails,
        teamMemberDestacadoPor.nombre,
        teamMemberDestacadoA.nombre,
        xalenge.nombre
      );
    }

    const destaquePopulated = await Destaque.findById(destaque._id)
      .populate("destacadoPor", "nombre email")
      .populate("destacadoA", "nombre email")
      .populate("comportamientos", "nombre descripcion iconoUrl")
      .populate("xalenge", "nombre");

    return NextResponse.json({ destaque: destaquePopulated }, { status: 201 });
  } catch (error: any) {
    console.error("Error creando destaque:", error);
    console.error("Stack:", error.stack);
    return NextResponse.json(
      { 
        error: "Error interno del servidor",
        details: process.env.NODE_ENV === "development" ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

