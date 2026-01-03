"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Layout from "@/components/Layout";
import StatsCard from "@/components/StatsCard";
import Link from "next/link";
import ComportamientoIcon from "@/components/ComportamientoIcon";
import { useToast } from "@/contexts/ToastContext";
import ConfirmModal from "@/components/ConfirmModal";

export default function XalengeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const xalengeId = params.id as string;

  const [xalenge, setXalenge] = useState<any>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [destaques, setDestaques] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const { showToast } = useToast();
  const [confirmModerar, setConfirmModerar] = useState<{
    isOpen: boolean;
    destaqueId: string;
    motivo: string;
  }>({
    isOpen: false,
    destaqueId: "",
    motivo: "",
  });
  const [confirmAnular, setConfirmAnular] = useState<{
    isOpen: boolean;
    destaqueId: string;
  }>({
    isOpen: false,
    destaqueId: "",
  });
  const [processingAction, setProcessingAction] = useState<"aprobar" | "moderar" | "anular" | null>(null);
  const [processingDestaqueId, setProcessingDestaqueId] = useState<string | null>(null);
  const [confirmDeleteMember, setConfirmDeleteMember] = useState<{
    isOpen: boolean;
    memberId: string;
    memberName: string;
  }>({
    isOpen: false,
    memberId: "",
    memberName: "",
  });
  const [editMemberModal, setEditMemberModal] = useState<{
    isOpen: boolean;
    member: any | null;
  }>({
    isOpen: false,
    member: null,
  });
  const [editFormData, setEditFormData] = useState({
    email: "",
    nombre: "",
    supervisorEmail: "",
    supervisorNombre: "",
  });
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{
    key: "nombre" | "email" | "status";
    direction: "asc" | "desc";
  }>({
    key: "nombre",
    direction: "asc",
  });
  const [deletingMemberId, setDeletingMemberId] = useState<string | null>(null);
  const [invitingMemberId, setInvitingMemberId] = useState<string | null>(null);
  const [highlightingMemberId, setHighlightingMemberId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          loadData();
        }
      });
  }, [xalengeId]);

  const loadData = async () => {
    try {
      // Cargar Xalenge
      const xalengeRes = await fetch(`/api/xalenges/${xalengeId}`);
      const xalengeData = await xalengeRes.json();
      setXalenge(xalengeData.xalenge);

      // Cargar TeamMembers
      const membersRes = await fetch(
        `/api/team-members?xalengeId=${xalengeId}`
      );
      const membersData = await membersRes.json();
      setTeamMembers(membersData.teamMembers || []);

      // Cargar Destaques
      const destaquesRes = await fetch(
        `/api/destaques?xalengeId=${xalengeId}`
      );
      const destaquesData = await destaquesRes.json();
      setDestaques(destaquesData.destaques || []);

      // Cargar estadísticas
      const statsRes = await fetch(`/api/stats?xalengeId=${xalengeId}`);
      const statsData = await statsRes.json();
      setStats(statsData.stats);
    } catch (error) {
      console.error("Error cargando datos:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInvitar = async (teamMemberId: string) => {
    setInvitingMemberId(teamMemberId);
    try {
      const res = await fetch("/api/team-members/invitar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamMemberId }),
      });

      const data = await res.json();

      if (res.ok) {
        showToast("Invitación enviada correctamente", "success");
        loadData(); // Recargar datos
      } else {
        showToast(data.error || "Error al enviar invitación", "error");
      }
    } catch (error) {
      console.error("Error invitando:", error);
      showToast("Error al enviar invitación", "error");
    } finally {
      setInvitingMemberId(null);
    }
  };

  const handleAprobar = async (destaqueId: string) => {
    setProcessingDestaqueId(destaqueId);
    setProcessingAction("aprobar");
    try {
      const res = await fetch(`/api/destaques/${destaqueId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "Aprobado" }),
      });

      const data = await res.json();

      if (res.ok) {
        showToast("Destaque aprobado correctamente", "success");
        loadData();
      } else {
        showToast(data.error || "Error al aprobar destaque", "error");
      }
    } catch (error) {
      console.error("Error aprobando:", error);
      showToast("Error al aprobar destaque", "error");
    } finally {
      setProcessingDestaqueId(null);
      setProcessingAction(null);
    }
  };

  const handleModerarClick = (destaqueId: string) => {
    setConfirmModerar({
      isOpen: true,
      destaqueId,
      motivo: "",
    });
  };

  const handleModerarConfirm = async () => {
    const { destaqueId, motivo } = confirmModerar;
    if (!motivo.trim()) {
      showToast("Debes ingresar un motivo de moderación", "warning");
      return;
    }

    setConfirmModerar({ isOpen: false, destaqueId: "", motivo: "" });
    setProcessingDestaqueId(destaqueId);
    setProcessingAction("moderar");

    try {
      const res = await fetch(`/api/destaques/${destaqueId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "Moderado",
          motivoModeracion: motivo,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        showToast("Destaque moderado correctamente", "success");
        loadData();
      } else {
        showToast(data.error || "Error al moderar destaque", "error");
      }
    } catch (error) {
      console.error("Error moderando:", error);
      showToast("Error al moderar destaque", "error");
    } finally {
      setProcessingDestaqueId(null);
      setProcessingAction(null);
    }
  };

  const handleAnularClick = (destaqueId: string) => {
    setConfirmAnular({
      isOpen: true,
      destaqueId,
    });
  };

  const handleAnularConfirm = async () => {
    const { destaqueId } = confirmAnular;
    setConfirmAnular({ isOpen: false, destaqueId: "" });
    setProcessingDestaqueId(destaqueId);
    setProcessingAction("anular");

    try {
      const res = await fetch(`/api/destaques/${destaqueId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "Anulado" }),
      });

      const data = await res.json();

      if (res.ok) {
        showToast("Destaque anulado correctamente", "success");
        loadData();
      } else {
        showToast(data.error || "Error al anular destaque", "error");
      }
    } catch (error) {
      console.error("Error anulando:", error);
      showToast("Error al anular destaque", "error");
    } finally {
      setProcessingDestaqueId(null);
      setProcessingAction(null);
    }
  };

  const handleDeleteMemberClick = (memberId: string, memberName: string) => {
    setConfirmDeleteMember({
      isOpen: true,
      memberId,
      memberName,
    });
  };

  const handleDeleteMemberConfirm = async () => {
    const { memberId } = confirmDeleteMember;
    setConfirmDeleteMember({ isOpen: false, memberId: "", memberName: "" });
    setDeletingMemberId(memberId);

    try {
      const res = await fetch(`/api/team-members/${memberId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok) {
        showToast("TeamMember eliminado correctamente", "success");
        loadData();
      } else {
        showToast(data.error || "Error al eliminar TeamMember", "error");
      }
    } catch (error) {
      console.error("Error eliminando TeamMember:", error);
      showToast("Error al eliminar TeamMember", "error");
    } finally {
      setDeletingMemberId(null);
    }
  };

  const handleEditMemberClick = (member: any) => {
    setEditFormData({
      email: member.email || "",
      nombre: member.nombre || "",
      supervisorEmail: member.supervisorEmail || "",
      supervisorNombre: member.supervisorNombre || "",
    });
    setEditMemberModal({
      isOpen: true,
      member,
    });
  };

  const handleEditMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMemberModal.member) return;

    setEditingMemberId(editMemberModal.member._id);

    try {
      const res = await fetch(`/api/team-members/${editMemberModal.member._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editFormData),
      });

      const data = await res.json();

      if (res.ok) {
        showToast("TeamMember actualizado correctamente", "success");
        setEditMemberModal({ isOpen: false, member: null });
        loadData();
      } else {
        showToast(data.error || "Error al actualizar TeamMember", "error");
      }
    } catch (error) {
      console.error("Error actualizando TeamMember:", error);
      showToast("Error al actualizar TeamMember", "error");
    } finally {
      setEditingMemberId(null);
    }
  };

  const handleSort = (key: "nombre" | "email" | "status") => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  // Filtrar el usuario actual de la lista (no mostrarse a sí mismo)
  const filteredTeamMembers = teamMembers.filter((member: any) => {
    return member.email.toLowerCase() !== user?.email?.toLowerCase();
  });

  const sortedTeamMembers = [...filteredTeamMembers].sort((a, b) => {
    const aValue = a[sortConfig.key]?.toLowerCase() || "";
    const bValue = b[sortConfig.key]?.toLowerCase() || "";
    
    if (sortConfig.direction === "asc") {
      return aValue.localeCompare(bValue);
    } else {
      return bValue.localeCompare(aValue);
    }
  });

  const isTeamMember = user?.rolesContextuales?.xalengesComoTeamMember?.includes(xalengeId);

  const canManageMembers =
    user?.rolesContextuales?.xalengesComoTeamAdmin?.includes(xalengeId) ||
    user?.isSuperAdmin ||
    user?.rolesContextuales?.organizacionesComoOrgAdmin?.some(
      (orgId: string) =>
        xalenge?.organizacion?._id === orgId ||
        xalenge?.organizacion === orgId
    );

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

  if (!xalenge) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600">Xalenge no encontrado</p>
          </div>
        </div>
      </Layout>
    );
  }

  const destaquesPendientes = destaques.filter(
    (d) => d.status === "Propuesto"
  );

  return (
    <Layout>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors mb-4"
          >
            Volver
          </button>
          <h1 className="text-3xl font-bold text-gray-900">{xalenge.nombre}</h1>
        </div>

        {/* Estadísticas */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <StatsCard
              title="Miembros"
              value={stats.totalMiembros || 0}
              color="blue"
            />
            <StatsCard
              title="Destaques"
              value={stats.totalDestaques || 0}
              color="purple"
            />
            <StatsCard
              title="Esta Semana"
              value={stats.destaquesSemana || 0}
              color="green"
            />
            <StatsCard
              title="Pendientes"
              value={destaquesPendientes.length}
              color="yellow"
            />
          </div>
        )}

        {/* Destaques Pendientes (TeamAdmin) */}
        {user?.rolesContextuales?.xalengesComoTeamAdmin?.includes(xalengeId) && destaquesPendientes.length > 0 && (
          <div className="bg-white rounded-lg shadow mb-8">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                Destaques Pendientes de Moderación
              </h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {destaquesPendientes.map((destaque: any) => {
                  const isProcessing = processingDestaqueId === destaque._id;
                  
                  return (
                  <div
                    key={destaque._id}
                    className={`border border-gray-200 rounded-lg p-4 relative ${isProcessing ? "opacity-50" : ""}`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="text-sm text-gray-500">
                          <strong>{destaque.destacadoPor?.nombre}</strong> destacó a{" "}
                          <strong>{destaque.destacadoA?.nombre}</strong>
                        </p>
                        <p className="mt-2 text-gray-700">{destaque.descripcion}</p>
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
                      <div className="flex space-x-2 ml-4">
                        <button
                          onClick={() => handleAprobar(destaque._id)}
                          disabled={isProcessing}
                          className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Aprobar
                        </button>
                        <button
                          onClick={() => handleModerarClick(destaque._id)}
                          disabled={isProcessing}
                          className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Moderar
                        </button>
                        <button
                          onClick={() => handleAnularClick(destaque._id)}
                          disabled={isProcessing}
                          className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Anular
                        </button>
                      </div>
                    </div>
                    {isProcessing && (
                      <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10 rounded-lg">
                        <div className="flex items-center gap-2">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                          <span className="text-sm text-gray-600">
                            {processingAction === "aprobar"
                              ? "Aprobando..."
                              : processingAction === "moderar"
                              ? "Moderando..."
                              : processingAction === "anular"
                              ? "Anulando..."
                              : "Procesando..."}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TeamMembers */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {canManageMembers ? "TeamMembers" : "Compañeros del Equipo"}
              </h2>
              {!canManageMembers && teamMembers.length > 0 && (
                <p className="text-sm text-gray-500 mt-1">
                  Puedes destacar a cualquiera de estos compañeros por sus comportamientos destacados
                </p>
              )}
            </div>
            {canManageMembers && (
              <Link
                href={`/dashboard/xalenges/${xalengeId}/team-members/nuevo`}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
              >
                + Nuevo TeamMember
              </Link>
            )}
          </div>
          <div className="p-6">
            {teamMembers.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">
                  {canManageMembers 
                    ? "No hay TeamMembers agregados aún"
                    : "Aún no hay miembros en este equipo"}
                </p>
                {!canManageMembers && (
                  <p className="text-sm text-gray-400">
                    Cuando haya miembros, podrás destacar sus comportamientos destacados
                  </p>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort("nombre")}
                      >
                        <div className="flex items-center gap-2">
                          Nombre
                          {sortConfig.key === "nombre" && (
                            <span className="text-gray-400">
                              {sortConfig.direction === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </div>
                      </th>
                      <th
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort("email")}
                      >
                        <div className="flex items-center gap-2">
                          Email
                          {sortConfig.key === "email" && (
                            <span className="text-gray-400">
                              {sortConfig.direction === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </div>
                      </th>
                      <th
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort("status")}
                      >
                        <div className="flex items-center gap-2">
                          Estado
                          {sortConfig.key === "status" && (
                            <span className="text-gray-400">
                              {sortConfig.direction === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </div>
                      </th>
                      {(canManageMembers || isTeamMember) && (
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Acciones
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {sortedTeamMembers.map((member: any) => {
                      const isActionLoading =
                        invitingMemberId === member._id ||
                        editingMemberId === member._id ||
                        deletingMemberId === member._id ||
                        highlightingMemberId === member._id;
                      
                      return (
                      <tr
                        key={member._id}
                        className={`relative ${isActionLoading ? "opacity-50" : ""}`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {member.nombre}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-500">
                            {member.email}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              member.status === "Invitado"
                                ? "bg-green-100 text-green-800"
                                : member.status === "Creado"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {member.status}
                          </span>
                        </td>
                        {(canManageMembers || isTeamMember) && (
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex justify-end gap-2">
                              {isTeamMember && !canManageMembers && (
                                <Link
                                  href={`/dashboard/destaques/nuevo?xalengeId=${xalengeId}&destacadoAId=${member._id}`}
                                  onClick={() => setHighlightingMemberId(member._id)}
                                  className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                  title="Destacar a este compañero"
                                >
                                  Destacar
                                </Link>
                              )}
                              {canManageMembers && (
                                <>
                                  {member.status === "Creado" && (
                                    <button
                                      onClick={() => handleInvitar(member._id)}
                                      disabled={isActionLoading}
                                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                      title="Invitar"
                                    >
                                      {invitingMemberId === member._id
                                        ? "Enviando..."
                                        : "Invitar"}
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleEditMemberClick(member)}
                                    disabled={isActionLoading}
                                    className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    title="Editar"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleDeleteMemberClick(member._id, member.nombre)
                                    }
                                    disabled={isActionLoading}
                                    className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    title="Eliminar"
                                  >
                                    {deletingMemberId === member._id
                                      ? "Eliminando..."
                                      : "Eliminar"}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                        {isActionLoading && (
                          <td
                            colSpan={(canManageMembers || isTeamMember) ? 4 : 3}
                            className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10"
                          >
                            <div className="flex items-center gap-2">
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                              <span className="text-sm text-gray-600">
                                {invitingMemberId === member._id
                                  ? "Enviando invitación..."
                                  : editingMemberId === member._id
                                  ? "Cargando..."
                                  : deletingMemberId === member._id
                                  ? "Eliminando..."
                                  : highlightingMemberId === member._id
                                  ? "Redirigiendo..."
                                  : "Procesando..."}
                              </span>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Destaques Aprobados */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              Destaques Aprobados
            </h2>
            {user?.rolesContextuales?.xalengesComoTeamMember?.includes(xalengeId) && (
              <Link
                href={`/dashboard/destaques/nuevo?xalengeId=${xalengeId}`}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
              >
                + Nuevo Destaque
              </Link>
            )}
          </div>
          <div className="p-6">
            {destaques.filter((d) => d.status === "Aprobado").length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No hay destaques aprobados aún
              </p>
            ) : (
              <div className="space-y-4">
                {destaques
                  .filter((d) => d.status === "Aprobado")
                  .map((destaque: any) => (
                    <div
                      key={destaque._id}
                      className="border border-gray-200 rounded-lg p-4"
                    >
                      <p className="text-sm text-gray-500 mb-2">
                        <strong>{destaque.destacadoPor?.nombre}</strong> destacó a{" "}
                        <strong>{destaque.destacadoA?.nombre}</strong>
                      </p>
                      <p className="text-gray-700">{destaque.descripcion}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {destaque.comportamientos?.map((comp: any) => (
                          <span
                            key={comp._id}
                            className="inline-flex items-center space-x-1 px-2 py-1 bg-blue-50 text-blue-700 rounded text-sm"
                          >
                            {comp.iconoUrl && (
                              <ComportamientoIcon
                                iconoUrl={comp.iconoUrl}
                                size="sm"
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
      </main>

      {/* Modal de Confirmación - Moderar */}
      <ConfirmModal
        isOpen={confirmModerar.isOpen}
        title="Moderar Destaque"
        message="Ingresa el motivo de moderación:"
        confirmText="Moderar"
        cancelText="Cancelar"
        confirmColor="yellow"
        onConfirm={handleModerarConfirm}
        onCancel={() => setConfirmModerar({ isOpen: false, destaqueId: "", motivo: "" })}
      >
        <div className="mt-4">
          <textarea
            value={confirmModerar.motivo}
            onChange={(e) =>
              setConfirmModerar({ ...confirmModerar, motivo: e.target.value })
            }
            placeholder="Motivo de moderación..."
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
            rows={3}
          />
        </div>
      </ConfirmModal>

      {/* Modal de Confirmación - Anular */}
      <ConfirmModal
        isOpen={confirmAnular.isOpen}
        title="Confirmar Anulación"
        message="¿Estás seguro de que quieres anular este destaque?\n\nEsta acción cambiará el estado del destaque a 'Anulado'."
        confirmText="Anular"
        cancelText="Cancelar"
        confirmColor="red"
        onConfirm={handleAnularConfirm}
        onCancel={() => setConfirmAnular({ isOpen: false, destaqueId: "" })}
      />

      {/* Modal de Confirmación - Eliminar TeamMember */}
      <ConfirmModal
        isOpen={confirmDeleteMember.isOpen}
        title="Confirmar Eliminación"
        message={`¿Estás seguro de que quieres eliminar a "${confirmDeleteMember.memberName}"?\n\nEsta acción eliminará permanentemente:\n- El TeamMember\n- Todos los Destaques donde participó (como destacadoPor o destacadoA)\n\nEsta acción no se puede deshacer.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        confirmColor="red"
        onConfirm={handleDeleteMemberConfirm}
        onCancel={() =>
          setConfirmDeleteMember({ isOpen: false, memberId: "", memberName: "" })
        }
      />

      {/* Modal de Edición - TeamMember */}
      {editMemberModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                Editar TeamMember
              </h2>
            </div>
            <form onSubmit={handleEditMemberSubmit} className="p-6">
              <div className="space-y-6">
                <div>
                  <label
                    htmlFor="edit-email"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Email *
                  </label>
                  <input
                    id="edit-email"
                    type="email"
                    required
                    value={editFormData.email}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, email: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-nombre"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Nombre *
                  </label>
                  <input
                    id="edit-nombre"
                    type="text"
                    required
                    value={editFormData.nombre}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, nombre: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-supervisorEmail"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Email del Supervisor *
                  </label>
                  <input
                    id="edit-supervisorEmail"
                    type="email"
                    required
                    value={editFormData.supervisorEmail}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        supervisorEmail: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-supervisorNombre"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Nombre del Supervisor *
                  </label>
                  <input
                    id="edit-supervisorNombre"
                    type="text"
                    required
                    value={editFormData.supervisorNombre}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        supervisorNombre: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="mt-8 flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() =>
                    setEditMemberModal({ isOpen: false, member: null })
                  }
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editingMemberId !== null}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {editingMemberId !== null
                    ? "Guardando..."
                    : "Guardar Cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}

