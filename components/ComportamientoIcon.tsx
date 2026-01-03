"use client";

import { isGalleryIcon, getIconNameFromUrl, getIconByName } from "@/lib/data/iconGallery";

interface ComportamientoIconProps {
  iconoUrl: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  showBackground?: boolean; // Si mostrar el fondo de color (por defecto false para mantener compatibilidad)
}

// Clases de color para los fondos de los iconos
const colorClasses = {
  blue: "bg-blue-100 text-blue-600",
  green: "bg-green-100 text-green-600",
  purple: "bg-purple-100 text-purple-600",
  orange: "bg-orange-100 text-orange-600",
  pink: "bg-pink-100 text-pink-600",
};

const sizeClasses = {
  sm: { icon: "w-4 h-4", box: "w-6 h-6" },
  md: { icon: "w-6 h-6", box: "w-10 h-10" },
  lg: { icon: "w-8 h-8", box: "w-16 h-16" },
};

export default function ComportamientoIcon({
  iconoUrl,
  className = "",
  size = "md",
  showBackground = false,
}: ComportamientoIconProps) {
  // Si es un icono de la galería, renderizar el componente de Heroicons
  if (isGalleryIcon(iconoUrl)) {
    const iconName = getIconNameFromUrl(iconoUrl);
    const icon = iconName ? getIconByName(iconName) : null;
    const IconComponent = icon?.component;

    if (IconComponent) {
      const iconColor = icon?.color || "blue";
      const colorClass = colorClasses[iconColor];
      const sizes = sizeClasses[size];

      // Si showBackground es true, mostrar con fondo de color (estilo galería)
      if (showBackground) {
        return (
          <div className={`${sizes.box} rounded-xl flex items-center justify-center ${colorClass} ${className}`}>
            <IconComponent
              className={sizes.icon}
              aria-label={iconName || "Icono"}
            />
          </div>
        );
      }

      // Por defecto, solo el icono sin fondo (compatibilidad con código existente)
      return (
        <IconComponent
          className={`${sizes.icon} ${colorClass.split(" ")[1]} ${className}`}
          aria-label={iconName || "Icono"}
        />
      );
    }
  }

  // Si es una URL de imagen (Cloudinary o personalizada), mostrar como imagen
  return (
    <img
      src={iconoUrl}
      alt="Icono de comportamiento"
      className={`${sizeClasses[size].icon} ${className} object-cover`}
    />
  );
}

