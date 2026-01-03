import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Organizacion from "@/lib/models/Organizacion";
import User from "@/lib/models/User";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";

/**
 * GET /api/organizaciones
 * Lista todas las organizaciones (SuperAdmin)
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user || !isSuperAdmin(user)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const organizaciones = await Organizacion.find()
      .populate("orgAdmin", "nombre email")
      .sort({ createdAt: -1 });

    return NextResponse.json({ organizaciones });
  } catch (error) {
    console.error("Error listando organizaciones:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/organizaciones
 * Crea una nueva organización (SuperAdmin)
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user || !isSuperAdmin(user)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { nombre, orgAdminEmail } = await request.json();

    if (!nombre || !orgAdminEmail) {
      return NextResponse.json(
        { error: "Nombre y email del OrgAdmin son requeridos" },
        { status: 400 }
      );
    }

    // Buscar o crear usuario (el rol de OrgAdmin se determina por estar en Organizacion.orgAdmin)
    let orgAdmin = await User.findOne({ email: orgAdminEmail.toLowerCase() });
    if (!orgAdmin) {
      // Crear nuevo usuario sin role (el rol se determina por estar en organizacion.orgAdmin)
      orgAdmin = await User.create({
        email: orgAdminEmail.toLowerCase(),
        nombre: orgAdminEmail.split("@")[0], // Nombre temporal
        // No asignar role - el rol se determina por relaciones
      });
    }
    // No cambiar role del usuario existente - el rol se determina por estar en organizacion.orgAdmin

    // Crear organización con valores por defecto
    // El OrgAdmin podrá configurar la paleta de colores y el modo de visibilidad después
    const organizacion = await Organizacion.create({
      nombre,
      orgAdmin: orgAdmin._id,
      colorPalette: {
        primary: "#3B82F6",
        secondary: "#8B5CF6",
        accent: "#10B981",
      },
      visibilityMode: "ModoIntra",
    });

    // No necesitamos actualizar organizaciones en el User
    // El rol de OrgAdmin se determina por Organizacion.orgAdmin, no por User.organizaciones

    const organizacionPopulated = await Organizacion.findById(
      organizacion._id
    ).populate("orgAdmin", "nombre email");

    return NextResponse.json(
      { organizacion: organizacionPopulated },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creando organización:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


