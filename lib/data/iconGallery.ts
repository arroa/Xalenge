/**
 * Configuración de la Galería de Iconos para Comportamientos
 * 
 * Usa iconos de Heroicons (ya instalado) organizados por categorías
 * Los iconos se renderizan dinámicamente desde @heroicons/react
 */

import {
  // Trabajo en Equipo
  UsersIcon,
  UserGroupIcon,
  UserCircleIcon,
  // Liderazgo
  StarIcon,
  TrophyIcon,
  SparklesIcon,
  // Innovación
  LightBulbIcon,
  RocketLaunchIcon,
  BeakerIcon,
  // Comunicación
  ChatBubbleLeftRightIcon,
  MegaphoneIcon,
  // Responsabilidad
  ShieldCheckIcon,
  CheckCircleIcon,
  // Colaboración
  PuzzlePieceIcon,
  WrenchScrewdriverIcon,
  // Otros
  HeartIcon,
  FireIcon,
  BoltIcon,
} from "@heroicons/react/24/outline";

export interface IconOption {
  name: string;
  component: any; // Componente de Heroicons
  category: string;
  color?: "blue" | "green" | "purple" | "orange" | "pink"; // Color semántico para el fondo
}

export const iconCategories = [
  "Trabajo en Equipo",
  "Liderazgo",
  "Innovación",
  "Comunicación",
  "Responsabilidad",
  "Colaboración",
  "Otros",
] as const;

export type IconCategory = typeof iconCategories[number];

/**
 * Galería de iconos organizados por categorías
 */
export const iconGallery: Record<IconCategory, IconOption[]> = {
  "Trabajo en Equipo": [
    { name: "UsersIcon", component: UsersIcon, category: "Trabajo en Equipo", color: "blue" },
    { name: "UserGroupIcon", component: UserGroupIcon, category: "Trabajo en Equipo", color: "purple" },
    { name: "UserCircleIcon", component: UserCircleIcon, category: "Trabajo en Equipo", color: "blue" },
  ],
  "Liderazgo": [
    { name: "StarIcon", component: StarIcon, category: "Liderazgo", color: "orange" },
    { name: "TrophyIcon", component: TrophyIcon, category: "Liderazgo", color: "orange" },
    { name: "SparklesIcon", component: SparklesIcon, category: "Liderazgo", color: "pink" },
  ],
  "Innovación": [
    { name: "LightBulbIcon", component: LightBulbIcon, category: "Innovación", color: "orange" },
    { name: "RocketLaunchIcon", component: RocketLaunchIcon, category: "Innovación", color: "purple" },
    { name: "BeakerIcon", component: BeakerIcon, category: "Innovación", color: "green" },
  ],
  "Comunicación": [
    { name: "ChatBubbleLeftRightIcon", component: ChatBubbleLeftRightIcon, category: "Comunicación", color: "blue" },
    { name: "MegaphoneIcon", component: MegaphoneIcon, category: "Comunicación", color: "purple" },
  ],
  "Responsabilidad": [
    { name: "ShieldCheckIcon", component: ShieldCheckIcon, category: "Responsabilidad", color: "green" },
    { name: "CheckCircleIcon", component: CheckCircleIcon, category: "Responsabilidad", color: "green" },
  ],
  "Colaboración": [
    { name: "PuzzlePieceIcon", component: PuzzlePieceIcon, category: "Colaboración", color: "purple" },
    { name: "WrenchScrewdriverIcon", component: WrenchScrewdriverIcon, category: "Colaboración", color: "blue" },
  ],
  "Otros": [
    { name: "HeartIcon", component: HeartIcon, category: "Otros", color: "pink" },
    { name: "FireIcon", component: FireIcon, category: "Otros", color: "orange" },
    { name: "BoltIcon", component: BoltIcon, category: "Otros", color: "orange" },
  ],
};

/**
 * Obtiene todos los iconos en un array plano
 */
export function getAllIcons(): IconOption[] {
  return Object.values(iconGallery).flat();
}

/**
 * Busca un icono por nombre
 */
export function getIconByName(name: string): IconOption | undefined {
  return getAllIcons().find((icon) => icon.name === name);
}

/**
 * Genera una URL única para un icono de la galería
 * Formato: "gallery://{iconName}"
 * Esto permite distinguir entre iconos de galería y URLs de Cloudinary
 */
export function getGalleryIconUrl(iconName: string): string {
  return `gallery://${iconName}`;
}

/**
 * Verifica si una URL es de la galería
 */
export function isGalleryIcon(url: string): boolean {
  return url.startsWith("gallery://");
}

/**
 * Extrae el nombre del icono de una URL de galería
 */
export function getIconNameFromUrl(url: string): string | null {
  if (!isGalleryIcon(url)) return null;
  return url.replace("gallery://", "");
}

