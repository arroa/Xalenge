"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Layout from "@/components/Layout";
import StatsCard from "@/components/StatsCard";
import Link from "next/link";
import ComportamientoIcon from "@/components/ComportamientoIcon";
import ConfirmModal from "@/components/ConfirmModal";
import { useToast } from "@/contexts/ToastContext";
import { useOrganizationColors } from "@/contexts/OrganizationColorContext";
import { useOrganizationStyles } from "@/lib/hooks/useOrganizationStyles";

export default function OrganizacionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const organizacionId = params.id as string;

  const [organizacion, setOrganizacion] = useState<any>(null);
  const [xalenges, setXalenges] = useState<any[]>([]);
  const [comportamientos, setComportamientos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editingComportamiento, setEditingComportamiento] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    isOpen: boolean;
    comportamientoId: string;
    nombre: string;
  }>({
    isOpen: false,
    comportamientoId: "",
    nombre: "",
  });
  const [confirmDeleteXalenge, setConfirmDeleteXalenge] = useState<{
    isOpen: boolean;
    xalengeId: string;
    nombre: string;
  }>({
    isOpen: false,
    xalengeId: "",
    nombre: "",
  });
  const [deletingXalenge, setDeletingXalenge] = useState<string | null>(null);
  const [loadingXalengeAction, setLoadingXalengeAction] = useState<string | null>(null);
  const { showToast } = useToast();
  const { setColorPalette } = useOrganizationColors();
  const styles = useOrganizationStyles();

  useEffect(() => {
    if (organizacionId) {
      loadData();
    }
    
    // Limpiar paleta al desmontar el componente
    return () => {
      setColorPalette(null);
    };
  }, [organizacionId]);

  const loadData = async () => {
    try {
      // Cargar organización
      const orgRes = await fetch(`/api/organizaciones/${organizacionId}`);
      const orgData = await orgRes.json();
      setOrganizacion(orgData.organizacion);
      
      // Establecer paleta de colores en el contexto
      if (orgData.organizacion?.colorPalette) {
        setColorPalette(orgData.organizacion.colorPalette);
      }

      // Cargar Xalenges
      const xalengesRes = await fetch(
        `/api/xalenges?organizacionId=${organizacionId}`
      );
      const xalengesData = await xalengesRes.json();
      setXalenges(xalengesData.xalenges || []);

      // Cargar comportamientos
      const compRes = await fetch(
        `/api/comportamientos?organizacionId=${organizacionId}`
      );
      const compData = await compRes.json();
      setComportamientos(compData.comportamientos || []);
    } catch (error) {
      console.error("Error cargando datos:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (comportamientoId: string, nombre: string) => {
    setConfirmDelete({
      isOpen: true,
      comportamientoId,
      nombre,
    });
  };

  const handleDeleteConfirm = async () => {
    const { comportamientoId, nombre } = confirmDelete;
    setConfirmDelete({ isOpen: false, comportamientoId: "", nombre: "" });
    setDeleting(comportamientoId);

    try {
      const res = await fetch(`/api/comportamientos/${comportamientoId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.xalenges && data.xalenges.length > 0) {
          const xalengesNombres = data.xalenges.map((x: any) => x.nombre).join(", ");
          showToast(
            `No se puede eliminar. Está siendo usado en: ${xalengesNombres}`,
            "warning",
            5000
          );
        } else {
          showToast(data.error || "Error al eliminar comportamiento", "error");
        }
        return;
      }

      // Recargar la lista de comportamientos
      await loadData();
      
      // Mostrar toast de éxito
      showToast("Comportamiento eliminado correctamente", "success");
    } catch (error) {
      console.error("Error eliminando comportamiento:", error);
      
      // Mostrar toast de error
      showToast("Error al eliminar comportamiento", "error");
    } finally {
      setDeleting(null);
    }
  };

  const handleDeleteCancel = () => {
    setConfirmDelete({ isOpen: false, comportamientoId: "", nombre: "" });
  };

  const handleDeleteXalengeClick = (xalengeId: string, nombre: string) => {
    setConfirmDeleteXalenge({
      isOpen: true,
      xalengeId,
      nombre,
    });
  };

  const handleViewXalengeClick = (xalengeId: string) => {
    setLoadingXalengeAction(xalengeId);
    // La navegación se manejará automáticamente por el Link
    // El loading se quitará cuando se monte la nueva página
  };

  const handleEditXalengeClick = (xalengeId: string) => {
    setLoadingXalengeAction(xalengeId);
    // La navegación se manejará automáticamente por el Link
    // El loading se quitará cuando se monte la nueva página
  };

  const handleDeleteXalengeConfirm = async () => {
    const { xalengeId } = confirmDeleteXalenge;
    setConfirmDeleteXalenge({ isOpen: false, xalengeId: "", nombre: "" });
    setDeletingXalenge(xalengeId);

    try {
      const res = await fetch(`/api/xalenges/${xalengeId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al eliminar Xalenge");
      }

      await loadData();
      showToast("Xalenge eliminado correctamente", "success");
    } catch (error: any) {
      console.error("Error eliminando Xalenge:", error);
      showToast(error.message || "Error al eliminar Xalenge", "error");
    } finally {
      setDeletingXalenge(null);
    }
  };

  const handleDeleteXalengeCancel = () => {
    setConfirmDeleteXalenge({ isOpen: false, xalengeId: "", nombre: "" });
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

  if (!organizacion) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600">Organización no encontrada</p>
            <button
              onClick={() => router.push("/dashboard")}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Volver al Dashboard
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 text-white rounded-md transition-colors mb-4"
            style={{
              backgroundColor: styles.primary,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = styles.primaryHover;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = styles.primary;
            }}
          >
            Volver
          </button>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {organizacion.nombre}
              </h1>
              <p className="mt-2 text-gray-600">
                OrgAdmin: {organizacion.orgAdmin?.email}
              </p>
            </div>
            <Link
              href={`/dashboard/organizaciones/${organizacionId}/editar?from=organization`}
              className="px-4 py-2 text-white rounded-md transition-colors"
              style={{
                backgroundColor: styles.primary,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = styles.primaryHover;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = styles.primary;
              }}
            >
              Editar
            </Link>
          </div>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatsCard title="Xalenges" value={xalenges.length} color="purple" />
          <StatsCard
            title="Comportamientos"
            value={comportamientos.length}
            color="blue"
          />
          <StatsCard
            title="Modo Visibilidad"
            value={organizacion.visibilityMode}
            color="green"
          />
        </div>

        {/* Xalenges */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">Xalenges</h2>
            {comportamientos.length === 0 ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">
                  Crea comportamientos primero
                </span>
                <Link
                  href={`/dashboard/organizaciones/${organizacionId}/comportamientos/nuevo`}
                  className="px-4 py-2 text-white rounded-md text-sm transition-colors"
                  style={{
                    backgroundColor: styles.primary,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = styles.primaryHover;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = styles.primary;
                  }}
                >
                  + Nuevo Comportamiento
                </Link>
              </div>
            ) : (
              <Link
                href={`/dashboard/organizaciones/${organizacionId}/xalenges/nuevo`}
                className="px-4 py-2 text-white rounded-md text-sm transition-colors"
                style={{
                  backgroundColor: styles.primary,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = styles.primaryHover;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = styles.primary;
                }}
              >
                + Nuevo Xalenge
              </Link>
            )}
          </div>
          <div className="p-6">
            {xalenges.length === 0 ? (
              <div className="text-center py-8">
                {comportamientos.length === 0 ? (
                  <>
                    <p className="text-gray-500 mb-2">
                      No hay Xalenges creados aún
                    </p>
                    <p className="text-sm text-yellow-600 mb-4">
                      ⚠️ Debes crear al menos un comportamiento antes de poder crear un Xalenge
                    </p>
                    <Link
                      href={`/dashboard/organizaciones/${organizacionId}/comportamientos/nuevo`}
                      className="inline-block px-4 py-2 text-white rounded-md transition-colors"
                      style={{
                        backgroundColor: styles.primary,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = styles.primaryHover;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = styles.primary;
                      }}
                    >
                      Crear Primer Comportamiento
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="text-gray-500 mb-4">
                      No hay Xalenges creados aún
                    </p>
                    <Link
                      href={`/dashboard/organizaciones/${organizacionId}/xalenges/nuevo`}
                      className="inline-block px-4 py-2 text-white rounded-md transition-colors"
                      style={{
                        backgroundColor: styles.primary,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = styles.primaryHover;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = styles.primary;
                      }}
                    >
                      Crear Primer Xalenge
                    </Link>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {xalenges.map((xalenge: any) => {
                  const isLoading = deletingXalenge === xalenge._id || loadingXalengeAction === xalenge._id;
                  const loadingMessage = deletingXalenge === xalenge._id 
                    ? "Eliminando..." 
                    : loadingXalengeAction === xalenge._id 
                    ? "Cargando..." 
                    : "";

                  return (
                    <div
                      key={xalenge._id}
                      className="relative border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      {isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 z-10 rounded-lg">
                          <div className="text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                            <p className="mt-2 text-sm text-gray-600">{loadingMessage}</p>
                          </div>
                        </div>
                      )}
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {xalenge.nombre}
                          </h3>
                          <p className="text-sm text-gray-500 mt-1">
                            {xalenge.comportamientos?.length || 0} comportamientos
                            heredados
                          </p>
                          <p className="text-sm text-gray-500">
                            {xalenge.teamAdmins?.length || 0} TeamAdmins
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/dashboard/xalenges/${xalenge._id}`}
                            onClick={() => handleViewXalengeClick(xalenge._id)}
                            className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Entrar
                          </Link>
                          <Link
                            href={`/dashboard/organizaciones/${organizacionId}/xalenges/${xalenge._id}/editar`}
                            onClick={() => handleEditXalengeClick(xalenge._id)}
                            className="px-3 py-1 text-white rounded-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            style={{
                              backgroundColor: styles.primary,
                            }}
                            onMouseEnter={(e) => {
                              if (!isLoading) {
                                e.currentTarget.style.backgroundColor = styles.primaryHover;
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isLoading) {
                                e.currentTarget.style.backgroundColor = styles.primary;
                              }
                            }}
                          >
                            Editar
                          </Link>
                          <button
                            onClick={() => handleDeleteXalengeClick(xalenge._id, xalenge.nombre)}
                            disabled={isLoading}
                            className="px-3 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Comportamientos */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              Comportamientos
            </h2>
            <Link
              href={`/dashboard/organizaciones/${organizacionId}/comportamientos/nuevo`}
              className="px-4 py-2 text-white rounded-md text-sm transition-colors"
              style={{
                backgroundColor: styles.primary,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = styles.primaryHover;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = styles.primary;
              }}
            >
              + Nuevo Comportamiento
            </Link>
          </div>
          <div className="p-6">
            {comportamientos.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">
                  No hay comportamientos configurados aún
                </p>
                <Link
                  href={`/dashboard/organizaciones/${organizacionId}/comportamientos/nuevo`}
                  className="inline-block px-4 py-2 text-white rounded-md transition-colors"
                  style={{
                    backgroundColor: styles.primary,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = styles.primaryHover;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = styles.primary;
                  }}
                >
                  Crear Primer Comportamiento
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {comportamientos.map((comp: any) => {
                  const isLoading = deleting === comp._id || editingComportamiento === comp._id;
                  const loadingMessage = deleting === comp._id 
                    ? "Eliminando..." 
                    : editingComportamiento === comp._id 
                    ? "Cargando..." 
                    : "";
                  
                  return (
                  <div
                    key={comp._id}
                    className="relative border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    {/* Overlay de carga cuando se está editando o eliminando */}
                    {isLoading && (
                      <div className="absolute inset-0 bg-white bg-opacity-90 rounded-lg flex items-center justify-center z-10">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                          <p className="mt-2 text-sm text-gray-600">{loadingMessage}</p>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-start space-x-3">
                      {comp.iconoUrl && (
                        <ComportamientoIcon
                          iconoUrl={comp.iconoUrl}
                          size="lg"
                          className="rounded"
                          showBackground={true}
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900">
                          {comp.nombre}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                          {comp.descripcion}
                        </p>
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                          <span
                            className={`inline-block px-2 py-1 text-xs rounded ${
                              comp.status === "Creado"
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {comp.status}
                          </span>
                          <div className="flex items-center gap-3">
                            <Link
                              href={`/dashboard/organizaciones/${organizacionId}/comportamientos/${comp._id}/editar`}
                              onClick={() => setEditingComportamiento(comp._id)}
                              className="px-3 py-1.5 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              style={{
                                backgroundColor: isLoading ? "#9CA3AF" : styles.primary,
                              }}
                              onMouseEnter={(e) => {
                                if (!isLoading) {
                                  e.currentTarget.style.backgroundColor = styles.primaryHover;
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!isLoading) {
                                  e.currentTarget.style.backgroundColor = styles.primary;
                                }
                              }}
                            >
                              Editar
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(comp._id, comp.nombre)}
                              disabled={isLoading}
                              className="px-3 py-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modal de Confirmación - Comportamiento */}
      <ConfirmModal
        isOpen={confirmDelete.isOpen}
        title="Confirmar Eliminación"
        message={`¿Estás seguro de que quieres eliminar el comportamiento "${confirmDelete.nombre}"?\n\nEsta acción no se puede deshacer.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        confirmColor="red"
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />

      {/* Modal de Confirmación - Xalenge */}
      <ConfirmModal
        isOpen={confirmDeleteXalenge.isOpen}
        title="Confirmar Eliminación"
        message={`¿Estás seguro de que quieres eliminar el Xalenge "${confirmDeleteXalenge.nombre}"?\n\nEsta acción eliminará permanentemente:\n- El Xalenge\n- Todos los TeamMembers asociados\n- Todos los Destaques asociados\n\nEsta acción no se puede deshacer.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        confirmColor="red"
        onConfirm={handleDeleteXalengeConfirm}
        onCancel={handleDeleteXalengeCancel}
      />
    </Layout>
  );
}


