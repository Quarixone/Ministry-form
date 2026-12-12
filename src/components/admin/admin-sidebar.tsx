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
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type Tab = "all" | MissionStatus;

const MISSION_NAV: { tab: Tab; label: string; icon: React.ComponentType }[] = [
  { tab: "all", label: "All missions", icon: ClipboardList },
  { tab: "Pending", label: "Pending review", icon: Clock },
  { tab: "Approved", label: "Approved", icon: CircleCheck },
  { tab: "Rejected", label: "Rejected", icon: CircleX },
];

export function AdminSidebar({
  tab, counts, onTab, onOverview,
}: { tab: Tab; counts: Record<Tab, number>; onTab: (t: Tab) => void; onOverview: () => void }) {
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const lenis = useLenis();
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
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" onClick={go(onOverview)} tooltip="Mission planner" className="data-[state=open]:bg-sidebar-accent">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border bg-white">
                <Image src="/emblem.png" alt="State of Kuwait emblem" width={176} height={168} className="h-auto w-6" />
              </span>
              <span className="grid min-w-0 flex-1 text-left leading-tight">
                <b className="truncate text-sm font-semibold">Mission Planner</b>
                <small className="truncate text-xs text-muted-foreground">Ministry of Electricity &amp; Water</small>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Overview</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Dashboard" onClick={go(onOverview)}>
                  <LayoutDashboard />
                  <span>Dashboard</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Missions</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {MISSION_NAV.map(({ tab: t, label, icon: Icon }) => (
                <SidebarMenuItem key={t}>
                  <SidebarMenuButton tooltip={label} isActive={tab === t} onClick={go(() => onTab(t))}>
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>{counts[t]}</SidebarMenuBadge>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Public</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Mission form">
                  <Link href="/">
                    <ArrowUpRight />
                    <span>Mission form</span>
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
                <SidebarMenuButton size="lg" tooltip="Account" className="data-[state=open]:bg-sidebar-accent">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-900 text-xs font-semibold text-white">AD</span>
                  <span className="grid min-w-0 flex-1 text-left leading-tight">
                    <b className="truncate text-sm font-medium">Administrator</b>
                    <small className="truncate text-xs text-muted-foreground">Contracts &amp; Maintenance</small>
                  </span>
                  <ChevronsUpDown className="ml-auto" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" sideOffset={8} className="w-60 rounded-xl">
                <DropdownMenuLabel className="flex items-center gap-2.5 py-2 font-normal">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-900 text-xs font-semibold text-white">AD</span>
                  <span className="grid leading-tight">
                    <b className="text-sm font-medium text-foreground">Administrator</b>
                    <small className="text-xs text-muted-foreground">Signed in · 8 h session</small>
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem asChild>
                    <Link href="/"><ArrowUpRight /> Open mission form</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled>
                    <ShieldCheck /> Session secured
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => logoutForm.current?.requestSubmit()}>
                  <LogOut /> Sign out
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
