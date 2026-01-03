"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Layout from "@/components/Layout";
import ComportamientoIcon from "@/components/ComportamientoIcon";
import { useToast } from "@/contexts/ToastContext";
import { useOrganizationColors } from "@/contexts/OrganizationColorContext";
import { useOrganizationStyles } from "@/lib/hooks/useOrganizationStyles";

export default function NuevoXalengePage() {
  const router = useRouter();
  const params = useParams();
  const organizacionId = params.id as string;

  const [loading, setLoading] = useState(false);
  const [loadingComportamientos, setLoadingComportamientos] = useState(true);
  const [error, setError] = useState("");
  const [comportamientos, setComportamientos] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    nombre: "",
    teamAdminEmails: "",
    comportamientoIds: [] as string[],
  });
  const { showToast } = useToast();
  const { setColorPalette } = useOrganizationColors();
  const styles = useOrganizationStyles();

  useEffect(() => {
    // Cargar organización y establecer paleta de colores
    const loadOrganizacion = async () => {
      try {
        const res = await fetch(`/api/organizaciones/${organizacionId}`);
        const data = await res.json();
        if (data.organizacion?.colorPalette) {
          setColorPalette(data.organizacion.colorPalette);
        }
      } catch (error) {
        console.error("Error cargando organización:", error);
      }
    };
    
    loadOrganizacion();
    loadComportamientos();
    
    return () => {
      setColorPalette(null);
    };
  }, [organizacionId, setColorPalette]);

  const loadComportamientos = async () => {
    try {
      setLoadingComportamientos(true);
      const res = await fetch(
        `/api/comportamientos?organizacionId=${organizacionId}&status=Creado`
      );
      const data = await res.json();
      const comps = data.comportamientos || [];
      setComportamientos(comps);
      
      if (comps.length === 0) {
        showToast("Esta organización no tiene comportamientos creados. Debes crear al menos un comportamiento antes de crear un Xalenge.", "warning");
      }
    } catch (error) {
      console.error("Error cargando comportamientos:", error);
      showToast("Error al cargar comportamientos", "error");
    } finally {
      setLoadingComportamientos(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Validar que se haya seleccionado al menos un comportamiento
    if (formData.comportamientoIds.length === 0) {
      const errorMsg = "Debes seleccionar al menos un comportamiento";
      setError(errorMsg);
      showToast(errorMsg, "warning");
      setLoading(false);
      return;
    }

    try {
      const teamAdminEmails = formData.teamAdminEmails
        .split(",")
        .map((email) => email.trim())
        .filter((email) => email);

      const res = await fetch("/api/xalenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: formData.nombre,
          organizacionId,
          teamAdminEmails: teamAdminEmails, // Enviar emails para que el backend los procese
          comportamientoIds: formData.comportamientoIds,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al crear Xalenge");
      }

      showToast("Xalenge creado correctamente", "success");
      setTimeout(() => {
        router.push(`/dashboard/xalenges/${data.xalenge._id}`);
      }, 500);
    } catch (err: any) {
      const errorMessage = err.message || "Error al crear Xalenge";
      setError(errorMessage);
      showToast(errorMessage, "error");
    } finally {
      setLoading(false);
    }
  };

  const toggleComportamiento = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      comportamientoIds: prev.comportamientoIds.includes(id)
        ? prev.comportamientoIds.filter((c) => c !== id)
        : [...prev.comportamientoIds, id],
    }));
  };

  return (
    <Layout>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
          <h1 className="text-3xl font-bold text-gray-900">Nuevo Xalenge</h1>
          <p className="mt-2 text-gray-600">
            Crea un nuevo Xalenge y selecciona los comportamientos a heredar
          </p>
        </div>

        {comportamientos.length === 0 && !loadingComportamientos ? (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-center py-12">
              <div className="mb-4">
                <svg
                  className="mx-auto h-12 w-12 text-yellow-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No se pueden crear Xalenges
              </h3>
              <p className="text-gray-600 mb-6">
                Esta organización no tiene comportamientos creados todavía.
                <br />
                Debes crear al menos un comportamiento antes de poder crear un Xalenge.
              </p>
              <button
                onClick={() => router.push(`/dashboard/organizaciones/${organizacionId}/comportamientos/nuevo`)}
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
                Crear Primer Comportamiento
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-6">
            <div>
              <label
                htmlFor="nombre"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Nombre del Xalenge *
              </label>
              <input
                id="nombre"
                type="text"
                required
                value={formData.nombre}
                onChange={(e) =>
                  setFormData({ ...formData, nombre: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ej: Proyecto Alpha"
              />
            </div>

            <div>
              <label
                htmlFor="teamAdminEmails"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Emails de TeamAdmins (separados por coma)
              </label>
              <input
                id="teamAdminEmails"
                type="text"
                value={formData.teamAdminEmails}
                onChange={(e) =>
                  setFormData({ ...formData, teamAdminEmails: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="admin1@email.com, admin2@email.com"
              />
              <p className="mt-1 text-sm text-gray-500">
                Los usuarios se crearán automáticamente como TeamAdmin si no existen
              </p>
            </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Comportamientos a Heredar (selecciona los vigentes) *
                </label>
                {loadingComportamientos ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                    <p className="ml-2 text-sm text-gray-600">Cargando comportamientos...</p>
                  </div>
                ) : comportamientos.length === 0 ? (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
                    <p className="text-yellow-800 text-sm">
                      No hay comportamientos creados. Crea comportamientos primero.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {comportamientos.map((comp: any) => (
                      <div
                        key={comp._id}
                        onClick={() => toggleComportamiento(comp._id)}
                        className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                          formData.comportamientoIds.includes(comp._id)
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          {comp.iconoUrl && (
                            <ComportamientoIcon
                              iconoUrl={comp.iconoUrl}
                              size="md"
                              className="rounded"
                            />
                          )}
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">
                              {comp.nombre}
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">
                              {comp.descripcion}
                            </p>
                          </div>
                          {formData.comportamientoIds.includes(comp._id) && (
                            <div className="text-blue-600">✓</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading || comportamientos.length === 0 || formData.comportamientoIds.length === 0}
                className="px-4 py-2 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                style={{
                  backgroundColor: (loading || comportamientos.length === 0 || formData.comportamientoIds.length === 0) 
                    ? "#9CA3AF" 
                    : styles.primary,
                }}
                onMouseEnter={(e) => {
                  if (!loading && comportamientos.length > 0 && formData.comportamientoIds.length > 0) {
                    e.currentTarget.style.backgroundColor = styles.primaryHover;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading && comportamientos.length > 0 && formData.comportamientoIds.length > 0) {
                    e.currentTarget.style.backgroundColor = styles.primary;
                  }
                }}
              >
                {loading ? "Creando..." : "Crear Xalenge"}
              </button>
            </div>
          </form>
        )}
      </main>
    </Layout>
  );
}


