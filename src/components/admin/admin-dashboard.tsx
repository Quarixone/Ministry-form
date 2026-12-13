"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLenis } from "lenis/react";
import { toast } from "sonner";
import {
  Building2, CalendarDays, Check, CircleCheck, CircleX, ClipboardList, Clock, Download, FileText,
  Inbox, MapPin, Paperclip, Plus, Search, Trash2, User, X, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type Key, useT } from "@/lib/i18n";
import { LangSwitch } from "@/components/lang-switch";
import {
  MONTHLY_TARGET, type Mission, type MissionFile, type MissionStatus, fileSize, fileUrl, fmtDate, isImage, missionsApi,
  useMissions, useToday,
} from "@/lib/missions";
import { CountUp, EASE } from "@/components/motion";
import { StatusBadge } from "@/components/status-badge";
import { AdminSidebar, type Tab } from "@/components/admin/admin-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const PAGE = 12;
const COORDS = /(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/;
const SPRING = { type: "spring", stiffness: 380, damping: 28 } as const;

/** Hover "pop": lift + deeper shadow. */
const pop =
  "rounded-2xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,.04)] transition-[box-shadow,border-color] duration-300 hover:border-zinc-300 hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,.28)]";

export function AdminDashboard({ defaultSidebarOpen = true }: { defaultSidebarOpen?: boolean }) {
  const today = useToday();
  const { missions, admin, error } = useMissions<Mission>();
  const router = useRouter();
  const lenis = useLenis();
  const reduce = useReducedMotion();
  const { t, locale, rtl, server, area, work } = useT();
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [activeId, setActiveId] = useState<string | null>(null);
  const known = useRef<Set<string> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const all = useMemo(() => (missions ?? []).slice().sort((a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id)), [missions]);
  const active = all.find((m) => m.id === activeId) ?? null;
  const thisMonth = today?.slice(0, 7) ?? "";
  const loading = missions === null || today === null;

  // Session expired (e.g. after 8 hours): go back to sign in.
  useEffect(() => {
    if (admin === false) router.replace("/admin/login");
  }, [admin, router]);

  useEffect(() => {
    if (error) toast.error(t("toast.loadFailed"), { id: "load-error", description: server(error) });
  }, [error, t, server]);

  // Announce missions that arrive while the dashboard is open.
  useEffect(() => {
    if (!missions) return;
    if (known.current) {
      const added = missions.filter((m) => !known.current!.has(m.id));
      if (added.length)
        toast.info(added.length > 1 ? t("toast.newMany", { n: added.length }) : t("toast.newOne"), {
          description: added.map((m) => `${m.ref} · ${area(m.area)}`).join(rtl ? "، " : ", "),
          action: added.length === 1 ? { label: t("toast.view"), onClick: () => setActiveId(added[0].id) } : undefined,
        });
    }
    known.current = new Set(missions.map((m) => m.id));
    // Only new arrivals should announce; a language switch must not re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missions]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Let the detail sheet scroll natively while open.
  useEffect(() => {
    if (!lenis) return;
    if (activeId !== null) lenis.stop();
    else lenis.start();
  }, [activeId, lenis]);

  const counts = useMemo(() => {
    const c = { all: all.length, Pending: 0, Approved: 0, Rejected: 0 } as Record<Tab, number>;
    all.forEach((m) => c[m.status]++);
    return c;
  }, [all]);
  const monthDays = useMemo(() => new Set(all.filter((m) => m.day.startsWith(thisMonth)).map((m) => m.day)).size, [all, thisMonth]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter(
      (m) =>
        (tab === "all" || m.status === tab) &&
        (!needle || [m.ref, m.area, area(m.area), m.engineer, m.reason, m.place, m.work, work(m.work)].some((v) => v.toLowerCase().includes(needle))),
    );
  }, [all, q, tab, area, work]);
  const shown = filtered.slice(0, limit);

  const chooseTab = (t: Tab) => {
    setTab(t);
    setLimit(PAGE);
    const el = document.getElementById("missions");
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) {
      if (lenis) lenis.scrollTo(el, { offset: -80 });
      else el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const setStatus = async (m: Mission, status: MissionStatus) => {
    try {
      await missionsApi.setStatus(m.id, status);
      toast.success(t(`toast.status${status}`), { description: `${m.ref} · ${area(m.area)}` });
    } catch (e) {
      toast.error(t("toast.updateFailed"), { description: e instanceof Error ? server(e.message) : undefined });
    }
  };

  const exportCsv = () => {
    const cols: [Key, (m: Mission) => string | number][] = [
      ["csv.ref", (m) => m.ref], ["csv.date", (m) => m.day], ["csv.work", (m) => work(m.work)], ["csv.area", (m) => area(m.area)],
      ["csv.engineer", (m) => m.engineer], ["csv.location", (m) => m.place], ["csv.gps", (m) => m.coords ?? ""], ["csv.reason", (m) => m.reason],
      ["csv.status", (m) => t(`status.${m.status}`)], ["csv.files", (m) => m.files.length], ["csv.submitted", (m) => m.createdAt ?? ""],
    ];
    const cell = (v: string | number) => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // avoid spreadsheet formula injection
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csv = [cols.map((c) => t(c[0])), ...filtered.map((m) => cols.map((c) => c[1](m)))].map((r) => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `missions-${today ?? "export"}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast.success(t("toast.exported"), { description: t("toast.exportedDesc", { n: filtered.length }) });
  };

  const kpis: { key: Tab; icon: React.ReactNode; tone: string }[] = [
    { key: "all", icon: <ClipboardList />, tone: "bg-primary text-white" },
    { key: "Pending", icon: <Clock />, tone: "bg-amber-100 text-amber-700" },
    { key: "Approved", icon: <CircleCheck />, tone: "bg-green-100 text-green-700" },
    { key: "Rejected", icon: <CircleX />, tone: "bg-red-100 text-red-700" },
  ];

  const tabLabel = t(`tab.${tab}`);
  const toTop = () => (lenis ? lenis.scrollTo(0, { duration: 0.9 }) : window.scrollTo({ top: 0, behavior: "smooth" }));

  return (
    <SidebarProvider defaultOpen={defaultSidebarOpen} className="bg-sidebar">
      <AdminSidebar tab={tab} counts={counts} onTab={chooseTab} onOverview={() => { chooseTab("all"); toTop(); }} />

      <SidebarInset className="min-w-0 bg-zinc-50 md:peer-data-[variant=inset]:border">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-zinc-50/90 px-3 backdrop-blur-md sm:px-5 md:rounded-t-xl">
          <SidebarTrigger className="-ms-1 size-9 rtl:-scale-x-100" />
          <Separator orientation="vertical" className="me-1 data-[orientation=vertical]:h-4" />
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="max-sm:hidden">
                <BreadcrumbLink asChild><button type="button" onClick={toTop}>{t("dash.admin")}</button></BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="max-sm:hidden" />
              <BreadcrumbItem className="max-sm:hidden"><span>{t("dash.dashboard")}</span></BreadcrumbItem>
              <BreadcrumbSeparator className="max-sm:hidden" />
              <BreadcrumbItem>
                <BreadcrumbPage className="truncate font-medium">{tabLabel}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <span className="ms-auto inline-flex h-7 shrink-0 items-center gap-2 rounded-full border bg-white px-2.5 text-xs text-muted-foreground">
            <i className="live-dot size-1.5 rounded-full bg-green-500" /> {t("dash.live")}
          </span>
          <LangSwitch />
        </header>

        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-5 px-3 pt-5 pb-16 sm:gap-6 sm:px-6 sm:pt-7 lg:px-8">
          {/* Title */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="flex flex-wrap items-end justify-between gap-4"
          >
            <div>
              <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{t("dash.dashboard")}</h1>
              <p className="mt-1 text-muted-foreground">
                {today ? fmtDate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, locale) : " "}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="h-10 rounded-xl px-4" onClick={exportCsv} disabled={!filtered.length}>
                <Download /> {t("dash.export")}
              </Button>
              <Button asChild className="h-10 rounded-xl px-4 hover:bg-primary/90">
                <Link href="/#register"><Plus /> {t("dash.new")}</Link>
              </Button>
            </div>
          </motion.div>

          {/* KPI pop cards — click to filter */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {kpis.map((k, i) => (
              <motion.button
                key={k.key}
                type="button"
                onClick={() => chooseTab(k.key)}
                initial={reduce ? false : { opacity: 0, y: 18, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                whileHover={reduce ? undefined : { y: -4 }}
                whileTap={{ scale: 0.97 }}
                transition={{ ...SPRING, delay: reduce ? 0 : 0.05 + i * 0.06 }}
                aria-pressed={tab === k.key}
                className={cn(pop, "p-4 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5", tab === k.key && "border-primary ring-1 ring-primary")}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={cn("grid size-10 place-items-center rounded-xl [&_svg]:size-5", k.tone)}>{k.icon}</span>
                  {tab === k.key && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-white">{t("kpi.showing")}</span>}
                </div>
                <div className="tabular mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                  <CountUp value={counts[k.key]} />
                </div>
                <p className="mt-1 text-sm font-medium">{t(`kpi.${k.key}`)}</p>
                <p className="text-xs text-muted-foreground">{t(`kpi.${k.key}Hint`)}</p>
              </motion.button>
            ))}
          </div>

          {/* Monthly target strip */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING, delay: reduce ? 0 : 0.3 }}
            className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-primary px-5 py-4 text-white"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-white/10"><CalendarDays className="size-5" /></span>
            <div>
              <p className="text-sm text-white/75">{t("dash.monthDays")}</p>
              <p className="tabular text-lg font-semibold">
                <CountUp value={monthDays} /> <span className="text-sm font-normal text-white/75">{t("dash.ofDays", { n: MONTHLY_TARGET })}</span>
              </p>
            </div>
            <div className="flex min-w-48 flex-1 basis-full items-center gap-4 sm:basis-auto">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                <motion.div className="h-full origin-left rounded-full bg-white rtl:origin-right" initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, monthDays / MONTHLY_TARGET) }} transition={{ duration: 1, ease: EASE }} />
              </div>
              <span className="tabular text-sm font-medium">{Math.round(Math.min(1, monthDays / MONTHLY_TARGET) * 100)}%</span>
            </div>
          </motion.div>

          {/* Missions */}
          <section id="missions" className="grid gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="me-auto text-lg font-semibold tracking-tight">{t("dash.missions")}</h2>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={searchRef}
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }}
                  placeholder={t("dash.search")}
                  className="h-10 rounded-xl bg-white ps-10 text-[15px] md:text-sm"
                />
                <kbd className="pointer-events-none absolute top-1/2 end-3 -translate-y-1/2 rounded border bg-zinc-50 px-1.5 font-mono text-[11px] text-muted-foreground max-sm:hidden">/</kbd>
              </div>
            </div>

            {/* Segmented tabs with a sliding pill */}
            <div className="grid w-full grid-cols-2 gap-1 rounded-xl border bg-white p-1 min-[480px]:grid-cols-4 sm:flex sm:w-fit">
              {(["all", "Pending", "Approved", "Rejected"] as Tab[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => chooseTab(key)}
                  className={cn("relative flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-lg px-1 text-[13px] font-medium transition-colors sm:px-3 sm:text-sm", tab === key ? "text-white" : "text-zinc-600 hover:text-foreground")}
                >
                  {tab === key && <motion.span layoutId="tab-pill" transition={SPRING} className="absolute inset-0 rounded-lg bg-primary" />}
                  <span className="relative truncate">{t(key === "all" ? "tab.allShort" : `tab.${key}`)}</span>
                  <span className={cn("tabular relative rounded-md px-1.5 text-xs max-sm:hidden", tab === key ? "bg-white/15" : "bg-zinc-100")}>{counts[key]}</span>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-52 animate-pulse rounded-2xl bg-zinc-200/60" />)}
              </div>
            ) : filtered.length === 0 ? (
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className={cn(pop, "grid justify-items-center gap-1.5 px-6 py-14 text-center text-muted-foreground")}>
                <span className="mb-1.5 grid size-12 place-items-center rounded-2xl bg-zinc-100 text-foreground"><Inbox className="size-5" /></span>
                <b className="text-[15px] font-medium text-foreground">{all.length ? t("dash.nothing") : t("dash.noMissions")}</b>
                {all.length ? t("dash.noMatch") : t("dash.willAppear")}
              </motion.div>
            ) : (
              <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {shown.map((m, i) => (
                    <MissionCard key={m.id} mission={m} index={i} onOpen={() => setActiveId(m.id)} onStatus={(s) => setStatus(m, s)} />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            {filtered.length > shown.length && (
              <Button variant="outline" className="h-10 justify-self-center rounded-xl bg-white px-5" onClick={() => setLimit((l) => l + PAGE)}>
                {t("dash.more", { n: filtered.length - shown.length })}
              </Button>
            )}
          </section>
        </div>
      </SidebarInset>

      <Sheet open={active !== null} onOpenChange={(o) => !o && setActiveId(null)}>
        <SheetContent side={rtl ? "left" : "right"} className="w-full gap-0 p-0 data-[side=left]:sm:max-w-[520px] data-[side=right]:sm:max-w-[520px]">
          {active && <MissionDetail mission={active} onStatus={(s) => setStatus(active, s)} onClose={() => setActiveId(null)} />}
        </SheetContent>
      </Sheet>
    </SidebarProvider>
  );
}

/* ---------------- Mission pop card ---------------- */

function MissionCard({
  mission: m, index, onOpen, onStatus,
}: { mission: Mission; index: number; onOpen: () => void; onStatus: (s: MissionStatus) => void }) {
  const reduce = useReducedMotion();
  const d = new Date(`${m.day}T00:00`);
  const Work = m.work === "Electrical works" ? Zap : Building2;
  const { t, locale, area, work } = useT();
  return (
    <motion.article
      layout
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
      whileHover={reduce ? undefined : { y: -4 }}
      transition={{ ...SPRING, delay: reduce ? 0 : Math.min(index, 8) * 0.035 }}
      className={cn(pop, "group flex cursor-pointer flex-col p-4 sm:p-5")}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter") onOpen(); }}
      tabIndex={0}
      role="button"
      aria-label={t("dash.open", { ref: m.ref, area: area(m.area) })}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 content-center justify-items-center rounded-xl bg-zinc-100 leading-tight transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
          <b className="text-lg font-semibold">{d.getDate()}</b>
          <small className="text-[10px] tracking-wider uppercase opacity-70">{d.toLocaleDateString(locale, { month: "short" })}</small>
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs text-muted-foreground">{m.ref}</p>
          <h3 className="truncate text-base font-semibold">{area(m.area)}</h3>
          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Work className="size-3.5" />{work(m.work)}</p>
        </div>
        <StatusBadge status={m.status} />
      </div>

      <p className="mt-3 line-clamp-2 min-h-10 text-[13px] text-zinc-600">{m.reason}</p>

      <div className="mt-3 flex items-center gap-3 border-t pt-3 text-xs text-muted-foreground">
        <span className="flex min-w-0 items-center gap-1.5"><User className="size-3.5 shrink-0" /><span className="truncate">{m.engineer || "—"}</span></span>
        <span className="flex items-center gap-1.5"><Paperclip className="size-3.5" />{m.files.length}</span>
        <span className="ms-auto">{fmtDate(m.day, { weekday: "short" }, locale)}</span>
      </div>

      {m.status === "Pending" && (
        <div className="mt-3 grid grid-cols-2 gap-2" onClick={(e) => e.stopPropagation()}>
          <Button variant="outline" className="h-9 rounded-xl" onClick={() => onStatus("Rejected")}><X /> {t("dash.reject")}</Button>
          <Button className="h-9 rounded-xl hover:bg-primary/90" onClick={() => onStatus("Approved")}><Check /> {t("dash.approve")}</Button>
        </div>
      )}
    </motion.article>
  );
}

/* ---------------- Detail sheet ---------------- */

function MissionDetail({ mission: m, onStatus, onClose }: { mission: Mission; onStatus: (s: MissionStatus) => void; onClose: () => void }) {
  const indexed = m.files.map((file, index) => ({ file, url: fileUrl(m, index), download: fileUrl(m, index, true) }));
  const docs = indexed.filter((f) => !isImage(f.file));
  const photos = indexed.filter((f) => isImage(f.file));
  const coords = (m.coords ?? m.place).match(COORDS);
  const { t, locale, server, area, work } = useT();
  const when = (s?: string | null) => (s ? new Date(s).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }) : null);

  return (
    <>
      <SheetHeader className="border-b px-6 py-5 pe-14">
        <SheetTitle className="flex flex-wrap items-center gap-2.5 text-lg font-semibold tracking-tight">
          <span className="font-mono">{m.ref}</span>
          <StatusBadge status={m.status} />
        </SheetTitle>
        <SheetDescription>{area(m.area)} · {work(m.work)}</SheetDescription>
      </SheetHeader>

      <div data-lenis-prevent className="grid flex-1 content-start gap-6 overflow-y-auto overscroll-contain p-6">
        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label={t("detail.date")}>{fmtDate(m.day, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, locale)}</Detail>
          <Detail label={t("detail.engineer")}>{m.engineer || "—"}</Detail>
          <Detail label={t("detail.location")} wide>
            <span className="inline-flex flex-wrap items-center gap-x-2">
              {m.place ? <><MapPin className="size-3.5" />{m.place}</> : "—"}
              {coords && (
                <a href={`https://www.google.com/maps?q=${coords[1]},${coords[2]}`} target="_blank" rel="noopener noreferrer" className="text-[13px] font-normal underline underline-offset-3">
                  {t("detail.maps")}
                </a>
              )}
            </span>
          </Detail>
          <Detail label={t("detail.submitted")}>{when(m.createdAt) ?? "—"}</Detail>
          <Detail label={t("detail.reviewed")}>{when(m.reviewedAt) ?? t("detail.notYet")}</Detail>
        </dl>

        <section>
          <h3 className="mb-2.5 text-[13px] font-semibold">{t("detail.reason")}</h3>
          <p className="rounded-2xl border bg-zinc-50 px-4 py-3.5 break-words whitespace-pre-wrap">{m.reason}</p>
        </section>

        <section>
          <h3 className="mb-2.5 flex justify-between text-[13px] font-semibold">{t("detail.documents")} <span className="font-normal text-muted-foreground">{docs.length}</span></h3>
          {docs.length ? <div className="grid gap-2">{docs.map((f) => <DocRow key={f.url} {...f} />)}</div> : <p className="text-[13px] text-muted-foreground">{t("detail.noDocs")}</p>}
        </section>

        <section>
          <h3 className="mb-2.5 flex justify-between text-[13px] font-semibold">{t("detail.photos")} <span className="font-normal text-muted-foreground">{photos.length}</span></h3>
          {photos.length ? (
            <div className="grid grid-cols-3 gap-2">{photos.map((f, i) => <Photo key={f.url} {...f} i={i} />)}</div>
          ) : (
            <p className="text-[13px] text-muted-foreground">{t("detail.noPhotos")}</p>
          )}
        </section>
      </div>

      <div className="flex items-center gap-2 border-t px-6 py-4">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" className="size-10 rounded-xl text-destructive hover:bg-red-50 hover:text-destructive" aria-label={t("detail.delete")}>
              <Trash2 />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("detail.deleteTitle", { ref: m.ref })}</AlertDialogTitle>
              <AlertDialogDescription>{t("detail.deleteText")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("detail.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={async () => {
                  try {
                    await missionsApi.remove(m.id);
                    onClose();
                    toast.success(t("toast.deleted"), { description: m.ref });
                  } catch (e) {
                    toast.error(t("toast.deleteFailed"), { description: e instanceof Error ? server(e.message) : undefined });
                  }
                }}
              >
                {t("detail.confirmDelete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <div className="flex-1" />
        <Button variant="outline" className="h-10 rounded-xl px-4" disabled={m.status === "Rejected"} onClick={() => onStatus("Rejected")}><X /> {t("dash.reject")}</Button>
        <Button className="h-10 rounded-xl px-4 hover:bg-primary/90" disabled={m.status === "Approved"} onClick={() => onStatus("Approved")}><Check /> {t("dash.approve")}</Button>
      </div>
    </>
  );
}

function Detail({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-xl border bg-white px-3.5 py-2.5", wide && "sm:col-span-2")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium break-words">{children}</dd>
    </div>
  );
}

type FileLink = { file: MissionFile; url: string; download: string };

function DocRow({ file, download }: FileLink) {
  const { t } = useT();
  return (
    <div className="flex items-center gap-3 rounded-xl border px-3 py-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-zinc-100"><FileText className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <b className="block truncate font-medium">{file.name}</b>
        <small className="text-xs text-muted-foreground">{fileSize(file.size)}</small>
      </span>
      <Button asChild variant="outline" size="sm" className="h-8 rounded-lg px-2.5">
        <a href={download} download={file.name}><Download /> {t("detail.download")}</a>
      </Button>
    </div>
  );
}

function Photo({ file, url, i }: FileLink & { i: number }) {
  const { t } = useT();
  return (
    <motion.a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ ...SPRING, delay: i * 0.04 }}
      className="group aspect-square overflow-hidden rounded-xl border bg-zinc-100"
      aria-label={t("detail.openFile", { name: file.name })}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={file.name} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
    </motion.a>
  );
}
