import {
  IconBuilding,
  IconBuildingStore,
  IconClipboardList,
  IconCurrencyEuro,
  IconFileInvoice,
  IconFileText,
  IconReceipt,
  IconHelmet,
  IconLayoutDashboard,
  IconPackage,
  IconSettings,
  IconTool,
  IconTruck,
  IconUserCog,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";

export type TNavRoute = {
  path: string;
  label: string;
  icon: Icon;
  group: "main" | "maintenance";
  /** Solo para administradores: no sale en el menú ni se puede abrir. */
  adminOnly?: boolean;
};

/** Entradas del sidebar y títulos de sección (TitleSegment). */
export const ROUTES: TNavRoute[] = [
  {path: "/", label: "Inicio", icon: IconLayoutDashboard, group: "main"},
  {path: "/albaranes", label: "Albaranes de venta", icon: IconFileText, group: "main"},
  {
    path: "/albaranes-compra",
    label: "Albaranes de compra",
    icon: IconReceipt,
    group: "main",
  },
  {path: "/proformas", label: "Proformas", icon: IconFileInvoice, group: "main"},
  {
    path: "/partes-internos",
    label: "Partes internos",
    icon: IconClipboardList,
    group: "main",
  },
  {
    path: "/mantenimiento/clientes",
    label: "Clientes",
    icon: IconBuilding,
    group: "maintenance",
  },
  {
    path: "/mantenimiento/proveedores",
    label: "Proveedores",
    icon: IconBuildingStore,
    group: "maintenance",
  },
  {
    path: "/mantenimiento/obras",
    label: "Obras",
    icon: IconHelmet,
    group: "maintenance",
  },
  {
    path: "/mantenimiento/materiales",
    label: "Materiales",
    icon: IconPackage,
    group: "maintenance",
  },
  {
    path: "/mantenimiento/servicios",
    label: "Servicios",
    icon: IconTool,
    group: "maintenance",
  },
  {
    path: "/mantenimiento/tarifas",
    label: "Tarifas",
    icon: IconCurrencyEuro,
    group: "maintenance",
    adminOnly: true,
  },
  {
    path: "/mantenimiento/vehiculos",
    label: "Máquinas y vehículos",
    icon: IconTruck,
    group: "maintenance",
  },
  {
    path: "/mantenimiento/operarios",
    label: "Operarios",
    icon: IconUsers,
    group: "maintenance",
    adminOnly: true,
  },
  {
    path: "/mantenimiento/usuarios",
    label: "Usuarios",
    icon: IconUserCog,
    group: "maintenance",
    adminOnly: true,
  },
  {
    path: "/mantenimiento/configuracion",
    label: "Configuración",
    icon: IconSettings,
    group: "maintenance",
    adminOnly: true,
  },
];
