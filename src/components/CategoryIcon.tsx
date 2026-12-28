import {
  ArrowLeftRight,
  Bus,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  House,
  Plane,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Briefcase,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { Category } from "../categories";

const ICONS: Record<Category, LucideIcon> = {
  alimentacao: ShoppingCart,
  transporte: Bus,
  casa: House,
  saude: HeartPulse,
  lazer: Clapperboard,
  compras: ShoppingBag,
  subscricoes: Repeat,
  educacao: GraduationCap,
  viagens: Plane,
  salario: Briefcase,
  transferencias: ArrowLeftRight,
  outros: Wallet,
};

export function CategoryIcon({ category, size = 20 }: { category: Category; size?: number }) {
  const Icon = ICONS[category];
  return <Icon size={size} strokeWidth={2} aria-hidden="true" />;
}
