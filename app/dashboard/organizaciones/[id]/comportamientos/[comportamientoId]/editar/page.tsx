"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Layout from "@/components/Layout";
import IconGallery from "@/components/IconGallery";
import { isGalleryIcon, getIconNameFromUrl } from "@/lib/data/iconGallery";
import { getIconByName } from "@/lib/data/iconGallery";
import { useToast } from "@/contexts/ToastContext";
import { useOrganizationColors } from "@/contexts/OrganizationColorContext";
import { useOrganizationStyles } from "@/lib/hooks/useOrganizationStyles";

type IconTab = "gallery" | "upload";

export default function EditarComportamientoPage() {
  const router = useRouter();
  const params = useParams();
  const organizacionId = params.id as string;
  const comportamientoId = params.comportamientoId as string;

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [iconTab, setIconTab] = useState<IconTab>("gallery");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();
  const { setColorPalette } = useOrganizationColors();
  const styles = useOrganizationStyles();
  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
    iconoUrl: "",
  });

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
    loadComportamiento();
    
    return () => {
      setColorPalette(null);
    };
  }, [comportamientoId, organizacionId, setColorPalette]);

  const loadComportamiento = async () => {
    try {
      const res = await fetch(`/api/comportamientos?organizacionId=${organizacionId}`);
      const data = await res.json();
      const comportamiento = data.comportamientos?.find(
        (c: any) => c._id === comportamientoId
      );

      if (comportamiento) {
        setFormData({
          nombre: comportamiento.nombre,
          descripcion: comportamiento.descripcion,
          iconoUrl: comportamiento.iconoUrl,
        });
        // Si es un icono de galería, mostrar tab de galería
        if (isGalleryIcon(comportamiento.iconoUrl)) {
          setIconTab("gallery");
        } else {
          setIconTab("upload");
        }
      } else {
        const errorMessage = "Comportamiento no encontrado";
        setError(errorMessage);
        showToast(errorMessage, "error");
      }
    } catch (err: any) {
      const errorMessage = err.message || "Error cargando comportamiento";
      setError(errorMessage);
      showToast(errorMessage, "error");
    } finally {
      setLoadingData(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formDataUpload,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al subir imagen");
      }

      setFormData({ ...formData, iconoUrl: data.url });
      showToast("Icono subido correctamente", "success");
    } catch (err: any) {
      const errorMessage = err.message || "Error al subir imagen";
      setError(errorMessage);
      showToast(errorMessage, "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!formData.iconoUrl) {
      const errorMessage = "Debes seleccionar un icono para el comportamiento";
      setError(errorMessage);
      showToast(errorMessage, "warning");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/comportamientos/${comportamientoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          iconoUrl: formData.iconoUrl,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al actualizar comportamiento");
      }

      showToast("Comportamiento actualizado correctamente", "success");
      // Pequeño delay para que se vea el toast antes de redirigir
      setTimeout(() => {
        router.push(`/dashboard/organizaciones/${organizacionId}`);
      }, 500);
    } catch (err: any) {
      const errorMessage = err.message || "Error al actualizar comportamiento";
      setError(errorMessage);
      showToast(errorMessage, "error");
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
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
          <h1 className="text-3xl font-bold text-gray-900">
            Editar Comportamiento
          </h1>
          <p className="mt-2 text-gray-600">
            Modifica los datos del comportamiento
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
                Nombre del Comportamiento *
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
                placeholder="Ej: Trabajo en Equipo"
              />
            </div>

            <div>
              <label
                htmlFor="descripcion"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Descripción *
              </label>
              <textarea
                id="descripcion"
                required
                rows={4}
                value={formData.descripcion}
                onChange={(e) =>
                  setFormData({ ...formData, descripcion: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Describe este comportamiento..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Icono *
              </label>
              
              {formData.iconoUrl ? (
                <div className="space-y-4">
                  {/* Preview del icono seleccionado */}
                  <div className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
                    {isGalleryIcon(formData.iconoUrl) ? (
                      <div className="w-24 h-24 flex items-center justify-center border-2 border-blue-600 rounded-lg bg-blue-50">
                        {(() => {
                          const iconName = getIconNameFromUrl(formData.iconoUrl);
                          const icon = iconName ? getIconByName(iconName) : null;
                          const IconComponent = icon?.component;
                          const iconColor = icon?.color || "blue";
                          const colorClasses = {
                            blue: "bg-blue-100 text-blue-600",
                            green: "bg-green-100 text-green-600",
                            purple: "bg-purple-100 text-purple-600",
                            orange: "bg-orange-100 text-orange-600",
                            pink: "bg-pink-100 text-pink-600",
                          };
                          return IconComponent ? (
                            <div className={`w-20 h-20 rounded-xl flex items-center justify-center ${colorClasses[iconColor]}`}>
                              <IconComponent className="w-10 h-10" />
                            </div>
                          ) : (
                            <div className="text-blue-600 text-sm">Icono</div>
                          );
                        })()}
                      </div>
                    ) : (
                      <img
                        src={formData.iconoUrl}
                        alt="Preview"
                        className="w-24 h-24 rounded border border-gray-300 object-cover"
                      />
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-700 mb-1">
                        Icono seleccionado
                      </p>
                      <p className="text-xs text-gray-500 mb-3">
                        {isGalleryIcon(formData.iconoUrl)
                          ? `Galería: ${getIconNameFromUrl(formData.iconoUrl)?.replace("Icon", "")}`
                          : "Icono personalizado"}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, iconoUrl: "" });
                          setIconTab("gallery");
                          if (fileInputRef.current) {
                            fileInputRef.current.value = "";
                          }
                        }}
                        className="text-sm px-4 py-2 text-white rounded-md transition-colors font-medium flex items-center gap-2"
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
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Cambiar icono
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Tabs: Galería | Subir personalizado */}
                  <div className="flex border-b border-gray-200">
                    <button
                      type="button"
                      onClick={() => setIconTab("gallery")}
                      className={`px-4 py-2 font-medium text-sm transition-colors ${
                        iconTab === "gallery"
                          ? "border-b-2 border-blue-600 text-blue-600"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      Galería
                    </button>
                    <button
                      type="button"
                      onClick={() => setIconTab("upload")}
                      className={`px-4 py-2 font-medium text-sm transition-colors ${
                        iconTab === "upload"
                          ? "border-b-2 border-blue-600 text-blue-600"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      Subir personalizado
                    </button>
                  </div>

                  {/* Contenido según el tab seleccionado */}
                  {iconTab === "gallery" ? (
                    <IconGallery
                      onSelectIcon={(iconUrl, iconName) => {
                        setFormData({ ...formData, iconoUrl: iconUrl });
                      }}
                      selectedIconUrl={formData.iconoUrl}
                    />
                  ) : (
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                        id="icono-upload"
                      />
                      <label
                        htmlFor="icono-upload"
                        className="cursor-pointer inline-block px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                      >
                        {uploading ? "Subiendo..." : "Subir Icono"}
                      </label>
                      <p className="text-xs text-gray-500 mt-2">
                        Formatos aceptados: JPG, PNG, SVG (máx. 5MB)
                      </p>
                    </div>
                  )}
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
              disabled={loading || !formData.iconoUrl}
              className="px-4 py-2 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              style={{
                backgroundColor: (loading || !formData.iconoUrl) ? "#9CA3AF" : styles.primary,
              }}
              onMouseEnter={(e) => {
                if (!loading && formData.iconoUrl) {
                  e.currentTarget.style.backgroundColor = styles.primaryHover;
                }
              }}
              onMouseLeave={(e) => {
                if (!loading && formData.iconoUrl) {
                  e.currentTarget.style.backgroundColor = styles.primary;
                }
              }}
            >
              {loading ? "Guardando..." : "Guardar Cambios"}
            </button>
          </div>
        </form>
      </main>
    </Layout>
  );
}

