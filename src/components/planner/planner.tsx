"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLenis } from "lenis/react";
import { toast } from "sonner";
import {
  CalendarCheck2, CalendarDays, Check, ChevronDown, Clock3, ChevronLeft, ChevronRight, Plus, FileText, Hourglass,
  ImageIcon, Loader2, Lock, LocateFixed, MapPin, Target, User, X, Zap, Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LIMITS } from "@/lib/types";
import { AREA_AR, useT } from "@/lib/i18n";
import {
  AREAS, MONTHLY_TARGET, type MissionStatus, type MissionSummary, type WorkType, fileSize, fmtDate, isImage, missionsApi, monthName, nearestArea, pad,
  shiftMonth, useMissions, useObjectUrl, useToday,
} from "@/lib/missions";
import { CountUp, EASE, Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const field =
  "h-10 rounded-lg bg-white px-3 text-[15px] shadow-xs md:text-sm user-invalid:border-destructive user-invalid:ring-3 user-invalid:ring-destructive/15";

export function Planner() {
  const today = useToday();
  const { t, locale } = useT();
  const { missions } = useMissions();
  const [month, setMonth] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [dir, setDir] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [flashDate, setFlashDate] = useState(0);
  const lenis = useLenis();

  // Before mount (prerender) we have no "today"; fall back once it arrives.
  const current = month ?? today?.slice(0, 7) ?? null;
  const day = selected ?? today ?? "";

  const rows = useMemo(
    () => (missions && current ? missions.filter((r) => r.day.startsWith(current)).sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id)) : []),
    [missions, current],
  );
  const busy = useMemo(() => new Set(rows.map((r) => r.day)), [rows]);

  const goMonth = (ym: string) => {
    if (!current || ym === current) return;
    setDir(ym > current ? 1 : -1);
    setMonth(ym);
  };
  const scrollTo = (el: Element | null, center = false) => {
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - (center ? window.innerHeight / 2 - 60 : 88);
    if (lenis) lenis.scrollTo(top, { duration: 1.1 });
    else window.scrollTo({ top, behavior: "smooth" });
  };

  const pickDay = (key: string) => {
    setSelected(key);
    const r = rows.find((m) => m.day === key);
    if (r) {
      setOpenId(r.id);
      setTimeout(() => document.getElementById(`mission-${r.id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
      return;
    }
    setFlashDate((n) => n + 1);
    scrollTo(document.getElementById("register"));
  };

  const onSaved = (id: string, savedDay: string) => {
    goMonth(savedDay.slice(0, 7));
    setOpenId(id);
    setTimeout(() => {
      scrollTo(document.getElementById("missions"));
      document.getElementById(`mission-${id}`)?.scrollIntoView({ block: "nearest" });
    }, 450);
  };

  const done = rows.filter((r) => r.status === "Approved").length;
  const counts: Record<MissionStatus, number> = { Approved: done, Pending: 0, Rejected: 0 };
  for (const r of rows) if (r.status !== "Approved") counts[r.status]++;
  const dayStatus = useMemo(() => {
    // One colour per day: any rejected → red, else any pending → amber, else green.
    const m = new Map<string, MissionStatus>();
    for (const r of rows) {
      const cur = m.get(r.day);
      if (cur === "Rejected" || (cur === "Pending" && r.status === "Approved")) continue;
      m.set(r.day, r.status);
    }
    return m;
  }, [rows]);

  return (
    <>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
        <Stat delay={0} label={t("stat.target")} icon={<Target />}>
          {MONTHLY_TARGET} <small>{t("stat.days")}</small>
        </Stat>
        <Stat delay={0.08} label={t("stat.scheduled")} icon={<CalendarCheck2 />}>
          <CountUp value={busy.size} /> <small>{t("stat.of", { n: MONTHLY_TARGET })}</small>
        </Stat>
        <Stat delay={0.16} label={t("stat.remaining")} icon={<Hourglass />}>
          <CountUp value={Math.max(0, MONTHLY_TARGET - busy.size)} /> <small>{t("stat.days")}</small>
        </Stat>
      </div>

      <div className="mt-4 grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Reveal as="section" id="calendar">
          <Card className="gap-0 rounded-2xl py-0 shadow-xs ring-zinc-200">
            <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
              <h2 className="tabular text-lg font-semibold tracking-tight sm:text-xl" aria-live="polite">
                {current ? monthName(current, false, locale) : "\u00a0"}
              </h2>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  className="h-9 rounded-xl px-3.5 text-[13px] font-semibold"
                  onClick={() => {
                    if (!today) return;
                    goMonth(today.slice(0, 7));
                    setSelected(today);
                  }}
                >
                  {t("cal.today")}
                </Button>
                <Button variant="outline" size="icon" className="size-9 rounded-xl" aria-label={t("cal.prev")} onClick={() => current && goMonth(shiftMonth(current, -1))}>
                  <ChevronLeft className="rtl:rotate-180" />
                </Button>
                <Button variant="outline" size="icon" className="size-9 rounded-xl" aria-label={t("cal.next")} onClick={() => current && goMonth(shiftMonth(current, 1))}>
                  <ChevronRight className="rtl:rotate-180" />
                </Button>
              </div>
            </div>
            <div className="px-3 pt-4 pb-4 sm:px-6 sm:pt-5 sm:pb-6">
              {current && today ? (
                <Calendar key={current} month={current} dir={dir} today={today} selected={day} status={dayStatus} onPick={pickDay} />
              ) : (
                <div className="aspect-[7/5] animate-pulse rounded-xl bg-zinc-100" />
              )}
              <div className="mt-5 grid gap-3.5 border-t border-slate-200 pt-5">
                {LEGEND.filter((st) => st !== "Pending" || counts.Pending > 0).map((st) => (
                  <div key={st} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 text-[15px] text-slate-500 sm:w-32">{t(`plan.${st}`)}</span>
                    <span className="flex flex-wrap gap-2">
                      {counts[st] === 0 ? (
                        <span className="text-sm text-slate-300">—</span>
                      ) : (
                        Array.from({ length: counts[st] }, (_, i) => <i key={i} className={cn("size-5 rounded-full sm:size-6", DOT[st])} />)
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </Reveal>

        <Reveal as="section" id="missions" delay={0.08} className="relative min-h-80">
          <Card className="flex h-full max-h-[32rem] flex-col gap-0 rounded-2xl py-0 shadow-xs ring-zinc-200 lg:absolute lg:inset-0 lg:max-h-none">
            <div className="px-4 pt-4 sm:px-6 sm:pt-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{t("list.title")}</h2>
                <span className="tabular shrink-0 text-[15px] font-bold text-slate-900">{t("list.done", { done, total: rows.length })}</span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full origin-left rounded-full bg-[#0f8a4f] transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] rtl:origin-right"
                  style={{ transform: `scaleX(${rows.length ? done / rows.length : 0})` }}
                />
              </div>
            </div>
            <div data-lenis-prevent className="mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 sm:px-6">
              {missions && rows.length === 0 ? (
                <div className="grid justify-items-center gap-1 py-10 text-center text-[13px] text-muted-foreground">
                  <CalendarDays className="mb-1.5 size-5 text-foreground" />
                  <b className="text-sm font-medium text-foreground">{t("list.emptyTitle")}</b>
                  {t("list.emptyText")}
                </div>
              ) : (
                <div className="mt-2 divide-y divide-slate-200 border-t border-slate-200">
                  {rows.map((r) => (
                    <MissionItem key={r.id} mission={r} open={openId === r.id} onToggle={() => { setOpenId(r.id); setSelected(r.day); }} />
                  ))}
                </div>
              )}
            </div>
          </Card>
        </Reveal>
      </div>

      <Reveal as="section" id="register" delay={0.1} className="mt-4 mb-14">
        <MissionForm
          day={day}
          setDay={(d) => {
            setSelected(d);
            if (d) goMonth(d.slice(0, 7));
          }}
          flash={flashDate}
          knownAreas={missions?.map((m) => m.area) ?? []}
          onSaved={onSaved}
        />
      </Reveal>
    </>
  );
}

function Stat({ label, icon, delay, children }: { label: string; icon: React.ReactNode; delay: number; children: React.ReactNode }) {
  return (
    <Reveal delay={delay}>
      <Card className="gap-0 rounded-2xl px-3.5 py-3.5 shadow-xs ring-zinc-200 sm:px-5 sm:py-5">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground sm:text-[13px] [&_svg]:size-4 max-sm:[&_svg]:hidden">
          {label}
          {icon}
        </div>
        <div className="tabular mt-1.5 text-[22px] leading-tight font-semibold tracking-tight sm:text-3xl [&_small]:text-sm [&_small]:font-normal [&_small]:tracking-normal [&_small]:text-muted-foreground">
          {children}
        </div>
      </Card>
    </Reveal>
  );
}

/** Status colours shared by the calendar dots, legend and mission rows. */
const LEGEND: MissionStatus[] = ["Approved", "Rejected", "Pending"];
const DOT: Record<MissionStatus, string> = {
  Approved: "bg-[#0f8a4f]",
  Pending: "bg-amber-500",
  Rejected: "bg-[#d92d20]",
};

/** Day tiles: green with a checkmark when completed, red with a 3×3 dot grid when incomplete. */
const TILE: Record<MissionStatus, string> = {
  Approved: "bg-[#c9ecd8] text-[#0b5d36] hover:bg-[#b9e5cb]",
  Pending: "bg-amber-100 text-amber-800 hover:bg-amber-200/80",
  Rejected: "bg-[#f9d0cd] text-[#9b1c13] hover:bg-[#f5bfbb]",
};
const MARK: Record<MissionStatus, React.ReactNode> = {
  Approved: (
    <span className="grid size-4 place-items-center rounded-full bg-[#0f8a4f] sm:size-[18px]">
      <Check className="size-2.5 text-white sm:size-3" strokeWidth={3.5} />
    </span>
  ),
  Pending: <Clock3 className="size-4 text-amber-700 sm:size-[18px]" />,
  Rejected: (
    <span className="grid grid-cols-3 gap-[2px] sm:gap-[3px]">
      {Array.from({ length: 9 }, (_, i) => <i key={i} className="size-[3px] rounded-full bg-[#d92d20] sm:size-1" />)}
    </span>
  ),
};

function Calendar({
  month, dir, today, selected, status, onPick,
}: { month: string; dir: number; today: string; selected: string; status: Map<string, MissionStatus>; onPick: (d: string) => void }) {
  const reduce = useReducedMotion();
  const { t, locale, rtl } = useT();
  const [y, m] = month.split("-").map(Number);
  const lead = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const prevDays = new Date(y, m - 1, 0).getDate();
  const trail = (7 - ((lead + days) % 7)) % 7;
  // Weekday names Sun…Sat in the current language (1 Jan 2023 was a Sunday).
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(locale, { weekday: "short" }));
  const outside = "grid h-12 place-items-center rounded-xl text-sm text-slate-300 sm:h-16 sm:text-[15px]";
  return (
    <motion.div
      className="grid grid-cols-7 gap-1 sm:gap-2"
      initial={reduce || !dir ? false : { opacity: 0, x: dir * 24 * (rtl ? -1 : 1) }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      {weekdays.map((d) => (
        <span key={d} className="pb-1.5 text-center text-xs font-medium text-muted-foreground sm:pb-2">{d}</span>
      ))}
      {Array.from({ length: lead }, (_, i) => <span key={`p${i}`} aria-hidden className={outside}>{prevDays - lead + i + 1}</span>)}
      {Array.from({ length: days }, (_, i) => {
        const key = `${month}-${pad(i + 1)}`;
        const st = status.get(key);
        const isSel = key === selected;
        const isToday = key === today;
        return (
          <motion.button
            key={key}
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => onPick(key)}
            aria-label={`${fmtDate(key, { weekday: "long", day: "numeric", month: "long" }, locale)}${st ? ` · ${t(`plan.${st}`)}` : ""}`}
            aria-pressed={isSel}
            className={cn(
              "tabular relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-bold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-16 sm:gap-1 sm:text-[15px]",
              st ? TILE[st] : "bg-slate-100 text-slate-900 hover:bg-slate-200/70",
              isToday && !st && "text-primary",
              isToday ? "shadow-[inset_0_0_0_2px_var(--primary)]" : isSel && "shadow-[inset_0_0_0_2px_var(--color-slate-400)]",
            )}
          >
            {i + 1}
            {st && MARK[st]}
          </motion.button>
        );
      })}
      {Array.from({ length: trail }, (_, i) => <span key={`n${i}`} aria-hidden className={outside}>{i + 1}</span>)}
      <span className="sr-only">{t("cal.tapHint")}</span>
    </motion.div>
  );
}

const TINT: Record<MissionStatus, string> = {
  Approved: "bg-[#c9ecd8] text-[#0b5d36]",
  Pending: "bg-amber-100 text-amber-800",
  Rejected: "bg-[#f9d0cd] text-[#9b1c13]",
};

function MissionItem({ mission: r, open, onToggle }: { mission: MissionSummary; open: boolean; onToggle: () => void }) {
  const { t, work, area } = useT();
  return (
    <div id={`mission-${r.id}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={open}
        className={cn(
          "-mx-2 flex w-[calc(100%+1rem)] items-center gap-3.5 rounded-xl px-2 py-3.5 text-start transition-colors outline-none hover:bg-zinc-50 focus-visible:ring-3 focus-visible:ring-ring/50",
          open && "bg-accent hover:bg-accent",
        )}
      >
        <span className={cn("tabular grid h-11 w-12 shrink-0 place-items-center rounded-xl text-base font-bold", TINT[r.status])}>
          {r.day.slice(8)}
        </span>
        <span className="grid min-w-0 flex-1">
          <b className="truncate font-bold text-slate-900">{area(r.area)}</b>
          <small className="truncate text-sm text-slate-500">{work(r.work)}</small>
        </span>
        <span className={cn("inline-flex h-7 shrink-0 items-center rounded-lg px-2.5 text-[13px] leading-none font-medium whitespace-nowrap", TINT[r.status])}>{t(`plan.${r.status}`)}</span>
      </button>
    </div>
  );
}

/* ---------------- Form ---------------- */

/** Map preview of the GPS position found by "Locate", with a pin on the spot. */
function LocationMap({ coords, label }: { coords: string; label: string }) {
  const { t } = useT();
  const [lat, lng] = coords.split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const d = 0.004; // about 400 m each way
  const bbox = [lng - d, lat - d * 0.6, lng + d, lat + d * 0.6].map((n) => n.toFixed(6)).join(",");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
  return (
    <div className="mt-2 overflow-hidden rounded-xl border bg-zinc-100 shadow-xs">
      <iframe
        key={coords}
        title={t("form.mapTitle")}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="block h-56 w-full border-0 sm:h-64"
      />
      <div className="flex items-center justify-between gap-3 border-t bg-white px-3 py-2 text-[12.5px]">
        <span className="truncate text-muted-foreground">{label || coords}</span>
        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 font-medium text-primary hover:underline"
        >
          {t("detail.maps")}
        </a>
      </div>
    </div>
  );
}

function MissionForm({
  day, setDay, flash, knownAreas, onSaved,
}: {
  day: string;
  setDay: (d: string) => void;
  flash: number;
  knownAreas: string[];
  onSaved: (id: string, day: string) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const { t, lang, server, work: workLabel } = useT();
  const [work, setWork] = useState<WorkType>("Electrical works");
  const [engineer, setEngineer] = useState("");
  const [area, setArea] = useState("");
  const [place, setPlace] = useState("");
  const [coords, setCoords] = useState("");
  const [reason, setReason] = useState("");
  const [docs, setDocs] = useState<File[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  // Documents and photos share one limit on files per mission.
  const room = LIMITS.files - docs.length - photos.length;
  const take = (f: File[]) => {
    if (f.length > room) toast.error(t("form.tooMany", { n: LIMITS.files }));
    return f.slice(0, Math.max(0, room));
  };
  const addDocs = (f: File[]) => setDocs((d) => [...d, ...take(f)]);
  const addPhotos = (f: File[]) => setPhotos((p) => [...p, ...take(f.filter(isImage))]);
  const [locating, setLocating] = useState(false);
  const [locMsg, setLocMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const areas = useMemo(() => [...new Set([...AREAS, ...knownAreas])], [knownAreas]);

  /**
   * Asks the browser for the device position. The first tap shows the browser's permission prompt;
   * once allowed, it fills the coordinates and, if empty, the nearest known area.
   */
  const locate = async () => {
    const fail = (text: string) => {
      setLocMsg({ text, err: true });
      setLocating(false);
    };
    if (!window.isSecureContext)
      return fail(t("loc.https"));
    if (!navigator.geolocation) return fail(t("loc.unsupported"));

    try {
      const perm = await navigator.permissions?.query({ name: "geolocation" });
      if (perm?.state === "denied")
        return fail(t("loc.blocked"));
    } catch {
      /* Permissions API not supported (older Safari) — the prompt still appears below. */
    }

    setLocating(true);
    setLocMsg({ text: t("loc.waiting") });

    const onSuccess = async ({ coords: c }: GeolocationPosition) => {
      const lat = c.latitude.toFixed(6), lng = c.longitude.toFixed(6);
      const accuracy = Math.round(c.accuracy);
      setCoords(`${lat},${lng}`);
      setLocMsg({ text: t("loc.finding") });
      let name: string | null = null;
      let geoArea: string | null = null;
      try {
        const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}&lang=${lang}`);
        if (res.ok) ({ name, area: geoArea } = await res.json());
      } catch {
        /* offline or lookup down: fall back to coordinates below */
      }
      // Prefer an area from our list (the lookup's district, else the nearest centre).
      const g = geoArea?.toLowerCase();
      const known = AREAS.find((a) => g && (a.toLowerCase() === g || AREA_AR[a] === geoArea)) ?? nearestArea(c.latitude, c.longitude);
      if (known) setArea((a) => a || known);
      if (name) {
        setPlace(name);
        setLocMsg({ text: t("loc.found", { m: accuracy }) });
      } else {
        setPlace(`${lat}, ${lng}`);
        setLocMsg({ text: t("loc.noName", { m: accuracy }) });
      }
      setLocating(false);
    };
    const request = (highAccuracy: boolean) =>
      navigator.geolocation.getCurrentPosition(
        onSuccess,
        (err) => {
          if (err.code === err.PERMISSION_DENIED) return fail(t("loc.denied"));
          // GPS can time out indoors: retry once with network-based location.
          if (highAccuracy) return request(false);
          fail(t("loc.failed"));
        },
        { enableHighAccuracy: highAccuracy, timeout: highAccuracy ? 10000 : 15000, maximumAge: 60000 },
      );
    request(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = formRef.current!;
    if (!form.checkValidity()) return form.reportValidity();
    setSaving(true);
    try {
      const savedDay = day;
      const saved = await missionsApi.create(
        { day: savedDay, work, area: area.trim(), engineer: engineer.trim(), place: place.trim(), coords: place.trim() ? coords || null : null, reason: reason.trim() },
        [...docs, ...photos],
      );
      setArea(""); setPlace(""); setCoords(""); setReason(""); setDocs([]); setPhotos([]); setLocMsg(null); setWork("Electrical works");
      setFormKey((k) => k + 1); // remount inputs so :user-invalid styling clears
      toast.success(t("toast.saved"), { description: t("toast.savedDesc", { ref: saved.ref }) });
      onSaved(saved.id, savedDay);
    } catch (err) {
      toast.error(t("toast.saveFailed"), { description: err instanceof Error ? server(err.message) : t("toast.checkConnection") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="gap-0 rounded-2xl py-0 shadow-xs ring-zinc-200">
      <div className="px-4 pt-4 sm:px-6 sm:pt-5">
        <h2 className="text-base font-semibold tracking-tight">{t("form.title")}</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">{t("form.subtitle")}</p>
      </div>
      <form key={formKey} ref={formRef} noValidate onSubmit={submit} className="grid gap-5 px-4 pt-5 pb-5 sm:px-6 sm:pb-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("form.date")} htmlFor="day">
            <Input
              key={flash}
              id="day"
              type="date"
              required
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className={cn(field, flash > 0 && "ring-flash")}
            />
          </Field>
          <Field label={t("form.engineer")} htmlFor="engineer" optional>
            <IconInput icon={<User />}>
              <Input id="engineer" autoComplete="name" placeholder={t("form.engineerPh")} value={engineer} onChange={(e) => setEngineer(e.target.value)} className={cn(field, "ps-9")} />
            </IconInput>
          </Field>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">{t("form.workType")}</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {([
              ["Electrical works", Zap],
              ["Civil works", Building2],
            ] as const).map(([value, Icon]) => (
              <label
                key={value}
                className={cn(
                  "relative flex cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-3 transition-[border-color,box-shadow,background-color] duration-200 hover:bg-zinc-50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  work === value && "border-primary shadow-[0_0_0_1px_var(--primary)]",
                )}
              >
                <input type="radio" name="work" value={value} checked={work === value} onChange={() => setWork(value)} className="sr-only" />
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg transition-colors duration-300", work === value ? "bg-primary text-white" : "bg-zinc-100")}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <b className="block font-medium">{workLabel(value)}</b>
                  <small className="block text-xs leading-snug text-muted-foreground">{t(`work.${value}.sub`)}</small>
                </span>
                <span className={cn("ms-auto grid size-4 shrink-0 place-items-center rounded-full border transition-colors", work === value ? "border-primary" : "border-zinc-400")}>
                  <motion.span className="size-2 rounded-full bg-primary" initial={false} animate={{ scale: work === value ? 1 : 0 }} transition={{ duration: 0.25, ease: EASE }} />
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label={t("form.area")} htmlFor="area">
          <AreaPicker id="area" value={area} onChange={setArea} options={areas} placeholder={t("form.areaPh")} />
        </Field>

        <Field label={t("form.location")} htmlFor="place" optional>
          <div className="flex gap-2">
            <IconInput icon={<LocateFixed />} className="flex-1">
              <Input id="place" placeholder={t("form.locationPh")} value={place} onChange={(e) => setPlace(e.target.value)} className={cn(field, "ps-9")} />
            </IconInput>
            <Button type="button" variant="outline" className="h-10 px-3.5" onClick={locate} disabled={locating}>
              {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />} {t("form.locate")}
            </Button>
          </div>
          {locMsg && <p role="status" className={cn("text-[12.5px]", locMsg.err ? "text-destructive" : "text-muted-foreground")}>{locMsg.text}</p>}
          <AnimatePresence initial={false}>
            {coords && (
              <motion.div
                key="map"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="overflow-hidden"
              >
                <LocationMap coords={coords} label={place} />
              </motion.div>
            )}
          </AnimatePresence>
        </Field>

        <Field label={t("form.reason")} htmlFor="reason" extra={<span className="tabular font-normal text-muted-foreground">{reason.length}/500</span>}>
          <Textarea
            id="reason"
            required
            maxLength={500}
            rows={4}
            placeholder={t("form.reasonPh")}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={cn(field, "h-auto min-h-26 py-2.5")}
          />
        </Field>

        <div className="h-px bg-border" />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("form.document")} optional>
            {docs.length === 0 ? (
              <DropZone icon={<FileText />} title={t("form.uploadDoc")} hint={t("form.uploadDocHint")} multiple onFiles={addDocs} />
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-2">
                <AnimatePresence>
                  {docs.map((d, i) => (
                    isImage(d) ? (
                      <Thumb key={`${d.name}-${d.lastModified}-${i}`} file={d} onRemove={() => setDocs((all) => all.filter((x) => x !== d))} />
                    ) : (
                      <DocTile key={`${d.name}-${d.lastModified}-${i}`} file={d} onRemove={() => setDocs((all) => all.filter((x) => x !== d))} />
                    )
                  ))}
                </AnimatePresence>
                <AddTile label={t("form.addMore")} onFiles={addDocs} />
              </div>
            )}
          </Field>
          <Field label={t("form.photos")} optional>
            {photos.length === 0 ? (
              <DropZone icon={<ImageIcon />} title={t("form.addPhotos")} hint={t("form.addPhotosHint")} multiple accept="image/*" onFiles={addPhotos} />
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-2">
                <AnimatePresence>
                  {photos.map((p, i) => (
                    <Thumb key={`${p.name}-${p.lastModified}-${i}`} file={p} onRemove={() => setPhotos((all) => all.filter((x) => x !== p))} />
                  ))}
                </AnimatePresence>
                <AddTile label={t("form.addMore")} accept="image/*" onFiles={addPhotos} />
              </div>
            )}
          </Field>
        </div>

        <div>
          <Button type="submit" disabled={saving} className="h-11 w-full text-[15px] hover:bg-primary/90">
            {saving ? <Loader2 className="animate-spin" /> : <Check />}
            {saving ? t("form.saving") : t("form.save")}
          </Button>
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3 shrink-0" /> {t("form.secure")}
          </p>
        </div>
      </form>
    </Card>
  );
}

function Field({
  label, htmlFor, optional, extra, children,
}: { label: string; htmlFor?: string; optional?: boolean; extra?: React.ReactNode; children: React.ReactNode }) {
  const { t } = useT();
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={htmlFor} className="flex justify-between gap-2 text-sm">
        <span>{label}</span>
        {optional ? <span className="font-normal text-muted-foreground">{t("form.optional")}</span> : extra}
      </Label>
      {children}
    </div>
  );
}

/**
 * Area field: a styled dropdown list (same look on iPhone, Android and desktop) that also accepts typing.
 * The stored value stays in English for known areas; Arabic users see and can type the Arabic names.
 */
function AreaPicker({
  id, value, onChange, options, placeholder,
}: { id: string; value: string; onChange: (v: string) => void; options: string[]; placeholder: string }) {
  const { t, area: label } = useT();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null); // text being typed; null = show the chosen value
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const match = (text: string) => {
    const v = text.trim().toLowerCase();
    return options.find((o) => o.toLowerCase() === v || label(o).toLowerCase() === v);
  };
  const query = (draft ?? "").trim().toLowerCase();
  const shown = query ? options.filter((o) => o.toLowerCase().includes(query) || label(o).toLowerCase().includes(query)) : options;
  const typedNew = query && !match(draft!) ? draft!.trim() : null;
  const items = [...shown.map((o) => ({ value: o, text: label(o), isNew: false })), ...(typedNew ? [{ value: typedNew, text: typedNew, isNew: true }] : [])];

  const choose = (v: string) => {
    onChange(v);
    setDraft(null);
    setOpen(false);
  };
  const close = () => {
    if (draft !== null) onChange(match(draft) ?? draft.trim());
    setDraft(null);
    setOpen(false);
  };

  // Close when tapping anywhere else.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !boxRef.current?.contains(e.target as Node) && close();
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  });

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      setActive((i) => (items.length ? (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length : 0));
    } else if (e.key === "Enter" && open && items[active]) {
      e.preventDefault();
      choose(items[active].value);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
    }
  };

  return (
    <div ref={boxRef} className="relative">
      <IconInput icon={<MapPin />}>
        <Input
          ref={inputRef}
          id={id}
          required
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={placeholder}
          value={draft ?? (value ? label(value) : "")}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange(match(e.target.value) ?? e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKey}
          className={cn(field, "ps-9 pe-10")}
        />
      </IconInput>
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("form.areaPh")}
        onClick={() => (open ? close() : (setOpen(true), setActive(Math.max(0, options.indexOf(value)))))}
        className="absolute inset-y-0 end-0 grid w-10 place-items-center text-muted-foreground"
      >
        <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open && items.length > 0 && (
          <motion.ul
            id={listId}
            role="listbox"
            data-lenis-prevent
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ duration: 0.18, ease: EASE }}
            className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-64 origin-top overflow-y-auto overscroll-contain rounded-xl border bg-white p-1 shadow-lg shadow-zinc-900/10"
          >
            {items.map((o, i) => {
              const selected = !o.isNew && o.value === value;
              return (
                <li
                  key={`${o.isNew ? "new:" : ""}${o.value}`}
                  role="option"
                  aria-selected={selected}
                  onPointerDown={(e) => e.preventDefault()} // keep the input focused
                  onPointerEnter={() => setActive(i)}
                  onClick={() => choose(o.value)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-[15px] md:min-h-9 md:text-sm",
                    i === active && "bg-accent text-accent-foreground",
                    selected && "font-medium text-primary",
                  )}
                >
                  {o.isNew ? <Plus className="size-4 shrink-0 text-muted-foreground" /> : <MapPin className="size-4 shrink-0 text-muted-foreground" />}
                  <span className="min-w-0 flex-1 truncate">{o.isNew ? t("form.areaUse", { name: o.text }) : o.text}</span>
                  {selected && <Check className="size-4 shrink-0" />}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function IconInput({ icon, className, children }: { icon: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <span className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">{icon}</span>
      {children}
    </div>
  );
}

function DropZone({
  icon, title, hint, multiple, accept, onFiles,
}: { icon: React.ReactNode; title: string; hint: string; multiple?: boolean; accept?: string; onFiles: (f: File[]) => void }) {
  const [drag, setDrag] = useState(false);
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); onFiles([...e.dataTransfer.files]); }}
      className={cn(
        "group relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[10px] border-[1.5px] border-dashed border-zinc-300 px-4 py-5 text-center text-[12.5px] text-muted-foreground transition-[border-color,background-color,transform] duration-200 hover:border-primary hover:bg-zinc-50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        drag && "scale-[1.01] border-primary bg-zinc-50",
      )}
    >
      <input
        type="file"
        multiple={multiple}
        accept={accept}
        className="sr-only"
        onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ""; }}
      />
      <span className="mb-1.5 grid size-9 place-items-center rounded-full bg-zinc-100 text-foreground transition-transform duration-300 group-hover:-translate-y-0.5 [&_svg]:size-4">{icon}</span>
      <b className="text-[13.5px] font-medium text-foreground">{title}</b>
      {hint}
    </label>
  );
}

/** Dashed "+" tile after the photo thumbnails: tap to pick more photos, or drop them on it. */
function AddTile({ label, accept, onFiles }: { label: string; accept?: string; onFiles: (f: File[]) => void }) {
  const [over, setOver] = useState(false);
  return (
    <motion.label
      layout
      transition={{ duration: 0.3, ease: EASE }}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); }}
      className={cn(
        "grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed text-primary transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:border-primary/60 hover:bg-primary/5",
        over ? "border-primary bg-primary/5" : "border-zinc-300 bg-zinc-50",
      )}
    >
      <span className="grid justify-items-center gap-1">
        <span className="grid size-9 place-items-center rounded-full bg-primary text-white shadow-sm">
          <Plus className="size-5" strokeWidth={2.5} />
        </span>
        <span className="text-[11px] font-medium text-zinc-500">{label}</span>
      </span>
      <input
        type="file"
        accept={accept}
        multiple
        className="sr-only"
        aria-label={label}
        onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ""; }}
      />
    </motion.label>
  );
}

/** Square tile for an attached document: type, name and size, with a remove button. */
function DocTile({ file, onRemove }: { file: File; onRemove: () => void }) {
  const { t } = useT();
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.slice(0, 4).toUpperCase() : "";
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.3, ease: EASE }}
      title={file.name}
      className="relative flex aspect-square flex-col items-center justify-center gap-1 overflow-hidden rounded-lg border bg-white px-1.5 pt-4 pb-1 text-center"
    >
      <span className="relative grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
        <FileText className="size-[18px]" />
      </span>
      {ext && <span className="rounded bg-zinc-100 px-1 text-[9px] leading-4 font-semibold text-zinc-600">{ext}</span>}
      <span dir="auto" className="w-full truncate text-[10.5px] leading-tight text-zinc-700">{file.name}</span>
      <span className="text-[10px] leading-none text-zinc-400">{fileSize(file.size)}</span>
      <button type="button" aria-label={t("form.remove", { name: file.name })} onClick={onRemove} className="absolute top-1 end-1 grid size-5.5 place-items-center rounded-full bg-zinc-950/70 text-white">
        <X className="size-3" />
      </button>
    </motion.div>
  );
}

function Thumb({ file, onRemove }: { file: File; onRemove: () => void }) {
  const url = useObjectUrl(file);
  const { t } = useT();
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.3, ease: EASE }}
      className="relative aspect-square overflow-hidden rounded-lg border bg-zinc-100"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && <img src={url} alt={file.name} className="size-full object-cover" />}
      <button type="button" aria-label={t("form.remove", { name: file.name })} onClick={onRemove} className="absolute top-1 end-1 grid size-5.5 place-items-center rounded-full bg-zinc-950/70 text-white">
        <X className="size-3" />
      </button>
    </motion.div>
  );
}
