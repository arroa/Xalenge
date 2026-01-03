import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/mongoose";
import Xalenge from "@/lib/models/Xalenge";
import TeamMember from "@/lib/models/TeamMember";
import Destaque from "@/lib/models/Destaque";
import Organizacion from "@/lib/models/Organizacion";
import { getAuthUser, isSuperAdmin } from "@/lib/middleware/auth";
import { isOrgAdminDeOrganizacion, isTeamAdminDeXalenge } from "@/lib/middleware/auth-contextual";

/**
 * GET /api/stats?xalengeId=xxx&organizacionId=xxx
 * Obtiene estadísticas según el rol del usuario
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const xalengeId = searchParams.get("xalengeId");
    const organizacionId = searchParams.get("organizacionId");

    // SuperAdmin: estadísticas globales o por organización
    if (isSuperAdmin(user)) {
      // Si se especifica organizacionId, devolver stats de esa organización
      if (organizacionId) {
        const xalenges = await Xalenge.find({ organizacion: organizacionId });
        const xalengeIds = xalenges.map((x) => x._id);

        const totalMiembros = await TeamMember.countDocuments({
          xalenge: { $in: xalengeIds },
        });
        const totalDestaques = await Destaque.countDocuments({
          xalenge: { $in: xalengeIds },
        });
        const totalXalenges = xalenges.length;

        return NextResponse.json({
          stats: {
            totalXalenges,
            totalMiembros,
            totalDestaques,
          },
        });
      }

      // Si no hay organizacionId, devolver stats globales
      const totalOrganizaciones = await Organizacion.countDocuments();
      const totalXalenges = await Xalenge.countDocuments();
      const totalMiembros = await TeamMember.countDocuments();
      const totalDestaques = await Destaque.countDocuments();

      return NextResponse.json({
        stats: {
          totalOrganizaciones,
          totalXalenges,
          totalMiembros,
          totalDestaques,
        },
      });
    }

    // OrgAdmin: estadísticas por organización
    if (organizacionId) {
      const organizacion = await Organizacion.findById(organizacionId);
      if (!organizacion) {
        return NextResponse.json(
          { error: "Organización no encontrada" },
          { status: 404 }
        );
      }
      const esOrgAdmin = await isOrgAdminDeOrganizacion(user.userId, organizacionId);
      if (!esOrgAdmin) {
        return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      }

      const xalenges = await Xalenge.find({ organizacion: organizacionId });
      const xalengeIds = xalenges.map((x) => x._id);

      const totalMiembros = await TeamMember.countDocuments({
        xalenge: { $in: xalengeIds },
      });
      const totalDestaques = await Destaque.countDocuments({
        xalenge: { $in: xalengeIds },
      });

      // Estadísticas por Xalenge
      const statsPorXalenge = await Promise.all(
        xalenges.map(async (xalenge) => {
          const miembros = await TeamMember.countDocuments({
            xalenge: xalenge._id,
          });
          const destaques = await Destaque.countDocuments({
            xalenge: xalenge._id,
          });
          const destaquesSemana = await Destaque.countDocuments({
            xalenge: xalenge._id,
            createdAt: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
          });
          const destaquesMes = await Destaque.countDocuments({
            xalenge: xalenge._id,
            createdAt: {
              $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
          });

          return {
            xalengeId: xalenge._id,
            xalengeNombre: xalenge.nombre,
            miembros,
            destaques,
            destaquesSemana,
            destaquesMes,
          };
        })
      );

      return NextResponse.json({
        stats: {
          totalXalenges: xalenges.length,
          totalMiembros,
          totalDestaques,
          porXalenge: statsPorXalenge,
        },
      });
    }

    // TeamAdmin: estadísticas del Xalenge
    if (xalengeId) {
      const xalenge = await Xalenge.findById(xalengeId);
      if (!xalenge) {
        return NextResponse.json(
          { error: "Xalenge no encontrado" },
          { status: 404 }
        );
      }

      const esTeamAdmin = await isTeamAdminDeXalenge(user.userId, xalengeId);
      if (!esTeamAdmin) {
        return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      }

      const totalMiembros = await TeamMember.countDocuments({
        xalenge: xalengeId,
        status: "Invitado",
      });
      const totalDestaques = await Destaque.countDocuments({
        xalenge: xalengeId,
      });
      const destaquesSemana = await Destaque.countDocuments({
        xalenge: xalengeId,
        createdAt: {
          $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      });
      const destaquesMes = await Destaque.countDocuments({
        xalenge: xalengeId,
        createdAt: {
          $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        },
      });

      // Top TeamMembers más destacados
      const topDestacados = await Destaque.aggregate([
        { $match: { xalenge: xalenge._id, status: "Aprobado" } },
        { $group: { _id: "$destacadoA", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "teammembers",
            localField: "_id",
            foreignField: "_id",
            as: "teamMember",
          },
        },
        { $unwind: "$teamMember" },
        {
          $project: {
            teamMemberId: "$_id",
            nombre: "$teamMember.nombre",
            email: "$teamMember.email",
            destaques: "$count",
          },
        },
      ]);

      // Comportamientos más destacados
      const comportamientosDestacados = await Destaque.aggregate([
        { $match: { xalenge: xalenge._id, status: "Aprobado" } },
        { $unwind: "$comportamientos" },
        { $group: { _id: "$comportamientos", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        {
          $lookup: {
            from: "comportamientos",
            localField: "_id",
            foreignField: "_id",
            as: "comportamiento",
          },
        },
        { $unwind: "$comportamiento" },
        {
          $project: {
            comportamientoId: "$_id",
            nombre: "$comportamiento.nombre",
            descripcion: "$comportamiento.descripcion",
            iconoUrl: "$comportamiento.iconoUrl",
            hits: "$count",
          },
        },
      ]);

      return NextResponse.json({
        stats: {
          totalMiembros,
          totalDestaques,
          destaquesSemana,
          destaquesMes,
          topDestacados,
          comportamientosDestacados,
        },
      });
    }

    return NextResponse.json(
      { error: "Parámetros inválidos" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error obteniendo estadísticas:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}


