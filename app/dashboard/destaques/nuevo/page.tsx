"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Layout from "@/components/Layout";
import ComportamientoIcon from "@/components/ComportamientoIcon";

function NuevoDestaqueContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const xalengeId = searchParams.get("xalengeId");
  const destacadoAIdFromUrl = searchParams.get("destacadoAId");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [xalenge, setXalenge] = useState<any>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [formData, setFormData] = useState({
    destacadoAId: destacadoAIdFromUrl || "",
    comportamientos: [] as string[],
    descripcion: "",
  });

  useEffect(() => {
    if (xalengeId) {
      loadData();
    }
  }, [xalengeId]);

  const loadData = async () => {
    try {
      // Cargar Xalenge
      const xalengeRes = await fetch(`/api/xalenges/${xalengeId}`);
      const xalengeData = await xalengeRes.json();
      setXalenge(xalengeData.xalenge);

      // Cargar TeamMembers (excluyendo al usuario actual)
      const membersRes = await fetch(
        `/api/team-members?xalengeId=${xalengeId}&status=Invitado`
      );
      const membersData = await membersRes.json();
      setTeamMembers(membersData.teamMembers || []);
      
      // Si hay un destacadoAId en la URL, encontrar y mostrar ese miembro
      if (destacadoAIdFromUrl) {
        const member = membersData.teamMembers?.find(
          (m: any) => m._id === destacadoAIdFromUrl
        );
        if (member) {
          setSelectedMember(member);
          setFormData((prev) => ({
            ...prev,
            destacadoAId: destacadoAIdFromUrl,
          }));
        }
      }
    } catch (error) {
      console.error("Error cargando datos:", error);
    }
  };

  const toggleComportamiento = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      comportamientos: prev.comportamientos.includes(id)
        ? prev.comportamientos.filter((c) => c !== id)
        : [...prev.comportamientos, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (formData.comportamientos.length === 0) {
      setError("Debes seleccionar al menos un comportamiento");
      setLoading(false);
      return;
    }

    if (formData.comportamientos.length > 5) {
      setError("Máximo 5 comportamientos");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/destaques", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          xalengeId,
          destacadoAId: formData.destacadoAId,
          comportamientos: formData.comportamientos,
          descripcion: formData.descripcion,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al crear destaque");
      }

      router.push(`/dashboard/xalenges/${xalengeId}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!xalenge) {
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
            Destacar a un Compañero
          </h1>
          <p className="mt-2 text-gray-600">Xalenge: {xalenge.nombre}</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-6">
            {destacadoAIdFromUrl && selectedMember ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Destacar a *
                </label>
                <div className="w-full px-4 py-3 border border-gray-300 rounded-md bg-gray-50">
                  <p className="text-gray-900 font-medium">
                    {selectedMember.nombre}
                  </p>
                  <p className="text-sm text-gray-500">{selectedMember.email}</p>
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="destacadoA"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Destacar a *
                </label>
                <select
                  id="destacadoA"
                  required
                  value={formData.destacadoAId}
                  onChange={(e) =>
                    setFormData({ ...formData, destacadoAId: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Selecciona un compañero</option>
                  {teamMembers.map((member: any) => (
                    <option key={member._id} value={member._id}>
                      {member.nombre} ({member.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Comportamientos (selecciona 1-5) *
              </label>
              {xalenge.comportamientos?.length === 0 ? (
                <p className="text-gray-500 text-sm">
                  No hay comportamientos disponibles en este Xalenge
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {xalenge.comportamientos?.map((comp: any) => (
                    <div
                      key={comp._id}
                      onClick={() => toggleComportamiento(comp._id)}
                      className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                        formData.comportamientos.includes(comp._id)
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        {comp.iconoUrl && (
                          <ComportamientoIcon
                            iconoUrl={comp.iconoUrl}
                            size="lg"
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
                        {formData.comportamientos.includes(comp._id) && (
                          <div className="text-blue-600 text-xl">✓</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-2 text-sm text-gray-500">
                Seleccionados: {formData.comportamientos.length}/5
              </p>
            </div>

            <div>
              <label
                htmlFor="descripcion"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                ¿Por qué lo destacas? *
              </label>
              <textarea
                id="descripcion"
                required
                rows={6}
                value={formData.descripcion}
                onChange={(e) =>
                  setFormData({ ...formData, descripcion: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Describe por qué destacas este comportamiento..."
              />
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
              disabled={
                loading ||
                formData.comportamientos.length === 0 ||
                !formData.destacadoAId
              }
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Enviando..." : "Destacar"}
            </button>
          </div>
        </form>
      </main>
    </Layout>
  );
}

export default function NuevoDestaquePage() {
  return (
    <Suspense
      fallback={
        <Layout>
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Cargando...</p>
            </div>
          </div>
        </Layout>
      }
    >
      <NuevoDestaqueContent />
    </Suspense>
  );
}


