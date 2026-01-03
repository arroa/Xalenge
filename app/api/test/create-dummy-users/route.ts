/**
 * ENDPOINT DE TESTING - Solo disponible en desarrollo
 * Crea usuarios dummy para testing
 */
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import User from "@/lib/models/User";
import Organizacion from "@/lib/models/Organizacion";
import Xalenge from "@/lib/models/Xalenge";
import TeamMember from "@/lib/models/TeamMember";
import Comportamiento from "@/lib/models/Comportamiento";
import { isDevelopment, isTestMode } from "@/lib/config";

export async function POST(request: NextRequest) {
  // Solo disponible en desarrollo o test mode
  if (!isDevelopment && !isTestMode) {
    return NextResponse.json(
      { error: "Este endpoint solo está disponible en modo desarrollo" },
      { status: 403 }
    );
  }

  try {
    await connectDB();

    // Crear SuperAdmin si no existe
    const superAdminEmail = process.env.SUPERADMIN_EMAIL || "superadmin@test.com";
    let superAdmin = await User.findOne({ email: superAdminEmail });
    if (!superAdmin) {
      superAdmin = await User.create({
        email: superAdminEmail,
        nombre: "Super Admin",
        role: "superadmin",
      });
    }

    // Crear OrgAdmin
    const orgAdminEmail = "orgadmin@test.com";
    let orgAdmin = await User.findOne({ email: orgAdminEmail });
    if (!orgAdmin) {
      orgAdmin = await User.create({
        email: orgAdminEmail,
        nombre: "Org Admin",
        role: "orgadmin",
      });
    }

    // Crear Organización
    let organizacion = await Organizacion.findOne({ orgAdmin: orgAdmin._id });
    if (!organizacion) {
      organizacion = await Organizacion.create({
        nombre: "Organización Test",
        orgAdmin: orgAdmin._id,
        colorPalette: {
          primary: "#3B82F6",
          secondary: "#8B5CF6",
          accent: "#10B981",
        },
        visibilityMode: "ModoIntra",
      });
      // orgAdmin ya no necesita organizaciones - el rol se determina por Organizacion.orgAdmin
    }

    // Crear Comportamientos
    const comportamientos = [];
    const compsData = [
      { nombre: "Trabajo en Equipo", descripcion: "Colaboración efectiva" },
      { nombre: "Liderazgo", descripcion: "Guía y motivación" },
      { nombre: "Innovación", descripcion: "Ideas creativas" },
    ];

    for (const compData of compsData) {
      let comp = await Comportamiento.findOne({
        organizacion: organizacion._id,
        nombre: compData.nombre,
      });
      if (!comp) {
        comp = await Comportamiento.create({
          organizacion: organizacion._id,
          ...compData,
          iconoUrl: "https://via.placeholder.com/200",
          status: "Creado",
        });
      }
      comportamientos.push(comp);
    }

    // Crear TeamAdmin
    const teamAdminEmail = "teamadmin@test.com";
    let teamAdmin = await User.findOne({ email: teamAdminEmail });
    if (!teamAdmin) {
      teamAdmin = await User.create({
        email: teamAdminEmail,
        nombre: "Team Admin",
        role: "teamadmin",
      });
    }

    // Crear Xalenge
    let xalenge = await Xalenge.findOne({ organizacion: organizacion._id });
    if (!xalenge) {
      xalenge = await Xalenge.create({
        nombre: "Xalenge Test",
        organizacion: organizacion._id,
        teamAdmins: [teamAdmin._id],
        comportamientos: comportamientos.map((c) => c._id),
      });
    }

    // Crear TeamMembers
    const teamMembersData = [
      { email: "member1@test.com", nombre: "Team Member 1" },
      { email: "member2@test.com", nombre: "Team Member 2" },
      { email: "member3@test.com", nombre: "Team Member 3" },
    ];

    const createdMembers = [];
    for (const memberData of teamMembersData) {
      let member = await TeamMember.findOne({
        email: memberData.email,
        xalenge: xalenge._id,
      });
      if (!member) {
        member = await TeamMember.create({
          ...memberData,
          xalenge: xalenge._id,
          supervisorEmail: "supervisor@test.com",
          supervisorNombre: "Supervisor Test",
          status: "Invitado",
          invitadoAt: new Date(),
        });
      }
      createdMembers.push(member);
    }

    return NextResponse.json({
      success: true,
      message: "Usuarios dummy creados",
      users: {
        superAdmin: {
          email: superAdmin.email,
          role: superAdmin.role,
        },
        orgAdmin: {
          email: orgAdmin.email,
          role: orgAdmin.role,
        },
        teamAdmin: {
          email: teamAdmin.email,
          role: teamAdmin.role,
        },
        teamMembers: createdMembers.map((m) => ({
          email: m.email,
          nombre: m.nombre,
        })),
      },
      organizacion: {
        id: organizacion._id,
        nombre: organizacion.nombre,
      },
      xalenge: {
        id: xalenge._id,
        nombre: xalenge.nombre,
      },
    });
  } catch (error) {
    console.error("Error creando usuarios dummy:", error);
    return NextResponse.json(
      { error: "Error interno del servidor", details: String(error) },
      { status: 500 }
    );
  }
}

