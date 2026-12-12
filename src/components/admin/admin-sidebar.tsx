"use client";

import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight, ChevronsUpDown, CircleCheck, CircleX, ClipboardList, Clock, LayoutDashboard, LogOut, ShieldCheck,
} from "lucide-react";
import { logout } from "@/app/admin/actions";
import type { MissionStatus } from "@/lib/missions";
import { type Key, useT } from "@/lib/i18n";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type Tab = "all" | MissionStatus;

const MISSION_NAV: { tab: Tab; label: Key; icon: React.ComponentType }[] = [
  { tab: "all", label: "tab.all", icon: ClipboardList },
  { tab: "Pending", label: "tab.Pending", icon: Clock },
  { tab: "Approved", label: "tab.Approved", icon: CircleCheck },
  { tab: "Rejected", label: "tab.Rejected", icon: CircleX },
];

export function AdminSidebar({
  tab, counts, onTab, onOverview,
}: { tab: Tab; counts: Record<Tab, number>; onTab: (t: Tab) => void; onOverview: () => void }) {
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const lenis = useLenis();
  const { t, rtl } = useT();
  // Freeze page scrolling behind the mobile drawer.
  useEffect(() => {
    if (!lenis || !isMobile) return;
    if (openMobile) lenis.stop();
    else lenis.start();
  }, [lenis, isMobile, openMobile]);
  const logoutForm = useRef<HTMLFormElement>(null);
  const go = (fn: () => void) => () => {
    fn();
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" variant="inset" side={rtl ? "right" : "left"}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" onClick={go(onOverview)} tooltip={t("side.planner")} className="data-[state=open]:bg-sidebar-accent">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border bg-white">
                <Image src="/emblem.png" alt={t("brand.emblem")} width={176} height={168} className="h-auto w-6" />
              </span>
              <span className="grid min-w-0 flex-1 text-start leading-tight">
                <b className="truncate text-sm font-semibold">{t("side.planner")}</b>
                <small className="truncate text-xs text-muted-foreground">{t("brand.short")}</small>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("side.overview")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip={t("side.dashboard")} onClick={go(onOverview)}>
                  <LayoutDashboard />
                  <span>{t("side.dashboard")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t("side.missions")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {MISSION_NAV.map(({ tab: k, label, icon: Icon }) => (
                <SidebarMenuItem key={k}>
                  <SidebarMenuButton tooltip={t(label)} isActive={tab === k} onClick={go(() => onTab(k))}>
                    <Icon />
                    <span>{t(label)}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>{counts[k]}</SidebarMenuBadge>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t("side.public")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip={t("side.form")}>
                  <Link href="/">
                    <ArrowUpRight className="rtl:-scale-x-100" />
                    <span>{t("side.form")}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <form ref={logoutForm} action={logout} hidden />
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" tooltip={t("side.account")} className="data-[state=open]:bg-sidebar-accent">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-900 text-xs font-semibold text-white">AD</span>
                  <span className="grid min-w-0 flex-1 text-start leading-tight">
                    <b className="truncate text-sm font-medium">{t("side.admin")}</b>
                    <small className="truncate text-xs text-muted-foreground">{t("side.adminDept")}</small>
                  </span>
                  <ChevronsUpDown className="ms-auto" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "top" : rtl ? "left" : "right"} align="end" sideOffset={8} className="w-60 rounded-xl">
                <DropdownMenuLabel className="flex items-center gap-2.5 py-2 font-normal">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-900 text-xs font-semibold text-white">AD</span>
                  <span className="grid leading-tight">
                    <b className="text-sm font-medium text-foreground">{t("side.admin")}</b>
                    <small className="text-xs text-muted-foreground">{t("side.session")}</small>
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem asChild>
                    <Link href="/"><ArrowUpRight className="rtl:-scale-x-100" /> {t("side.openForm")}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled>
                    <ShieldCheck /> {t("side.secured")}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => logoutForm.current?.requestSubmit()}>
                  <LogOut className="rtl:-scale-x-100" /> {t("side.signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
