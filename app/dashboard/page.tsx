"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Layout from "@/components/Layout";
import StatsCard from "@/components/StatsCard";
import Link from "next/link";
import ConfirmModal from "@/components/ConfirmModal";
import { useToast } from "@/contexts/ToastContext";

function TeamMemberDashboard({ user }: { user: any }) {
  const [xalenges, setXalenges] = useState<any[]>([]);
  const [destaquesRecibidos, setDestaquesRecibidos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Cargar destaques recibidos
      const destaquesRes = await fetch(`/api/destaques?destacadoA=${user.userId}`);
      const destaquesData = await destaquesRes.json();
      setDestaquesRecibidos(destaquesData.destaques || []);
    } catch (error) {
      console.error("Error cargando datos:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Mis Destaques Recibidos</h2>
        {destaquesRecibidos.length === 0 ? (
          <p className="text-gray-500">
            Aún no has recibido destaques. ¡Sigue así!
          </p>
        ) : (
          <div className="space-y-4">
            {destaquesRecibidos
              .filter((d) => d.status === "Aprobado")
              .map((destaque: any) => (
                <div
                  key={destaque._id}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <p className="text-sm text-gray-500 mb-2">
                    <strong>{destaque.destacadoPor?.nombre}</strong> te destacó en{" "}
                    <strong>{destaque.xalenge?.nombre}</strong>
                  </p>
                  <p className="text-gray-700">{destaque.descripcion}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {destaque.comportamientos?.map((comp: any) => (
                      <span
                        key={comp._id}
                        className="inline-flex items-center space-x-1 px-2 py-1 bg-blue-50 text-blue-700 rounded text-sm"
                      >
                        {comp.iconoUrl && (
                          <img
                            src={comp.iconoUrl}
                            alt={comp.nombre}
                            className="w-4 h-4"
                          />
                        )}
                        <span>{comp.nombre}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [organizaciones, setOrganizaciones] = useState<any[]>([]);
  const [organizacionesStats, setOrganizacionesStats] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [loadingOrganizaciones, setLoadingOrganizaciones] = useState(false);
  const [editingOrgId, setEditingOrgId] = useState<string | null>(null);
  const [viewingOrgId, setViewingOrgId] = useState<string | null>(null);
  const [deletingOrgId, setDeletingOrgId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    isOpen: boolean;
    organizacionId: string;
    nombre: string;
  }>({
    isOpen: false,
    organizacionId: "",
    nombre: "",
  });
  const { showToast } = useToast();

  const handleEditClick = (orgId: string) => {
    setEditingOrgId(orgId);
    router.push(`/dashboard/organizaciones/${orgId}/editar`);
  };

  const handleViewClick = (orgId: string) => {
    setViewingOrgId(orgId);
    router.push(`/dashboard/organizaciones/${orgId}`);
  };

  const handleDeleteClick = (orgId: string, nombre: string) => {
    setConfirmDelete({
      isOpen: true,
      organizacionId: orgId,
      nombre,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete.organizacionId) return;

    setDeletingOrgId(confirmDelete.organizacionId);
    try {
      const res = await fetch(
        `/api/organizaciones/${confirmDelete.organizacionId}`,
        {
          method: "DELETE",
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al eliminar organización");
      }

      showToast("Organización eliminada correctamente", "success");
      
      // Recargar organizaciones
      const orgsRes = await fetch("/api/organizaciones");
      const orgsData = await orgsRes.json();
      const orgs = orgsData.organizaciones || [];
      setOrganizaciones(orgs);

      // Limpiar stats de la organización eliminada
      setOrganizacionesStats((prev) => {
        const newStats = { ...prev };
        delete newStats[confirmDelete.organizacionId];
        return newStats;
      });
    } catch (err: any) {
      showToast(err.message || "Error al eliminar organización", "error");
    } finally {
      setDeletingOrgId(null);
      setConfirmDelete({ isOpen: false, organizacionId: "", nombre: "" });
    }
  };

  const handleDeleteCancel = () => {
    setConfirmDelete({ isOpen: false, organizacionId: "", nombre: "" });
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          
          // Si el usuario tiene un homeUrl diferente al dashboard actual, redirigir
          // Esto evita mostrar el dashboard si debería ir a otro lugar
          if (data.user.homeUrl && data.user.homeUrl !== "/dashboard") {
            router.push(data.user.homeUrl);
            return;
          }
          
          loadDashboard(data.user);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const loadDashboard = async (userData: any) => {
    if (userData.isSuperAdmin) {
      setLoadingOrganizaciones(true);
      try {
        // Cargar organizaciones
        const orgsRes = await fetch("/api/organizaciones");
        const orgsData = await orgsRes.json();
        const orgs = orgsData.organizaciones || [];
        setOrganizaciones(orgs);

        // Cargar estadísticas para cada organización
        const statsPromises = orgs.map(async (org: any) => {
          try {
            const statsRes = await fetch(`/api/stats?organizacionId=${org._id}`);
            const statsData = await statsRes.json();
            return { orgId: org._id, stats: statsData.stats };
          } catch (error) {
            console.error(`Error cargando stats para org ${org._id}:`, error);
            return { orgId: org._id, stats: null };
          }
        });

        const statsResults = await Promise.all(statsPromises);
        const statsMap: Record<string, any> = {};
        statsResults.forEach(({ orgId, stats }) => {
          if (stats) {
            statsMap[orgId] = stats;
          }
        });
        setOrganizacionesStats(statsMap);
      } catch (error) {
        console.error("Error cargando dashboard:", error);
      } finally {
        setLoadingOrganizaciones(false);
      }
    } else if (userData.rolesContextuales?.organizacionesComoOrgAdmin?.length > 0) {
      // OrgAdmin con múltiples organizaciones: cargar sus organizaciones
      setLoadingOrganizaciones(true);
      try {
        const orgIds = userData.rolesContextuales.organizacionesComoOrgAdmin;
        
        // Cargar cada organización individualmente
        const orgPromises = orgIds.map(async (orgId: string) => {
          try {
            const orgRes = await fetch(`/api/organizaciones/${orgId}`);
            const orgData = await orgRes.json();
            return orgData.organizacion;
          } catch (error) {
            console.error(`Error cargando org ${orgId}:`, error);
            return null;
          }
        });
        
        const orgs = (await Promise.all(orgPromises)).filter((org) => org !== null);
        setOrganizaciones(orgs);
        
        // Cargar estadísticas para cada organización
        const statsPromises = orgs.map(async (org: any) => {
          try {
            const statsRes = await fetch(`/api/stats?organizacionId=${org._id}`);
            const statsData = await statsRes.json();
            return { orgId: org._id, stats: statsData.stats };
          } catch (error) {
            console.error(`Error cargando stats para org ${org._id}:`, error);
            return { orgId: org._id, stats: null };
          }
        });
        
        const statsResults = await Promise.all(statsPromises);
        const statsMap: Record<string, any> = {};
        statsResults.forEach(({ orgId, stats }) => {
          if (stats) {
            statsMap[orgId] = stats;
          }
        });
        setOrganizacionesStats(statsMap);
      } catch (error) {
        console.error("Error cargando dashboard OrgAdmin:", error);
      } finally {
        setLoadingOrganizaciones(false);
      }
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Cargando...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Dashboard {user?.isSuperAdmin && "SuperAdmin"}
          </h1>
          <p className="mt-2 text-gray-600">
            {user?.isSuperAdmin
              ? "Vista general de todas las organizaciones"
              : "Bienvenido a Xalenge"}
          </p>
        </div>

        {user?.isSuperAdmin && (
          <>
            {/* Gestión de Organizaciones */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900">
                  Organizaciones
                </h2>
                <Link
                  href="/dashboard/organizaciones/nueva"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                >
                  + Nueva Organización
                </Link>
              </div>
              <div className="p-6">
                {loadingOrganizaciones ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                      <p className="mt-2 text-sm text-gray-600">Cargando organizaciones...</p>
                    </div>
                  </div>
                ) : organizaciones.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500 mb-4">
                      No hay organizaciones creadas aún
                    </p>
                    <Link
                      href="/dashboard/organizaciones/nueva"
                      className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Crear Primera Organización
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {organizaciones.map((org: any) => {
                      const orgStats = organizacionesStats[org._id];
                      const isEditing = editingOrgId === org._id;
                      const isViewing = viewingOrgId === org._id;
                      const isDeleting = deletingOrgId === org._id;
                      const isLoading = isEditing || isViewing || isDeleting;
                      return (
                        <div
                          key={org._id}
                          className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow relative"
                        >
                          {/* Overlay de carga cuando se está editando, viendo o eliminando */}
                          {isLoading && (
                            <div className="absolute inset-0 bg-white bg-opacity-90 rounded-lg flex items-center justify-center z-10">
                              <div className="text-center">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                                <p className="mt-2 text-sm text-gray-600">
                                  {isDeleting ? "Eliminando..." : "Cargando..."}
                                </p>
                              </div>
                            </div>
                          )}
                          
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {org.nombre}
                              </h3>
                              <p className="text-sm text-gray-500 mt-1">
                                OrgAdmin: {org.orgAdmin?.email || "N/A"}
                              </p>
                              <p className="text-sm text-gray-500">
                                Modo: {org.visibilityMode}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEditClick(org._id)}
                                disabled={isLoading}
                                className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Editar
                              </button>
                              <button
                                onClick={() => handleViewClick(org._id)}
                                disabled={isLoading}
                                className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Entrar
                              </button>
                              <button
                                onClick={() => handleDeleteClick(org._id, org.nombre)}
                                disabled={isLoading}
                                className="px-3 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Eliminar
                              </button>
                            </div>
                          </div>
                          
                          {/* Estadísticas de la organización */}
                          {orgStats ? (
                            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                              <div className="text-center">
                                <p className="text-2xl font-bold text-blue-600">
                                  {orgStats.totalXalenges || 0}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">Xalenges</p>
                              </div>
                              <div className="text-center">
                                <p className="text-2xl font-bold text-green-600">
                                  {orgStats.totalMiembros || 0}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">Miembros</p>
                              </div>
                              <div className="text-center">
                                <p className="text-2xl font-bold text-yellow-600">
                                  {orgStats.totalDestaques || 0}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">Destaques</p>
                              </div>
                            </div>
                          ) : (
                            <div className="pt-4 border-t border-gray-100">
                              <div className="flex items-center justify-center py-2">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                <p className="ml-2 text-xs text-gray-500">Cargando estadísticas...</p>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {user?.rolesContextuales?.organizacionesComoOrgAdmin?.length > 0 && (
          <>
            {/* Gestión de Organizaciones (OrgAdmin con múltiples organizaciones) */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  Mis Organizaciones
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Selecciona la organización que deseas gestionar
                </p>
              </div>
              <div className="p-6">
                {loadingOrganizaciones ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                      <p className="mt-2 text-sm text-gray-600">Cargando organizaciones...</p>
                    </div>
                  </div>
                ) : organizaciones.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500 mb-4">
                      No hay organizaciones disponibles
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {organizaciones.map((org: any) => {
                      const orgStats = organizacionesStats[org._id];
                      const isEditing = editingOrgId === org._id;
                      const isViewing = viewingOrgId === org._id;
                      const isLoading = isEditing || isViewing;
                      return (
                        <div
                          key={org._id}
                          className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow relative"
                        >
                          {/* Overlay de carga cuando se está editando o viendo */}
                          {isLoading && (
                            <div className="absolute inset-0 bg-white bg-opacity-90 rounded-lg flex items-center justify-center z-10">
                              <div className="text-center">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                                <p className="mt-2 text-sm text-gray-600">Cargando...</p>
                              </div>
                            </div>
                          )}
                          
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {org.nombre}
                              </h3>
                              <p className="text-sm text-gray-500 mt-1">
                                OrgAdmin: {org.orgAdmin?.email || "N/A"}
                              </p>
                              <p className="text-sm text-gray-500">
                                Modo: {org.visibilityMode}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEditClick(org._id)}
                                disabled={isLoading}
                                className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Editar
                              </button>
                              <button
                                onClick={() => handleViewClick(org._id)}
                                disabled={isLoading}
                                className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Entrar
                              </button>
                            </div>
                          </div>
                          
                          {/* Estadísticas de la organización */}
                          {orgStats ? (
                            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                              <div className="text-center">
                                <p className="text-2xl font-bold text-blue-600">
                                  {orgStats.totalXalenges || 0}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">Xalenges</p>
                              </div>
                              <div className="text-center">
                                <p className="text-2xl font-bold text-green-600">
                                  {orgStats.totalMiembros || 0}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">Miembros</p>
                              </div>
                              <div className="text-center">
                                <p className="text-2xl font-bold text-yellow-600">
                                  {orgStats.totalDestaques || 0}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">Destaques</p>
                              </div>
                            </div>
                          ) : (
                            <div className="pt-4 border-t border-gray-100">
                              <div className="flex items-center justify-center py-2">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                <p className="ml-2 text-xs text-gray-500">Cargando estadísticas...</p>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {user?.rolesContextuales?.xalengesComoTeamAdmin?.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Panel TeamAdmin</h2>
            <p className="text-gray-600">
              Funcionalidad en desarrollo. Próximamente podrás moderar destaques
              y gestionar TeamMembers aquí.
            </p>
          </div>
        )}

        {user?.rolesContextuales?.xalengesComoTeamMember?.length > 0 && (
          <TeamMemberDashboard user={user} />
        )}
      </main>

      {/* Modal de Confirmación - Eliminar Organización */}
      <ConfirmModal
        isOpen={confirmDelete.isOpen}
        title="Confirmar Eliminación"
        message={`¿Estás seguro de que quieres eliminar la organización "${confirmDelete.nombre}"?\n\nEsta acción eliminará permanentemente:\n- La organización\n- Todos los Xalenges asociados\n- Todos los TeamMembers asociados\n- Todos los Destaques asociados\n- Todos los Comportamientos asociados\n\nEsta acción no se puede deshacer.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        confirmColor="red"
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
    </Layout>
  );
}
