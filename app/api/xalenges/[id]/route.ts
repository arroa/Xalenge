import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Xalenge from "@/lib/models/Xalenge";
import Organizacion from "@/lib/models/Organizacion";
import Comportamiento from "@/lib/models/Comportamiento";
import User from "@/lib/models/User";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * GET /api/xalenges/[id]
 * Obtiene un Xalenge específico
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
    const xalenge = await Xalenge.findById(id)
      .populate("teamAdmins", "nombre email")
      .populate("comportamientos", "nombre descripcion iconoUrl")
      .populate("organizacion", "nombre");

    if (!xalenge) {
      return NextResponse.json(
        { error: "Xalenge no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json({ xalenge });
  } catch (error) {
    console.error("Error obteniendo Xalenge:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/xalenges/[id]
 * Actualiza un Xalenge (OrgAdmin o SuperAdmin)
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
    const xalenge = await Xalenge.findById(id).populate("organizacion");
    if (!xalenge) {
      return NextResponse.json(
        { error: "Xalenge no encontrado" },
        { status: 404 }
      );
    }

    const organizacion = xalenge.organizacion as any;

    // Verificar permisos: SuperAdmin o OrgAdmin de la organización
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString());
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const { nombre, teamAdminEmails, teamAdminIds, comportamientoIds } =
      await request.json();

    // Actualizar nombre si se proporciona
    if (nombre !== undefined) {
      xalenge.nombre = nombre;
    }

    // Procesar TeamAdmins si se proporcionan
    if (teamAdminEmails && teamAdminEmails.length > 0) {
      const teamAdminUserIds: string[] = [];
      for (const email of teamAdminEmails) {
        let teamAdminUser = await User.findOne({ email: email.toLowerCase() });
        
        if (!teamAdminUser) {
          // Crear nuevo usuario sin role (el rol se determina por estar en xalenge.teamAdmins)
          teamAdminUser = await User.create({
            email: email.toLowerCase(),
            nombre: email.split("@")[0],
            // No asignar role - el rol se determina por relaciones
          });
        }
        // No cambiar role del usuario existente - el rol se determina por estar en xalenge.teamAdmins
        
        teamAdminUserIds.push(teamAdminUser._id.toString());
      }
      xalenge.teamAdmins = teamAdminUserIds;
    } else if (teamAdminIds && teamAdminIds.length > 0) {
      // Si se envían IDs directamente, usarlos
      xalenge.teamAdmins = teamAdminIds;
    }

    // Actualizar comportamientos si se proporcionan
    if (comportamientoIds !== undefined) {
      const organizacionId = organizacion._id.toString();
      const comportamientos = await Comportamiento.find({
        _id: { $in: comportamientoIds },
        organizacion: organizacionId,
        status: "Creado",
      });

      if (comportamientos.length !== comportamientoIds.length) {
        return NextResponse.json(
          { error: "Algunos comportamientos no son válidos o no están vigentes" },
          { status: 400 }
        );
      }

      xalenge.comportamientos = comportamientos.map((c) => c._id.toString());
    }

    await xalenge.save();

    const xalengePopulated = await Xalenge.findById(xalenge._id)
      .populate("teamAdmins", "nombre email")
      .populate("comportamientos", "nombre descripcion iconoUrl")
      .populate("organizacion", "nombre");

    return NextResponse.json({ xalenge: xalengePopulated });
  } catch (error) {
    console.error("Error actualizando Xalenge:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/xalenges/[id]
 * Elimina un Xalenge (OrgAdmin o SuperAdmin)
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
    const xalenge = await Xalenge.findById(id).populate("organizacion");
    if (!xalenge) {
      return NextResponse.json(
        { error: "Xalenge no encontrado" },
        { status: 404 }
      );
    }

    const organizacion = xalenge.organizacion as any;

    // Verificar permisos: SuperAdmin o OrgAdmin de la organización
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString());
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Eliminar TeamMembers asociados
    const TeamMember = (await import("@/lib/models/TeamMember")).default;
    await TeamMember.deleteMany({ xalenge: xalenge._id });

    // Eliminar Destaques asociados
    const Destaque = (await import("@/lib/models/Destaque")).default;
    await Destaque.deleteMany({ xalenge: xalenge._id });

    // Eliminar Xalenge
    await Xalenge.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Xalenge eliminado permanentemente",
    });
  } catch (error) {
    console.error("Error eliminando Xalenge:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

