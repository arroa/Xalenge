"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Layout from "@/components/Layout";
import ComportamientoIcon from "@/components/ComportamientoIcon";
import { useToast } from "@/contexts/ToastContext";

export default function EditarXalengePage() {
  const router = useRouter();
  const params = useParams();
  const organizacionId = params.id as string;
  const xalengeId = params.xalengeId as string;

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState("");
  const [comportamientos, setComportamientos] = useState<any[]>([]);
  const [xalenge, setXalenge] = useState<any>(null);
  const [formData, setFormData] = useState({
    nombre: "",
    teamAdminEmails: "",
    comportamientoIds: [] as string[],
  });
  const { showToast } = useToast();

  useEffect(() => {
    loadData();
  }, [xalengeId, organizacionId]);

  const loadData = async () => {
    try {
      // Cargar Xalenge
      const xalengeRes = await fetch(`/api/xalenges/${xalengeId}`);
      const xalengeData = await xalengeRes.json();
      if (!xalengeRes.ok) {
        throw new Error(xalengeData.error || "Error cargando Xalenge");
      }
      setXalenge(xalengeData.xalenge);

      // Cargar comportamientos
      const compRes = await fetch(
        `/api/comportamientos?organizacionId=${organizacionId}&status=Creado`
      );
      const compData = await compRes.json();
      setComportamientos(compData.comportamientos || []);

      // Pre-llenar formulario
      if (xalengeData.xalenge) {
        const teamAdminEmails = xalengeData.xalenge.teamAdmins
          ?.map((admin: any) => admin.email)
          .join(", ") || "";
        
        setFormData({
          nombre: xalengeData.xalenge.nombre || "",
          teamAdminEmails: teamAdminEmails,
          comportamientoIds: xalengeData.xalenge.comportamientos?.map((c: any) => c._id) || [],
        });
      }
    } catch (error: any) {
      console.error("Error cargando datos:", error);
      setError(error.message || "Error cargando datos");
      showToast(error.message || "Error cargando datos", "error");
    } finally {
      setLoadingData(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const teamAdminEmails = formData.teamAdminEmails
        .split(",")
        .map((email) => email.trim())
        .filter((email) => email);

      const res = await fetch(`/api/xalenges/${xalengeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: formData.nombre,
          teamAdminEmails: teamAdminEmails,
          comportamientoIds: formData.comportamientoIds,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al actualizar Xalenge");
      }

      showToast("Xalenge actualizado correctamente", "success");
      setTimeout(() => {
        router.push(`/dashboard/organizaciones/${organizacionId}`);
      }, 500);
    } catch (err: any) {
      const errorMessage = err.message || "Error al actualizar Xalenge";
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

  if (loadingData) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Cargando Xalenge...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors mb-4"
          >
            Volver
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Editar Xalenge</h1>
          <p className="mt-2 text-gray-600">
            Modifica los detalles del Xalenge y los comportamientos heredados
          </p>
        </div>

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
                Comportamientos a Heredar (selecciona los vigentes)
              </label>
              {comportamientos.length === 0 ? (
                <p className="text-gray-500 text-sm">
                  No hay comportamientos creados. Crea comportamientos primero.
                </p>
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
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Actualizando..." : "Actualizar Xalenge"}
            </button>
          </div>
        </form>
      </main>
    </Layout>
  );
}

