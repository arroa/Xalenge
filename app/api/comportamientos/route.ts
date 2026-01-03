import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Comportamiento from "@/lib/models/Comportamiento";
import Organizacion from "@/lib/models/Organizacion";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * GET /api/comportamientos?organizacionId=xxx
 * Lista comportamientos de una organización
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const organizacionId = searchParams.get("organizacionId");
    const status = searchParams.get("status") || "Creado";

    if (!organizacionId) {
      return NextResponse.json(
        { error: "organizacionId es requerido" },
        { status: 400 }
      );
    }

    // Verificar que la organización existe y el usuario tiene acceso
    const organizacion = await Organizacion.findById(organizacionId);
    if (!organizacion) {
      return NextResponse.json(
        { error: "Organización no encontrada" },
        { status: 404 }
      );
    }

    // SuperAdmin y OrgAdmin pueden ver todos, otros roles solo los vigentes
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacionId);
    const filter: any = { organizacion: organizacionId };
    if (!isSuperAdmin(user) && (!esOrgAdmin || status !== "all")) {
      filter.status = status;
    }

    const comportamientos = await Comportamiento.find(filter).sort({
      createdAt: -1,
    });

    return NextResponse.json({ comportamientos });
  } catch (error) {
    console.error("Error listando comportamientos:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/comportamientos
 * Crea un nuevo comportamiento (OrgAdmin)
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { organizacionId, nombre, descripcion, iconoUrl } =
      await request.json();

    if (!organizacionId || !nombre || !descripcion || !iconoUrl) {
      return NextResponse.json(
        { error: "Todos los campos son requeridos" },
        { status: 400 }
      );
    }

    // Verificar que la organización existe
    const organizacion = await Organizacion.findById(organizacionId);
    if (!organizacion) {
      return NextResponse.json(
        { error: "Organización no encontrada" },
        { status: 404 }
      );
    }

    // SuperAdmin puede crear en cualquier organización
    // OrgAdmin solo puede crear en su propia organización
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacionId);
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Verificar límite de 5 comportamientos
    const count = await Comportamiento.countDocuments({
      organizacion: organizacionId,
      status: "Creado",
    });

    if (count >= 5) {
      return NextResponse.json(
        { error: "Máximo 5 comportamientos por organización" },
        { status: 400 }
      );
    }

    const comportamiento = await Comportamiento.create({
      organizacion: organizacionId,
      nombre,
      descripcion,
      iconoUrl,
      status: "Creado",
    });

    return NextResponse.json({ comportamiento }, { status: 201 });
  } catch (error) {
    console.error("Error creando comportamiento:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


