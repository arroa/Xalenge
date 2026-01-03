import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Comportamiento from "@/lib/models/Comportamiento";
import Organizacion from "@/lib/models/Organizacion";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * PATCH /api/comportamientos/[id]
 * Actualiza un comportamiento (solo anular, no editar)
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
    const comportamiento = await Comportamiento.findById(id).populate(
      "organizacion"
    );

    if (!comportamiento) {
      return NextResponse.json(
        { error: "Comportamiento no encontrado" },
        { status: 404 }
      );
    }

    // SuperAdmin puede editar cualquier comportamiento
    // OrgAdmin solo puede editar comportamientos de su organización
    const organizacion = comportamiento.organizacion as any;
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString());
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const { nombre, descripcion, iconoUrl, status } = await request.json();

    // Actualizar campos si se proporcionan
    if (nombre !== undefined) {
      comportamiento.nombre = nombre;
    }
    if (descripcion !== undefined) {
      comportamiento.descripcion = descripcion;
    }
    if (iconoUrl !== undefined) {
      comportamiento.iconoUrl = iconoUrl;
    }
    if (status === "Anulado") {
      comportamiento.status = "Anulado";
    }

    await comportamiento.save();

    return NextResponse.json({ comportamiento });
  } catch (error) {
    console.error("Error actualizando comportamiento:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/comportamientos/[id]
 * Elimina un comportamiento (SuperAdmin o OrgAdmin)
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
    const comportamiento = await Comportamiento.findById(id).populate(
      "organizacion"
    );

    if (!comportamiento) {
      return NextResponse.json(
        { error: "Comportamiento no encontrado" },
        { status: 404 }
      );
    }

    // SuperAdmin puede eliminar cualquier comportamiento
    // OrgAdmin solo puede eliminar comportamientos de su organización
    const organizacion = comportamiento.organizacion as any;
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString());
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Verificar si hay Xalenges que usan este comportamiento
    const Xalenge = (await import("@/lib/models/Xalenge")).default;
    const xalengesConComportamiento = await Xalenge.find({
      comportamientos: id,
    });

    if (xalengesConComportamiento.length > 0) {
      return NextResponse.json(
        {
          error: "No se puede eliminar este comportamiento porque está siendo usado en uno o más Xalenges",
          xalenges: xalengesConComportamiento.map((x) => ({
            id: x._id,
            nombre: x.nombre,
          })),
        },
        { status: 400 }
      );
    }

    // Eliminar físicamente
    await Comportamiento.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Comportamiento eliminado permanentemente",
    });
  } catch (error) {
    console.error("Error eliminando comportamiento:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


