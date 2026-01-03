/**
 * ENDPOINT DE TESTING - Solo disponible en desarrollo
 * Elimina un usuario por ID (solo SuperAdmin)
 */
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import User from "@/lib/models/User";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isDevelopment, isTestMode } from "@/lib/config";

export async function DELETE(request: NextRequest) {
  // Solo disponible en desarrollo o test mode
  if (!isDevelopment && !isTestMode) {
    return NextResponse.json(
      { error: "Este endpoint solo está disponible en modo desarrollo" },
      { status: 403 }
    );
  }

  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user || !isSuperAdmin(user)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("id");

    if (!userId) {
      return NextResponse.json(
        { error: "ID de usuario requerido" },
        { status: 400 }
      );
    }

    const userToDelete = await User.findById(userId);
    if (!userToDelete) {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 }
      );
    }

    // No permitir eliminar SuperAdmin
    if (userToDelete.role === "superadmin") {
      return NextResponse.json(
        { error: "No se puede eliminar un SuperAdmin" },
        { status: 403 }
      );
    }

    await User.findByIdAndDelete(userId);

    return NextResponse.json({
      success: true,
      message: "Usuario eliminado",
      deletedUser: {
        email: userToDelete.email,
        role: userToDelete.role,
      },
    });
  } catch (error) {
    console.error("Error eliminando usuario:", error);
    return NextResponse.json(
      { error: "Error interno del servidor", details: String(error) },
      { status: 500 }
    );
  }
}


