import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import TeamMember from "@/lib/models/TeamMember";
import Xalenge from "@/lib/models/Xalenge";
import Organizacion from "@/lib/models/Organizacion";
import User from "@/lib/models/User";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isTeamAdminDeXalenge, isOrgAdminDeOrganizacion } from "@/lib/middleware/auth-contextual";

/**
 * PATCH /api/team-members/[id]
 * Edita un TeamMember (TeamAdmin, OrgAdmin o SuperAdmin)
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
    const teamMember = await TeamMember.findById(id).populate("xalenge");
    if (!teamMember) {
      return NextResponse.json(
        { error: "TeamMember no encontrado" },
        { status: 404 }
      );
    }

    const xalenge = teamMember.xalenge as any;
    if (!xalenge) {
      return NextResponse.json(
        { error: "Xalenge asociado no encontrado" },
        { status: 404 }
      );
    }

    const organizacion = await Organizacion.findById(xalenge.organizacion);

    // Verificar permisos: SuperAdmin, OrgAdmin de la organización, o TeamAdmin del Xalenge
    const esTeamAdmin = await isTeamAdminDeXalenge(user.userId, xalenge._id.toString());
    const esOrgAdmin = organizacion ? await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString()) : false;
    const isAuthorized = isSuperAdmin(user) || esTeamAdmin || esOrgAdmin;

    if (!isAuthorized) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const { email, nombre, supervisorEmail, supervisorNombre } = await request.json();

    // Validar campos requeridos
    if (!email || !nombre || !supervisorEmail || !supervisorNombre) {
      return NextResponse.json(
        { error: "Todos los campos son requeridos" },
        { status: 400 }
      );
    }

    // Verificar que el email no esté duplicado (si cambió)
    if (email.toLowerCase() !== teamMember.email.toLowerCase()) {
      const existing = await TeamMember.findOne({
        email: email.toLowerCase(),
        xalenge: xalenge._id,
        _id: { $ne: id },
      });

      if (existing) {
        return NextResponse.json(
          { error: "Este email ya está en uso en este Xalenge" },
          { status: 400 }
        );
      }
    }

    // Crear o actualizar User para el TeamMember
    const emailChanged = email.toLowerCase() !== teamMember.email.toLowerCase();
    
    if (emailChanged) {
      // Si cambió el email, buscar User con el email antiguo
      const oldUser = await User.findOne({ email: teamMember.email.toLowerCase() });
      if (oldUser) {
        // Verificar si ya existe un User con el nuevo email
        const existingNewUser = await User.findOne({ email: email.toLowerCase() });
        if (existingNewUser) {
          // Si ya existe un User con el nuevo email, actualizar sus datos
          existingNewUser.nombre = nombre;
          await existingNewUser.save();
        } else {
          // Si no existe, actualizar el User antiguo con el nuevo email
          oldUser.email = email.toLowerCase();
          oldUser.nombre = nombre;
          await oldUser.save();
        }
      } else {
        // Si no existe User con el email antiguo, crear uno nuevo
        await User.create({
          email: email.toLowerCase(),
          nombre,
        });
      }
    } else {
      // Si no cambió el email, solo actualizar el nombre si cambió
      let user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        // Si no existe User, crear uno nuevo
        await User.create({
          email: email.toLowerCase(),
          nombre,
        });
      } else {
        // Si existe, actualizar nombre si cambió
        if (user.nombre !== nombre) {
          user.nombre = nombre;
          await user.save();
        }
      }
    }

    // Actualizar TeamMember
    teamMember.email = email.toLowerCase();
    teamMember.nombre = nombre;
    teamMember.supervisorEmail = supervisorEmail.toLowerCase();
    teamMember.supervisorNombre = supervisorNombre;
    await teamMember.save();

    return NextResponse.json({
      success: true,
      teamMember,
    });
  } catch (error) {
    console.error("Error editando TeamMember:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/team-members/[id]
 * Elimina un TeamMember (TeamAdmin, OrgAdmin o SuperAdmin)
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
    const teamMember = await TeamMember.findById(id).populate("xalenge");
    if (!teamMember) {
      return NextResponse.json(
        { error: "TeamMember no encontrado" },
        { status: 404 }
      );
    }

    const xalenge = teamMember.xalenge as any;
    if (!xalenge) {
      return NextResponse.json(
        { error: "Xalenge asociado no encontrado" },
        { status: 404 }
      );
    }

    const organizacion = await Organizacion.findById(xalenge.organizacion);

    // Verificar permisos: SuperAdmin, OrgAdmin de la organización, o TeamAdmin del Xalenge
    const esTeamAdmin = await isTeamAdminDeXalenge(user.userId, xalenge._id.toString());
    const esOrgAdmin = organizacion ? await isOrgAdminDeOrganizacion(user.userId, organizacion._id.toString()) : false;
    const isAuthorized = isSuperAdmin(user) || esTeamAdmin || esOrgAdmin;

    if (!isAuthorized) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Eliminar Destaques asociados (donde es destacadoPor o destacadoA)
    const Destaque = (await import("@/lib/models/Destaque")).default;
    await Destaque.deleteMany({
      $or: [
        { destacadoPor: teamMember._id },
        { destacadoA: teamMember._id },
      ],
    });

    // Guardar el email del TeamMember antes de eliminarlo
    const teamMemberEmail = teamMember.email.toLowerCase();

    // Eliminar TeamMember
    await TeamMember.findByIdAndDelete(id);

    // Verificar si debemos eliminar el User asociado
    // Solo eliminamos el User si NO tiene otras relaciones activas
    const userDoc = await User.findOne({ email: teamMemberEmail });
    if (userDoc) {
      // Verificar si el User tiene otros roles o relaciones
      const userId = userDoc._id.toString();
      
      // 1. Verificar si es SuperAdmin
      const isSuperAdminUser = userDoc.role === "superadmin";
      
      // 2. Verificar si es OrgAdmin de alguna organización
      const organizacionesComoOrgAdmin = await Organizacion.find({
        orgAdmin: userId,
      });
      const esOrgAdminEnAlguna = organizacionesComoOrgAdmin.length > 0;
      
      // 3. Verificar si es TeamAdmin de algún Xalenge
      const xalengesComoTeamAdmin = await Xalenge.find({
        teamAdmins: userId,
      });
      const esTeamAdminEnAlguno = xalengesComoTeamAdmin.length > 0;
      
      // 4. Verificar si es TeamMember de otros Xalenges
      // (Ya eliminamos el TeamMember actual, así que buscamos si hay otros)
      const otrosTeamMembers = await TeamMember.find({
        email: teamMemberEmail,
      });
      const esTeamMemberEnOtros = otrosTeamMembers.length > 0;
      
      // Solo eliminar el User si NO tiene ninguna otra relación
      if (
        !isSuperAdminUser &&
        !esOrgAdminEnAlguna &&
        !esTeamAdminEnAlguno &&
        !esTeamMemberEnOtros
      ) {
        await User.findByIdAndDelete(userDoc._id);
      }
    }

    return NextResponse.json({
      success: true,
      message: "TeamMember eliminado permanentemente",
    });
  } catch (error) {
    console.error("Error eliminando TeamMember:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

