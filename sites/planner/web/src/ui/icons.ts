import {
  BookOpen, Briefcase, Brush, Car, Code, Dumbbell, Folder, Gamepad2, GraduationCap, Heart, House, Languages,
  Lightbulb, Music, Plane, ShoppingCart, Sparkles, Trees, Users, Utensils, Wallet, Wrench,
} from '@lucide/vue'
import type { Component } from 'vue'

/** Значки типов задач: ключ хранится в areas.icon. Набор закрытый, чтобы в сборку не попал весь lucide. */
export const AREA_ICONS: Record<string, Component> = {
  dumbbell: Dumbbell, 'book-open': BookOpen, wrench: Wrench, code: Code, languages: Languages,
  'graduation-cap': GraduationCap, briefcase: Briefcase, house: House, heart: Heart, users: Users,
  wallet: Wallet, 'shopping-cart': ShoppingCart, utensils: Utensils, plane: Plane, car: Car, music: Music,
  brush: Brush, 'gamepad-2': Gamepad2, lightbulb: Lightbulb, sparkles: Sparkles, trees: Trees, folder: Folder,
}

export const areaIcon = (name: string | null | undefined): Component => AREA_ICONS[name ?? ''] ?? Folder
