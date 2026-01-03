import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Organizacion from "@/lib/models/Organizacion";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * GET /api/organizaciones/[id]
 * Obtiene una organización específica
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
    const organizacion = await Organizacion.findById(id).populate(
      "orgAdmin",
      "nombre email"
    );

    if (!organizacion) {
      return NextResponse.json(
        { error: "Organización no encontrada" },
        { status: 404 }
      );
    }

    // Verificar permisos: SuperAdmin o OrgAdmin de esta organización
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, id);
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    return NextResponse.json({ organizacion });
  } catch (error) {
    console.error("Error obteniendo organización:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/organizaciones/[id]
 * Actualiza una organización (OrgAdmin o SuperAdmin)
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
    const organizacion = await Organizacion.findById(id);

    if (!organizacion) {
      return NextResponse.json(
        { error: "Organización no encontrada" },
        { status: 404 }
      );
    }

    // Verificar permisos: SuperAdmin o OrgAdmin de esta organización
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, id);
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const { nombre, colorPalette, visibilityMode, orgAdminEmail } = await request.json();

    if (nombre) organizacion.nombre = nombre;
    if (colorPalette) organizacion.colorPalette = colorPalette;
    if (visibilityMode) organizacion.visibilityMode = visibilityMode;

    // SuperAdmin puede cambiar el OrgAdmin
    if (isSuperAdmin(user) && orgAdminEmail) {
      const User = (await import("@/lib/models/User")).default;
      let orgAdminUser = await User.findOne({ email: orgAdminEmail.toLowerCase() });

      if (!orgAdminUser) {
        // Crear nuevo usuario sin role (el rol se determina por estar en organizacion.orgAdmin)
        orgAdminUser = await User.create({
          email: orgAdminEmail.toLowerCase(),
          nombre: orgAdminEmail.split("@")[0], // Nombre por defecto del email
          // No asignar role - el rol se determina por relaciones
        });
      }
      // No cambiar role del usuario existente - el rol se determina por estar en organizacion.orgAdmin

      organizacion.orgAdmin = orgAdminUser._id;
    }

    await organizacion.save();

    const organizacionPopulated = await Organizacion.findById(
      organizacion._id
    ).populate("orgAdmin", "nombre email");

    return NextResponse.json({ organizacion: organizacionPopulated });
  } catch (error) {
    console.error("Error actualizando organización:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/organizaciones/[id]
 * Elimina una organización (solo SuperAdmin)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user || !isSuperAdmin(user)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const organizacion = await Organizacion.findById(id);
    if (!organizacion) {
      return NextResponse.json(
        { error: "Organización no encontrada" },
        { status: 404 }
      );
    }

    // Eliminar físicamente (cascada manual)
    // Primero eliminar Xalenges asociados
    const Xalenge = (await import("@/lib/models/Xalenge")).default;
    const xalenges = await Xalenge.find({ organizacion: organizacion._id });
    
    for (const xalenge of xalenges) {
      // Eliminar TeamMembers del Xalenge
      const TeamMember = (await import("@/lib/models/TeamMember")).default;
      await TeamMember.deleteMany({ xalenge: xalenge._id });
      
      // Eliminar Destaques del Xalenge
      const Destaque = (await import("@/lib/models/Destaque")).default;
      await Destaque.deleteMany({ xalenge: xalenge._id });
      
      // Eliminar Xalenge
      await Xalenge.findByIdAndDelete(xalenge._id);
    }

    // Eliminar Comportamientos
    const Comportamiento = (await import("@/lib/models/Comportamiento")).default;
    await Comportamiento.deleteMany({ organizacion: organizacion._id });

    // Eliminar organización
    await Organizacion.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Organización eliminada permanentemente",
    });
  } catch (error) {
    console.error("Error eliminando organización:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

