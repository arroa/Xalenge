"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
        } else {
          router.push("/auth/login");
        }
      })
      .catch(() => {
        router.push("/auth/login");
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  const handleHomeClick = () => {
    if (user?.homeUrl) {
      router.push(user.homeUrl);
    } else {
      router.push("/dashboard");
    }
  };

  // Determinar el rol más alto del usuario para mostrar en el header
  const getDisplayRole = () => {
    if (!user) return "";
    
    if (user.isSuperAdmin) {
      return "SuperAdmin";
    }
    
    const roles = user.rolesContextuales || {};
    
    if (roles.organizacionesComoOrgAdmin?.length > 0) {
      return "OrgAdmin";
    }
    
    if (roles.xalengesComoTeamAdmin?.length > 0) {
      return "TeamAdmin";
    }
    
    if (roles.xalengesComoTeamMember?.length > 0) {
      return "TeamMember";
    }
    
    return "";
  };

  const displayRole = getDisplayRole();

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-3">
              <button
                onClick={handleHomeClick}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                title="Ir al inicio"
              >
                <svg
                  className="w-6 h-6"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                </svg>
              </button>
              <h1 className="text-xl font-bold text-gray-900">Xalenge</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {user?.email}
                {displayRole && (
                  <span className="text-gray-400"> ({displayRole})</span>
                )}
              </span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </nav>
      <div className="pt-16">
        {children}
      </div>
    </div>
  );
}


