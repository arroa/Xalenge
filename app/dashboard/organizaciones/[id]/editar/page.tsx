"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Layout from "@/components/Layout";
import { useToast } from "@/contexts/ToastContext";

export default function EditarOrganizacionPage() {
  const router = useRouter();
  const params = useParams();
  const organizacionId = params.id as string;
  
  // Detectar si viene desde el dashboard de la organización o del SuperAdmin
  const [editMode, setEditMode] = useState<"orgadmin" | "superadmin">("superadmin");

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState<any>(null);
  const [isOrgAdmin, setIsOrgAdmin] = useState(false);
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    nombre: "",
    orgAdminEmail: "",
    visibilityMode: "ModoInter",
    colorPalette: {
      primary: "#3B82F6",
      secondary: "#8B5CF6",
      accent: "#10B981",
    },
  });

  useEffect(() => {
    // Detectar el modo de edición basado en el query parameter
    const searchParams = new URLSearchParams(window.location.search);
    const from = searchParams.get("from");
    if (from === "organization") {
      setEditMode("orgadmin");
    } else {
      setEditMode("superadmin");
    }
    
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadOrganizacion();
    }
  }, [user, organizacionId]);

  const loadUser = async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        
        // Verificar si es OrgAdmin de esta organización
        const orgAdminOrgs = data.user.rolesContextuales?.organizacionesComoOrgAdmin || [];
        const esOrgAdmin = orgAdminOrgs.some((orgId: any) => {
          return String(orgId) === String(organizacionId);
        });
        setIsOrgAdmin(esOrgAdmin);
      }
    } catch (error) {
      console.error("Error cargando usuario:", error);
    }
  };

  const loadOrganizacion = async () => {
    try {
      const res = await fetch(`/api/organizaciones/${organizacionId}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error cargando organización");
      }

      if (data.organizacion) {
        setFormData({
          nombre: data.organizacion.nombre,
          orgAdminEmail: data.organizacion.orgAdmin?.email || "",
          visibilityMode: data.organizacion.visibilityMode || "ModoInter",
          colorPalette: data.organizacion.colorPalette || {
            primary: "#3B82F6",
            secondary: "#8B5CF6",
            accent: "#10B981",
          },
        });
      }
    } catch (err: any) {
      const errorMessage = err.message || "Error cargando organización";
      setError(errorMessage);
      showToast(errorMessage, "error");
    } finally {
      setLoadingData(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const isSuperAdmin = user?.isSuperAdmin;
      
      const body: any = {
        nombre: formData.nombre,
      };

      // Dependiendo del modo de edición, enviar los campos correspondientes
      if (editMode === "orgadmin") {
        // Modo OrgAdmin: puede editar configuración completa
        body.visibilityMode = formData.visibilityMode;
        body.colorPalette = formData.colorPalette;
      } else {
        // Modo SuperAdmin: solo puede editar nombre y OrgAdmin
        body.orgAdminEmail = formData.orgAdminEmail;
      }

      const res = await fetch(`/api/organizaciones/${organizacionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al actualizar organización");
      }

      showToast("Organización actualizada correctamente", "success");
      setTimeout(() => {
        if (isSuperAdmin) {
          router.push("/dashboard");
        } else {
          router.push(`/dashboard/organizaciones/${organizacionId}`);
        }
      }, 500);
    } catch (err: any) {
      const errorMessage = err.message || "Error al actualizar organización";
      setError(errorMessage);
      showToast(errorMessage, "error");
    } finally {
      setLoading(false);
    }
  };

  if (loadingData || !user) {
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
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors mb-4"
          >
            Volver
          </button>
          <h1 className="text-3xl font-bold text-gray-900">
            Editar Organización
          </h1>
          <p className="mt-2 text-gray-600">
            {editMode === "orgadmin"
              ? "Configura la organización (visibilidad y colores)"
              : "Modifica el nombre y el OrgAdmin de la organización"}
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
                Nombre de la Organización *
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
                placeholder="Ej: Mi Empresa"
              />
            </div>

            {/* Modo SuperAdmin: puede cambiar OrgAdmin */}
            {editMode === "superadmin" && (
              <div>
                <label
                  htmlFor="orgAdminEmail"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Email del OrgAdmin *
                </label>
                <input
                  id="orgAdminEmail"
                  type="email"
                  required
                  value={formData.orgAdminEmail}
                  onChange={(e) =>
                    setFormData({ ...formData, orgAdminEmail: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="admin@organizacion.com"
                />
                <p className="mt-1 text-sm text-gray-500">
                  Si el usuario no existe, se creará automáticamente como OrgAdmin
                </p>
              </div>
            )}

            {/* Modo OrgAdmin: puede configurar visibilidad y colores */}
            {editMode === "orgadmin" && (
              <>
                <div>
                  <label
                    htmlFor="visibilityMode"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Modo de Visibilidad *
                  </label>
                  <select
                    id="visibilityMode"
                    required
                    value={formData.visibilityMode}
                    onChange={(e) =>
                      setFormData({ ...formData, visibilityMode: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="ModoInter">Modo Inter (todos ven todos los destaques)</option>
                    <option value="ModoIntra">Modo Intra (solo destaques de sus Xalenges)</option>
                    <option value="ModoSilence">Modo Silence (solo mi historia)</option>
                  </select>
                  <p className="mt-1 text-sm text-gray-500">
                    Define cómo los TeamMembers pueden ver los destaques
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Paleta de Colores
                  </label>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Primario
                      </label>
                      <input
                        type="color"
                        value={formData.colorPalette.primary}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            colorPalette: {
                              ...formData.colorPalette,
                              primary: e.target.value,
                            },
                          })
                        }
                        className="w-full h-10 rounded border border-gray-300 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Secundario
                      </label>
                      <input
                        type="color"
                        value={formData.colorPalette.secondary}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            colorPalette: {
                              ...formData.colorPalette,
                              secondary: e.target.value,
                            },
                          })
                        }
                        className="w-full h-10 rounded border border-gray-300 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Acento
                      </label>
                      <input
                        type="color"
                        value={formData.colorPalette.accent}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            colorPalette: {
                              ...formData.colorPalette,
                              accent: e.target.value,
                            },
                          })
                        }
                        className="w-full h-10 rounded border border-gray-300 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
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
              {loading ? "Guardando..." : "Guardar Cambios"}
            </button>
          </div>
        </form>
      </main>
    </Layout>
  );
}

