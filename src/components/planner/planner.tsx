"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLenis } from "lenis/react";
import { toast } from "sonner";
import {
  CalendarCheck2, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, FileText, Hourglass,
  ImageIcon, Loader2, Lock, LocateFixed, MapPin, Target, Trash2, User, X, Zap, Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AREAS, MONTHLY_TARGET, type Mission, type WorkType, fileSize, fmtDate, isImage, missionsDb, monthName, nearestArea, pad,
  refOf, shiftMonth, useMissions, useObjectUrl, useToday,
} from "@/lib/missions";
import { CountUp, EASE, Reveal } from "@/components/motion";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const field =
  "h-10 rounded-lg bg-white px-3 text-[15px] shadow-xs md:text-sm user-invalid:border-destructive user-invalid:ring-3 user-invalid:ring-destructive/15";

export function Planner() {
  const today = useToday();
  const { missions } = useMissions();
  const [month, setMonth] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [dir, setDir] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);
  const [flashDate, setFlashDate] = useState(0);
  const lenis = useLenis();

  // Before mount (prerender) we have no "today"; fall back once it arrives.
  const current = month ?? today?.slice(0, 7) ?? null;
  const day = selected ?? today ?? "";

  const rows = useMemo(
    () => (missions && current ? missions.filter((r) => r.day.startsWith(current)).sort((a, b) => a.day.localeCompare(b.day) || a.id - b.id) : []),
    [missions, current],
  );
  const busy = useMemo(() => new Set(rows.map((r) => r.day)), [rows]);
  const ratio = Math.min(1, busy.size / MONTHLY_TARGET);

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
      setTimeout(() => scrollTo(document.getElementById(`mission-${r.id}`), true), 60);
      return;
    }
    setFlashDate((n) => n + 1);
    if (window.matchMedia("(max-width: 1023px)").matches) scrollTo(document.getElementById("register"));
  };

  const onSaved = (id: number, savedDay: string) => {
    goMonth(savedDay.slice(0, 7));
    setOpenId(id);
    setTimeout(() => scrollTo(document.getElementById(`mission-${id}`), true), 450);
  };

  return (
    <>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
        <Stat delay={0} label="Monthly target" icon={<Target />}>
          {MONTHLY_TARGET} <small>days</small>
        </Stat>
        <Stat delay={0.08} label="Scheduled days" icon={<CalendarCheck2 />}>
          <CountUp value={busy.size} /> <small>of {MONTHLY_TARGET}</small>
        </Stat>
        <Stat delay={0.16} label="Remaining days" icon={<Hourglass />}>
          <CountUp value={Math.max(0, MONTHLY_TARGET - busy.size)} /> <small>days</small>
        </Stat>
      </div>

      <div className="mt-4 mb-14 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="grid min-w-0 gap-4">
          <Reveal as="section" id="calendar">
            <Card className="gap-0 rounded-2xl py-0 shadow-xs ring-zinc-200">
              <div className="flex flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:pt-5">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Mission calendar</h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    <span className="tabular">{Math.round(ratio * 100)}%</span> of monthly target
                  </p>
                </div>
                <div className="flex items-center justify-between gap-1 rounded-xl border bg-zinc-50 p-1 sm:border-0 sm:bg-transparent sm:p-0">
                  <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => current && goMonth(shiftMonth(current, -1))}>
                    <ChevronLeft />
                  </Button>
                  <b className="tabular min-w-32 text-center font-medium" aria-live="polite">
                    {current ? monthName(current) : " "}
                  </b>
                  <Button variant="outline" size="icon" aria-label="Next month" onClick={() => current && goMonth(shiftMonth(current, 1))}>
                    <ChevronRight />
                  </Button>
                </div>
              </div>
              <div className="px-4 pt-5 pb-5 sm:px-6 sm:pb-6">
                <div className="mb-4 h-2 overflow-hidden rounded-full bg-zinc-100">
                  <motion.div
                    className="h-full origin-left rounded-full bg-zinc-900"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: ratio }}
                    transition={{ duration: 0.9, ease: EASE }}
                  />
                </div>
                {current && today ? (
                  <Calendar key={current} month={current} dir={dir} today={today} selected={day} busy={busy} onPick={pickDay} />
                ) : (
                  <div className="aspect-[7/6] animate-pulse rounded-xl bg-zinc-100" />
                )}
                <div className="mt-4 flex flex-wrap justify-between gap-x-4 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
                  <div className="flex gap-3.5">
                    <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-[3px] bg-zinc-900" />Scheduled</span>
                    <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-[3px] border border-zinc-300 bg-white" />Available</span>
                  </div>
                  <span>Tap a free day to plan it</span>
                </div>
              </div>
            </Card>
          </Reveal>

          <Reveal as="section" id="missions">
            <Card className="gap-0 rounded-2xl py-0 shadow-xs ring-zinc-200">
              <div className="px-4 pt-4 sm:px-6 sm:pt-5">
                <h2 className="text-base font-semibold tracking-tight">Monthly missions</h2>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {current ? `${rows.length} ${rows.length === 1 ? "mission" : "missions"} in ${monthName(current)}` : "Loading…"}
                </p>
              </div>
              <div className="px-4 pt-2 pb-3 sm:px-6">
                {missions && rows.length === 0 ? (
                  <div className="grid justify-items-center gap-1 py-8 text-center text-[13px] text-muted-foreground">
                    <CalendarDays className="mb-1.5 size-5 text-foreground" />
                    <b className="text-sm font-medium text-foreground">No missions this month</b>
                    Pick a day in the calendar and register your first visit.
                  </div>
                ) : (
                  <div className="divide-y">
                    {rows.map((r) => (
                      <MissionItem key={r.id} mission={r} open={openId === r.id} onToggle={() => setOpenId(openId === r.id ? null : r.id)} />
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </Reveal>
        </div>

        <Reveal as="section" id="register" delay={0.1}>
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
      </div>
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

function Calendar({
  month, dir, today, selected, busy, onPick,
}: { month: string; dir: number; today: string; selected: string; busy: Set<string>; onPick: (d: string) => void }) {
  const reduce = useReducedMotion();
  const [y, m] = month.split("-").map(Number);
  const lead = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  return (
    <motion.div
      className="grid grid-cols-7 gap-1"
      initial={reduce || !dir ? false : { opacity: 0, x: dir * 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
        <span key={d} className="pb-2 text-center text-xs font-medium text-muted-foreground">{d}</span>
      ))}
      {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
      {Array.from({ length: days }, (_, i) => {
        const key = `${month}-${pad(i + 1)}`;
        const isBusy = busy.has(key);
        const isSel = key === selected;
        return (
          <motion.button
            key={key}
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => onPick(key)}
            aria-label={`${fmtDate(key, { weekday: "long", day: "numeric", month: "long" })}${isBusy ? ", scheduled" : ""}`}
            aria-pressed={isSel}
            className={cn(
              "tabular relative aspect-square max-h-13 rounded-[9px] text-sm transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              isBusy ? "bg-zinc-900 text-white hover:bg-zinc-800" : "hover:bg-zinc-100",
              !isBusy && key < today && "text-zinc-400",
              isSel && (isBusy ? "shadow-[inset_0_0_0_2px_#fff,0_0_0_2px_#18181b]" : "shadow-[inset_0_0_0_2px_#18181b]"),
              key === today && "after:absolute after:bottom-1.5 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-current",
            )}
          >
            {i + 1}
          </motion.button>
        );
      })}
    </motion.div>
  );
}

function MissionItem({ mission: r, open, onToggle }: { mission: Mission; open: boolean; onToggle: () => void }) {
  const d = new Date(`${r.day}T00:00`);
  const [deleting, setDeleting] = useState(false);
  return (
    <div id={`mission-${r.id}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 rounded-lg py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <span className={cn("grid size-11 shrink-0 content-center justify-items-center rounded-[10px] leading-tight transition-colors duration-300", open ? "bg-zinc-900 text-white" : "bg-zinc-100")}>
          <b className="text-base font-semibold">{d.getDate()}</b>
          <small className="text-[10px] tracking-wider uppercase opacity-70">{d.toLocaleDateString("en-GB", { weekday: "short" })}</small>
        </span>
        <span className="grid min-w-0 flex-1">
          <b className="truncate font-medium">{r.area}</b>
          <small className="truncate text-xs text-muted-foreground">{r.work} · {refOf(r)}</small>
        </span>
        <StatusBadge status={r.status} />
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="grid gap-2.5 pb-4 text-[13px] sm:pl-14">
              {r.engineer && <p className="flex items-center gap-2 text-muted-foreground"><User className="size-3.5" />{r.engineer}</p>}
              {r.place && <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="size-3.5" />{r.place}</p>}
              <p className="break-words whitespace-pre-wrap">{r.reason}</p>
              {r.files.length > 0 && (
                <div className="flex flex-wrap gap-2">{r.files.map((f, i) => <FileChip key={i} file={f} />)}</div>
              )}
              <div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" disabled={deleting}><Trash2 /> Delete mission</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this mission?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {refOf(r)} and its attached files will be removed from this device and the admin panel. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-white hover:bg-destructive/90"
                        onClick={async () => {
                          setDeleting(true);
                          await missionsDb.remove(r.id);
                          toast.success("Mission deleted", { description: refOf(r) });
                        }}
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FileChip({ file }: { file: File }) {
  const url = useObjectUrl(file);
  const Icon = isImage(file) ? ImageIcon : FileText;
  return (
    <a href={url ?? undefined} download={file.name} className="inline-flex h-8 max-w-full items-center gap-2 rounded-lg border bg-white px-2.5 text-[13px] transition-colors hover:bg-zinc-100">
      <Icon className="size-3.5 shrink-0" />
      <span className="truncate">{file.name}</span>
    </a>
  );
}

/* ---------------- Form ---------------- */

function MissionForm({
  day, setDay, flash, knownAreas, onSaved,
}: {
  day: string;
  setDay: (d: string) => void;
  flash: number;
  knownAreas: string[];
  onSaved: (id: number, day: string) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [work, setWork] = useState<WorkType>("Electrical works");
  const [engineer, setEngineer] = useState("");
  const [area, setArea] = useState("");
  const [place, setPlace] = useState("");
  const [reason, setReason] = useState("");
  const [doc, setDoc] = useState<File | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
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
      return fail("Location needs a secure (https) connection. Open the site over https, or type the place manually.");
    if (!navigator.geolocation) return fail("This browser can't share location. Type the place manually.");

    try {
      const perm = await navigator.permissions?.query({ name: "geolocation" });
      if (perm?.state === "denied")
        return fail("Location is blocked for this site. Allow it in your browser's site settings (tap the icon left of the address bar), then tap Locate again.");
    } catch {
      /* Permissions API not supported (older Safari) — the prompt still appears below. */
    }

    setLocating(true);
    setLocMsg({ text: "Waiting for location permission…" });

    const onSuccess = ({ coords: c }: GeolocationPosition) => {
      setPlace(`${c.latitude.toFixed(6)}, ${c.longitude.toFixed(6)}`);
      const near = nearestArea(c.latitude, c.longitude);
      if (near) setArea((a) => a || near);
      setLocMsg({ text: `Current location added${near ? ` · near ${near}` : ""} · accurate to ${Math.round(c.accuracy)} m` });
      setLocating(false);
    };
    const request = (highAccuracy: boolean) =>
      navigator.geolocation.getCurrentPosition(
        onSuccess,
        (err) => {
          if (err.code === err.PERMISSION_DENIED) return fail("Permission denied. Allow location for this site, then tap Locate again.");
          // GPS can time out indoors: retry once with network-based location.
          if (highAccuracy) return request(false);
          fail("Couldn't get your location. Move to an open area or type the place manually.");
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
      const id = await missionsDb.add({
        day: savedDay, work, area: area.trim(), engineer: engineer.trim(), place: place.trim(), reason: reason.trim(),
        files: [...(doc ? [doc] : []), ...photos], status: "Pending", createdAt: new Date().toISOString(),
      });
      setArea(""); setPlace(""); setReason(""); setDoc(null); setPhotos([]); setLocMsg(null); setWork("Electrical works");
      setFormKey((k) => k + 1); // remount inputs so :user-invalid styling clears
      toast.success("Mission saved", { description: `${refOf({ id, day: savedDay })} · sent to admin for review` });
      onSaved(id, savedDay);
    } catch {
      toast.error("Could not save", { description: "Check device storage and try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="gap-0 rounded-2xl py-0 shadow-xs ring-zinc-200">
      <div className="px-4 pt-4 sm:px-6 sm:pt-5">
        <h2 className="text-base font-semibold tracking-tight">Register a mission</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">Fields marked optional can be left empty.</p>
      </div>
      <form key={formKey} ref={formRef} noValidate onSubmit={submit} className="grid gap-5 px-4 pt-5 pb-5 sm:px-6 sm:pb-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Visit date" htmlFor="day">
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
          <Field label="Engineer name" htmlFor="engineer" optional>
            <IconInput icon={<User />}>
              <Input id="engineer" autoComplete="name" placeholder="Your full name" value={engineer} onChange={(e) => setEngineer(e.target.value)} className={cn(field, "pl-9")} />
            </IconInput>
          </Field>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Work type</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {([
              ["Electrical works", "Substations, cables, panels", Zap],
              ["Civil works", "Structures, roads, sites", Building2],
            ] as const).map(([value, sub, Icon]) => (
              <label
                key={value}
                className={cn(
                  "relative flex cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-3 transition-[border-color,box-shadow,background-color] duration-200 hover:bg-zinc-50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  work === value && "border-zinc-900 shadow-[0_0_0_1px_#18181b]",
                )}
              >
                <input type="radio" name="work" value={value} checked={work === value} onChange={() => setWork(value)} className="sr-only" />
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg transition-colors duration-300", work === value ? "bg-zinc-900 text-white" : "bg-zinc-100")}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <b className="block font-medium">{value}</b>
                  <small className="block text-xs leading-snug text-muted-foreground">{sub}</small>
                </span>
                <span className={cn("ml-auto grid size-4 shrink-0 place-items-center rounded-full border transition-colors", work === value ? "border-zinc-900" : "border-zinc-400")}>
                  <motion.span className="size-2 rounded-full bg-zinc-900" initial={false} animate={{ scale: work === value ? 1 : 0 }} transition={{ duration: 0.25, ease: EASE }} />
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Area" htmlFor="area">
          <IconInput icon={<MapPin />}>
            <Input id="area" required list="areas" autoComplete="off" placeholder="Select or enter an area" value={area} onChange={(e) => setArea(e.target.value)} className={cn(field, "pl-9")} />
          </IconInput>
          <datalist id="areas">{areas.map((a) => <option key={a} value={a} />)}</datalist>
        </Field>

        <Field label="Current location" htmlFor="place" optional>
          <div className="flex gap-2">
            <IconInput icon={<LocateFixed />} className="flex-1">
              <Input id="place" placeholder="Place or coordinates" value={place} onChange={(e) => setPlace(e.target.value)} className={cn(field, "pl-9")} />
            </IconInput>
            <Button type="button" variant="outline" className="h-10 px-3.5" onClick={locate} disabled={locating}>
              {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />} Locate
            </Button>
          </div>
          {locMsg && <p role="status" className={cn("text-[12.5px]", locMsg.err ? "text-destructive" : "text-muted-foreground")}>{locMsg.text}</p>}
        </Field>

        <Field label="Reason for visit" htmlFor="reason" extra={<span className="tabular font-normal text-muted-foreground">{reason.length}/500</span>}>
          <Textarea
            id="reason"
            required
            maxLength={500}
            rows={4}
            placeholder="Describe the purpose of the visit"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={cn(field, "h-auto min-h-26 py-2.5")}
          />
        </Field>

        <div className="h-px bg-border" />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Official document" optional>
            <DropZone icon={<FileText />} title="Upload document" hint="PDF, Word or image · drag & drop" onFiles={(f) => f[0] && setDoc(f[0])} />
            {doc && (
              <motion.span initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="inline-flex h-8 max-w-full items-center gap-2 justify-self-start rounded-lg border bg-white pr-1.5 pl-2.5 text-[13px]">
                <FileText className="size-3.5 shrink-0" />
                <span className="truncate">{doc.name} · {fileSize(doc.size)}</span>
                <button type="button" aria-label="Remove document" onClick={() => setDoc(null)} className="grid size-5.5 place-items-center rounded-md text-muted-foreground hover:bg-zinc-100 hover:text-foreground">
                  <X className="size-3.5" />
                </button>
              </motion.span>
            )}
          </Field>
          <Field label="Mission photos" optional>
            <DropZone icon={<ImageIcon />} title="Add photos" hint="Multiple images · drag & drop" multiple accept="image/*" onFiles={(f) => setPhotos((p) => [...p, ...f.filter(isImage)])} />
            {photos.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2">
                <AnimatePresence>
                  {photos.map((p, i) => (
                    <Thumb key={`${p.name}-${p.lastModified}-${i}`} file={p} onRemove={() => setPhotos((all) => all.filter((x) => x !== p))} />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </Field>
        </div>

        <div>
          <Button type="submit" disabled={saving} className="h-11 w-full text-[15px] hover:bg-zinc-800">
            {saving ? <Loader2 className="animate-spin" /> : <Check />}
            {saving ? "Saving…" : "Save mission"}
          </Button>
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3" /> Saved in this browser and shared with the admin panel on this device.
          </p>
        </div>
      </form>
    </Card>
  );
}

function Field({
  label, htmlFor, optional, extra, children,
}: { label: string; htmlFor?: string; optional?: boolean; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={htmlFor} className="flex justify-between gap-2 text-sm">
        <span>{label}</span>
        {optional ? <span className="font-normal text-muted-foreground">Optional</span> : extra}
      </Label>
      {children}
    </div>
  );
}

function IconInput({ icon, className, children }: { icon: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">{icon}</span>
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
        "group relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[10px] border-[1.5px] border-dashed border-zinc-300 px-4 py-5 text-center text-[12.5px] text-muted-foreground transition-[border-color,background-color,transform] duration-200 hover:border-zinc-900 hover:bg-zinc-50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        drag && "scale-[1.01] border-zinc-900 bg-zinc-50",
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

function Thumb({ file, onRemove }: { file: File; onRemove: () => void }) {
  const url = useObjectUrl(file);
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
      <button type="button" aria-label={`Remove ${file.name}`} onClick={onRemove} className="absolute top-1 right-1 grid size-5.5 place-items-center rounded-full bg-zinc-950/70 text-white">
        <X className="size-3" />
      </button>
    </motion.div>
  );
}
