import Image from "next/image";
import Link from "next/link";
import { Building2, CalendarDays, Plus, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/brand";
import { LangSwitch } from "@/components/lang-switch";
import { T } from "@/lib/i18n";
import { Reveal } from "@/components/motion";
import { Planner } from "@/components/planner/planner";
import { Button } from "@/components/ui/button";

/** Kuwait flag colours, used as a thin official accent. */
const FLAG = ["bg-[#007a3d]", "bg-white", "bg-[#ce1126]", "bg-black"];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-white/85 backdrop-blur-md backdrop-saturate-150">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:h-17 sm:px-6">
          <Brand />
          <LangSwitch className="ms-auto" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        <Reveal as="section" className="relative mt-4 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,.04),0_24px_60px_-32px_rgba(0,0,0,.25)] sm:mt-7">
          {/* Flag accent */}
          <div aria-hidden dir="ltr" className="flex h-1.5">
            {FLAG.map((c) => <span key={c} className={`flex-1 ${c} ${c === "bg-white" ? "border-y border-zinc-200" : ""}`} />)}
          </div>
          {/* Soft emblem watermark */}
          <Image
            src="/emblem.png"
            alt=""
            aria-hidden
            width={176}
            height={168}
            className="pointer-events-none absolute -end-10 -bottom-12 w-56 opacity-[0.06] grayscale sm:w-80 lg:-end-6 lg:w-96"
          />

          <div className="relative grid gap-8 p-5 sm:p-9 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:p-12">
            <div>
              <Reveal className="flex items-center gap-3">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl border bg-zinc-50 sm:size-16">
                  <Image src="/emblem.png" alt="State of Kuwait emblem" width={176} height={168} priority className="h-auto w-10 sm:w-12" />
                </span>
                <span className="inline-flex h-7 items-center gap-2 rounded-full border bg-zinc-50 px-3 text-xs font-medium text-zinc-600">
                  <span className="live-dot size-1.5 rounded-full bg-green-500" />
                  <T k="hero.badge" />
                </span>
              </Reveal>
              <Reveal delay={0.06}>
                <h1 className="mt-5 text-[clamp(30px,6vw,52px)] leading-[1.02] font-semibold tracking-[-0.04em] text-zinc-950">
                  <T k="hero.title1" />
                  <br className="max-sm:hidden" /> <T k="hero.title2" />
                </h1>
              </Reveal>
              <Reveal delay={0.12}>
                <p className="mt-3 max-w-md text-[15px] text-zinc-500 sm:text-base">
                  <T k="hero.lead" />
                </p>
              </Reveal>
              <Reveal delay={0.18} className="mt-6 grid gap-2.5 sm:mt-7 sm:flex sm:flex-wrap">
                <Button asChild className="h-12 rounded-xl px-6 text-[15px] hover:bg-primary/90">
                  <a href="#register"><Plus /> <T k="hero.register" /></a>
                </Button>
                <Button asChild variant="outline" className="h-12 rounded-xl px-6 text-[15px]">
                  <a href="#calendar"><CalendarDays /> <T k="hero.calendar" /></a>
                </Button>
              </Reveal>
            </div>

            {/* Info card */}
            <Reveal delay={0.22} className="grid gap-2.5 rounded-2xl border bg-zinc-50/80 p-2.5 backdrop-blur-sm">
              <Info icon={<span className="text-[13px] font-semibold">AM</span>} label={<T k="hero.supervisor" />} value={<T k="hero.supervisorName" />} dark />
              <Info icon={<Building2 className="size-4" />} label={<T k="hero.department" />} value={<T k="brand.dept" />} />
              <Info icon={<ShieldCheck className="size-4" />} label={<T k="hero.review" />} value={<T k="hero.reviewValue" />} />
            </Reveal>
          </div>
        </Reveal>

        <Planner />
      </main>

      <footer className="border-t py-6 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-4 sm:px-6">
          <span><T k="footer.ministry" /></span>
          <Link href="/admin" className="hover:text-foreground"><T k="footer.admin" /></Link>
        </div>
      </footer>
    </>
  );
}

function Info({ icon, label, value, dark }: { icon: React.ReactNode; label: React.ReactNode; value: React.ReactNode; dark?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${dark ? "bg-primary text-white" : "bg-zinc-100 text-zinc-800"}`}>{icon}</span>
      <span className="min-w-0">
        <small className="block text-xs text-muted-foreground">{label}</small>
        <b className="block text-sm leading-snug font-medium">{value}</b>
      </span>
    </div>
  );
}
