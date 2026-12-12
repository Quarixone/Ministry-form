"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { login, type LoginState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { LangSwitch } from "@/components/lang-switch";
import { useT } from "@/lib/i18n";

const field = "h-11 rounded-xl bg-white ps-10 text-[15px] shadow-xs md:text-sm";

export function LoginCard() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, null);
  const [show, setShow] = useState(false);
  const reduce = useReducedMotion();
  const { t, server } = useT();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 24, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      className="w-full max-w-[400px]"
    >
      <div className="mb-4 flex justify-end">
        <LangSwitch />
      </div>
      <motion.div
        key={state?.at ?? "card"}
        animate={state?.error && !reduce ? { x: [0, -10, 10, -6, 6, 0] } : undefined}
        transition={{ duration: 0.45 }}
        className="rounded-3xl border border-zinc-200 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,.04),0_24px_60px_-20px_rgba(0,0,0,.25)] sm:p-8"
      >
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={reduce ? false : { scale: 0.6, rotate: -8, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 16, delay: 0.12 }}
            className="grid size-20 place-items-center rounded-2xl border bg-zinc-50"
          >
            <Image src="/emblem.png" alt={t("brand.emblem")} width={176} height={168} priority className="h-auto w-14" />
          </motion.div>
          <span className="mt-5 inline-flex h-6 items-center gap-1.5 rounded-full border bg-zinc-50 px-2.5 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="size-3.5" /> {t("login.badge")}
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">{t("login.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("login.subtitle")}</p>
        </div>

        <form action={action} className="mt-7 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="id">{t("login.id")}</Label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="id" name="id" required autoComplete="username" autoFocus defaultValue={state?.id} placeholder={t("login.idPh")} aria-invalid={!!state?.error} className={field} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">{t("login.password")}</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="password" name="password" type={show ? "text" : "password"} required autoComplete="current-password" placeholder={t("login.passwordPh")} aria-invalid={!!state?.error} className={cn(field, "pe-11")} />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? t("login.hide") : t("login.show")}
                className="absolute top-1/2 end-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-zinc-100 hover:text-foreground"
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {state?.error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700"
            >
              {server(state.error)}
            </motion.p>
          )}

          <Button type="submit" disabled={pending} className="group mt-1 h-11 rounded-xl text-[15px] hover:bg-primary/90">
            {pending ? <Loader2 className="animate-spin" /> : null}
            {pending ? t("login.submitting") : t("login.submit")}
            {!pending && <ArrowRight className="transition-transform duration-300 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />}
          </Button>
        </form>
      </motion.div>

      <Link href="/" className="mt-5 flex items-center justify-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-3.5 rtl:rotate-180" /> {t("login.back")}
      </Link>
    </motion.div>
  );
}
