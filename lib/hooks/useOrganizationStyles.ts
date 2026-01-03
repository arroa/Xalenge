"use client";

import { useOrganizationColors } from "@/contexts/OrganizationColorContext";

/**
 * Hook para obtener estilos basados en la paleta de colores de la organización
 */
export function useOrganizationStyles() {
  const { colorPalette } = useOrganizationColors();

  // Colores por defecto si no hay paleta
  const defaultPrimary = "#3B82F6"; // blue-600
  const defaultSecondary = "#8B5CF6"; // purple-500
  const defaultAccent = "#10B981"; // green-500

  const primary = colorPalette?.primary || defaultPrimary;
  const secondary = colorPalette?.secondary || defaultSecondary;
  const accent = colorPalette?.accent || defaultAccent;

  // Función para obtener el color hover (oscurecer un 10%)
  const darkenColor = (color: string, percent: number = 10): string => {
    // Convertir hex a RGB
    const hex = color.replace("#", "");
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    // Oscurecer
    const newR = Math.max(0, Math.floor(r * (1 - percent / 100)));
    const newG = Math.max(0, Math.floor(g * (1 - percent / 100)));
    const newB = Math.max(0, Math.floor(b * (1 - percent / 100)));

    // Convertir de vuelta a hex
    return `#${newR.toString(16).padStart(2, "0")}${newG.toString(16).padStart(2, "0")}${newB.toString(16).padStart(2, "0")}`;
  };

  const primaryHover = darkenColor(primary, 10);
  const secondaryHover = darkenColor(secondary, 10);
  const accentHover = darkenColor(accent, 10);

  return {
    primary,
    secondary,
    accent,
    primaryHover,
    secondaryHover,
    accentHover,
    // Estilos inline para botones
    buttonPrimary: {
      backgroundColor: primary,
      color: "#ffffff",
    },
    buttonPrimaryHover: {
      backgroundColor: primaryHover,
    },
    buttonSecondary: {
      backgroundColor: secondary,
      color: "#ffffff",
    },
    buttonSecondaryHover: {
      backgroundColor: secondaryHover,
    },
    buttonAccent: {
      backgroundColor: accent,
      color: "#ffffff",
    },
    buttonAccentHover: {
      backgroundColor: accentHover,
    },
  };
}

