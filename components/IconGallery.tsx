"use client";

import { useState } from "react";
import { iconGallery, iconCategories, IconOption, getGalleryIconUrl } from "@/lib/data/iconGallery";

interface IconGalleryProps {
  onSelectIcon: (iconUrl: string, iconName: string) => void;
  selectedIconUrl?: string;
}

// Clases de color para los fondos de los iconos (inspirado en el diseño de Gemini)
const colorClasses = {
  blue: "bg-blue-100 text-blue-600",
  green: "bg-green-100 text-green-600",
  purple: "bg-purple-100 text-purple-600",
  orange: "bg-orange-100 text-orange-600",
  pink: "bg-pink-100 text-pink-600",
};

// Color por defecto si no se especifica
const defaultColor = "blue";

export default function IconGallery({ onSelectIcon, selectedIconUrl }: IconGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<typeof iconCategories[number]>(iconCategories[0]);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredIcons = iconGallery[selectedCategory].filter((icon) =>
    icon.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleIconClick = (icon: IconOption) => {
    const iconUrl = getGalleryIconUrl(icon.name);
    onSelectIcon(iconUrl, icon.name);
  };

  return (
    <div className="space-y-4">
      {/* Búsqueda */}
      <div>
        <input
          type="text"
          placeholder="Buscar icono..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Categorías */}
      <div className="flex flex-wrap gap-2">
        {iconCategories.map((category) => (
          <button
            key={category}
            onClick={() => {
              setSelectedCategory(category);
              setSearchTerm("");
            }}
            className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
              selectedCategory === category
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Grid de Iconos */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-h-96 overflow-y-auto p-2">
        {filteredIcons.length === 0 ? (
          <div className="col-span-full text-center text-gray-500 py-8">
            No se encontraron iconos
          </div>
        ) : (
          filteredIcons.map((icon) => {
            const IconComponent = icon.component;
            const iconUrl = getGalleryIconUrl(icon.name);
            const isSelected = selectedIconUrl === iconUrl;
            const iconColor = icon.color || defaultColor;
            const colorClass = colorClasses[iconColor];

            return (
              <button
                key={icon.name}
                onClick={() => handleIconClick(icon)}
                className={`
                  flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all
                  transform hover:scale-105 hover:shadow-lg
                  ${
                    isSelected
                      ? "border-blue-600 bg-blue-50 shadow-md"
                      : "border-gray-200 hover:border-blue-400 bg-white"
                  }
                `}
                title={icon.name}
              >
                {/* Caja de color para el icono (inspirado en Gemini) */}
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3 ${colorClass}`}>
                  <IconComponent className="w-8 h-8" />
                </div>
                <span className="text-xs font-medium text-gray-700 truncate w-full text-center">
                  {icon.name.replace("Icon", "")}
                </span>
              </button>
            );
          })
        )}
      </div>

      {selectedIconUrl && (
        <div className="text-sm text-gray-600">
          Icono seleccionado: {selectedIconUrl.replace("gallery://", "")}
        </div>
      )}
    </div>
  );
}

