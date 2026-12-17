"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconBuilding,
  IconChart,
  IconComment,
  IconFile,
  IconGrid,
  IconImage,
  IconInbox,
  IconKey,
  IconNews,
  IconSpark,
} from "@/components/Icons";

const ITEMS = [
  { href: "/admin", label: "Painel", icon: IconGrid },
  { href: "/admin/apps", label: "Aplicações", icon: IconSpark },
  { href: "/admin/projetos", label: "Projetos", icon: IconFile },
  { href: "/admin/noticias", label: "Notícias", icon: IconNews },
  { href: "/admin/galeria", label: "Galeria", icon: IconImage },
  { href: "/admin/empresa", label: "Empresa", icon: IconBuilding },
  { href: "/admin/mensagens", label: "Mensagens", icon: IconInbox },
  { href: "/admin/analitica", label: "Analítica", icon: IconChart },
  { href: "/admin/comentarios", label: "Comentários", icon: IconComment },
  { href: "/admin/seguranca", label: "Segurança", icon: IconKey },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="admin-nav" aria-label="Navegação da administração">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} className={active ? "active" : undefined}>
            <Icon />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
