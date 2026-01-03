import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Xalenge from "@/lib/models/Xalenge";
import Organizacion from "@/lib/models/Organizacion";
import Comportamiento from "@/lib/models/Comportamiento";
import User from "@/lib/models/User";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * GET /api/xalenges?organizacionId=xxx
 * Lista Xalenges de una organización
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

    if (!organizacionId) {
      return NextResponse.json(
        { error: "organizacionId es requerido" },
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

    // Verificar permisos: SuperAdmin puede ver todo, OrgAdmin solo su organización
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacionId);
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const xalenges = await Xalenge.find({ organizacion: organizacionId })
      .populate("teamAdmins", "nombre email")
      .populate("comportamientos", "nombre descripcion iconoUrl")
      .sort({ createdAt: -1 });

    return NextResponse.json({ xalenges });
  } catch (error) {
    console.error("Error listando Xalenges:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/xalenges
 * Crea un nuevo Xalenge (OrgAdmin)
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { nombre, organizacionId, teamAdminIds, teamAdminEmails, comportamientoIds } =
      await request.json();

    console.log("📥 Datos recibidos para crear Xalenge:");
    console.log("   - nombre:", nombre);
    console.log("   - organizacionId:", organizacionId);
    console.log("   - teamAdminEmails:", teamAdminEmails);
    console.log("   - teamAdminIds:", teamAdminIds);
    console.log("   - comportamientoIds:", comportamientoIds);

    if (!nombre || !organizacionId) {
      return NextResponse.json(
        { error: "Nombre y organizacionId son requeridos" },
        { status: 400 }
      );
    }

    // Verificar que la organización existe y pertenece al OrgAdmin
    const organizacion = await Organizacion.findById(organizacionId);
    if (!organizacion) {
      return NextResponse.json(
        { error: "Organización no encontrada" },
        { status: 404 }
      );
    }

    // SuperAdmin puede crear Xalenges en cualquier organización
    // OrgAdmin solo puede crear en su propia organización
    const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacionId);
    if (!isSuperAdmin(user) && !esOrgAdmin) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Verificar que la organización tenga al menos un comportamiento creado
    const comportamientosExistentes = await Comportamiento.countDocuments({
      organizacion: organizacionId,
      status: "Creado",
    });

    if (comportamientosExistentes === 0) {
      return NextResponse.json(
        { error: "La organización no tiene comportamientos creados. Debes crear al menos un comportamiento antes de crear un Xalenge." },
        { status: 400 }
      );
    }

    // Procesar TeamAdmins: crear o buscar usuarios por email
    let teamAdminUserIds: any[] = [];
    if (teamAdminEmails && Array.isArray(teamAdminEmails) && teamAdminEmails.length > 0) {
      console.log(`📧 Procesando ${teamAdminEmails.length} emails de TeamAdmins...`);
      // Si se envían emails, crear o buscar usuarios
      for (const email of teamAdminEmails) {
        const emailLower = email.trim().toLowerCase();
        if (!emailLower) {
          console.log(`⚠️ Email vacío encontrado, saltando...`);
          continue; // Saltar emails vacíos
        }
        
        console.log(`🔍 Buscando/creando usuario para: ${emailLower}`);
        let teamAdminUser = await User.findOne({ email: emailLower });
        
        if (!teamAdminUser) {
          // Crear nuevo usuario sin role (el rol se determina por estar en xalenge.teamAdmins)
          teamAdminUser = await User.create({
            email: emailLower,
            nombre: emailLower.split("@")[0], // Nombre temporal del email
            // No asignar role - el rol se determina por relaciones
          });
          console.log(`✅ Usuario creado: ${emailLower} (${teamAdminUser._id}) - será TeamAdmin por estar en xalenge.teamAdmins`);
        } else {
          // Usuario existente - no cambiar su role
          // El rol de TeamAdmin se determina por estar en xalenge.teamAdmins, no por User.role
          console.log(`✅ Usuario existente: ${emailLower} (${teamAdminUser._id}) - será TeamAdmin por estar en xalenge.teamAdmins`);
        }
        
        // Usar el ObjectId directamente, no convertirlo a string
        teamAdminUserIds.push(teamAdminUser._id);
      }
    } else if (teamAdminIds && Array.isArray(teamAdminIds) && teamAdminIds.length > 0) {
      console.log(`🆔 Procesando ${teamAdminIds.length} IDs de TeamAdmins...`);
      // Si se envían IDs directamente, convertirlos a ObjectId
      const mongoose = (await import("mongoose")).default;
      teamAdminUserIds = teamAdminIds.map((id: string) => new mongoose.Types.ObjectId(id));
    } else {
      console.log(`⚠️ No se proporcionaron TeamAdmins (emails o IDs)`);
    }
    
    console.log(`📋 TeamAdmins a asignar: ${teamAdminUserIds.length} usuarios`);
    if (teamAdminUserIds.length > 0) {
      console.log(`   IDs: ${teamAdminUserIds.map(id => id.toString()).join(", ")}`);
    }

    // Verificar que se haya seleccionado al menos un comportamiento
    if (!comportamientoIds || comportamientoIds.length === 0) {
      return NextResponse.json(
        { error: "Debes seleccionar al menos un comportamiento" },
        { status: 400 }
      );
    }

    // Verificar que los comportamientos existen y están vigentes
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

    const comportamientosHeredados = comportamientos.map((c) => c._id);

    // Crear Xalenge
    console.log(`🔨 Creando Xalenge: ${nombre}`);
    console.log(`   - Organización: ${organizacionId}`);
    console.log(`   - TeamAdmins: ${teamAdminUserIds.length} usuarios`);
    console.log(`   - Comportamientos: ${comportamientosHeredados.length} comportamientos`);
    
    const xalenge = await Xalenge.create({
      nombre,
      organizacion: organizacionId,
      teamAdmins: teamAdminUserIds,
      comportamientos: comportamientosHeredados,
    });
    
    console.log(`✅ Xalenge creado: ${xalenge._id}`);

    const xalengePopulated = await Xalenge.findById(xalenge._id)
      .populate("teamAdmins", "nombre email")
      .populate("comportamientos", "nombre descripcion iconoUrl");

    return NextResponse.json({ xalenge: xalengePopulated }, { status: 201 });
  } catch (error) {
    console.error("Error creando Xalenge:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


