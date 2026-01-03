/**
 * GET /api/users/list
 * Lista todos los usuarios del sistema (solo SuperAdmin)
 */
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import User from "@/lib/models/User";
import TeamMember from "@/lib/models/TeamMember";
import Organizacion from "@/lib/models/Organizacion";
import Xalenge from "@/lib/models/Xalenge";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    // Intentar obtener usuario de cookies primero
    let user = getAuthUser(request);
    
    // Si no hay usuario en cookies, intentar desde header Authorization
    if (!user) {
      const authHeader = request.headers.get("authorization");
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.substring(7);
        const { verifyToken } = await import("@/lib/utils/auth");
        user = verifyToken(token);
      }
    }

    if (!user || !isSuperAdmin(user)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    // Obtener todos los Users (no TeamMembers)
    const users = await User.find().sort({ createdAt: -1 });

    // Obtener todos los TeamMembers
    const teamMembers = await TeamMember.find()
      .populate("xalenge", "nombre")
      .sort({ createdAt: -1 });

    // Obtener organizaciones
    const organizaciones = await Organizacion.find()
      .populate("orgAdmin", "email nombre")
      .sort({ createdAt: -1 });

    // Obtener Xalenges
    const xalenges = await Xalenge.find()
      .populate("organizacion", "nombre")
      .populate("teamAdmins", "email nombre")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      users: users.map((u) => ({
        _id: u._id,
        email: u.email,
        nombre: u.nombre,
        role: u.role,
        createdAt: u.createdAt,
      })),
      teamMembers: teamMembers.map((tm) => ({
        _id: tm._id,
        email: tm.email,
        nombre: tm.nombre,
        xalenge: tm.xalenge,
        status: tm.status,
        supervisorEmail: tm.supervisorEmail,
        supervisorNombre: tm.supervisorNombre,
        createdAt: tm.createdAt,
      })),
      organizaciones: organizaciones.map((org) => ({
        _id: org._id,
        nombre: org.nombre,
        orgAdmin: org.orgAdmin,
        visibilityMode: org.visibilityMode,
        createdAt: org.createdAt,
      })),
      xalenges: xalenges.map((x) => ({
        _id: x._id,
        nombre: x.nombre,
        organizacion: x.organizacion,
        teamAdmins: x.teamAdmins,
        comportamientosCount: x.comportamientos?.length || 0,
        createdAt: x.createdAt,
      })),
    });
  } catch (error) {
    console.error("Error listando usuarios:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

