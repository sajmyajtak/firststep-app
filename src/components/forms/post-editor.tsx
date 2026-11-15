"use client";

import { CalendarClock, Globe, Lock, Users } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { savePostAction } from "@/actions/studio";
import { MultiImageUpload } from "@/components/common/image-upload";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import type { PostAccess } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { useFormToast } from "./use-form-toast";

type Tier = { id: string; name: string; price: number };

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PostEditor({
  tiers,
  post,
}: {
  tiers: Tier[];
  post?: {
    id: string;
    title: string;
    body: string;
    images: string[];
    videoUrl: string | null;
    access: PostAccess;
    minTierId: string | null;
    isPinned: boolean;
    publishedAt: Date;
  };
}) {
  const [state, action] = useActionState(savePostAction, undefined);
  useFormToast(state);
  const fe = state?.fieldErrors;
  const [access, setAccess] = useState<PostAccess>(post?.access ?? "public");
  const scheduledInitially = !!post && post.publishedAt > new Date();
  const [schedule, setSchedule] = useState(scheduledInitially);
  const [publishAt, setPublishAt] = useState(
    scheduledInitially ? toLocalInput(post!.publishedAt) : "",
  );
  const fmtPrice = (p: number) =>
    new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(p / 100);

  const options: { id: PostAccess; label: string; desc: string; icon: typeof Globe }[] = [
    { id: "public", label: "Veřejné", desc: "Uvidí kdokoliv", icon: Globe },
    { id: "members", label: "Všichni členové", desc: "Včetně bezplatných", icon: Users },
    { id: "paid", label: "Platící členové", desc: "Od vybrané úrovně", icon: Lock },
  ];

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_320px]">
      {post && <input type="hidden" name="id" value={post.id} />}
      {/* datetime-local has no timezone; convert to an ISO string in the browser's zone */}
      <input type="hidden" name="publishAt" value={schedule && publishAt ? new Date(publishAt).toISOString() : ""} />

      <Card className="flex flex-col gap-5 p-5 sm:p-7">
        <Field error={fe?.title}>
          <input
            name="title"
            defaultValue={post?.title}
            placeholder="Název příspěvku"
            maxLength={140}
            required
            className="w-full bg-transparent text-2xl font-semibold tracking-tight placeholder:text-muted-fg/60 focus:outline-none sm:text-3xl"
          />
        </Field>
        <Field error={fe?.body}>
          <textarea
            name="body"
            defaultValue={post?.body}
            placeholder="O čem chceš dnes psát? Odstavce odděl prázdným řádkem."
            className="field-sizing-content min-h-56 w-full resize-none bg-transparent text-[15px] leading-relaxed placeholder:text-muted-fg/60 focus:outline-none"
          />
        </Field>
        <div className="border-t border-border pt-5">
          <p className="mb-3 text-sm font-medium">Obrázky</p>
          <MultiImageUpload name="images" defaultValue={post?.images} />
        </div>
        <Field label="Odkaz na video" hint="YouTube nebo Vimeo — přehrávač se vloží do příspěvku." error={fe?.videoUrl}>
          <Input name="videoUrl" type="url" defaultValue={post?.videoUrl ?? ""} placeholder="https://youtube.com/watch?v=…" />
        </Field>
      </Card>

      <div className="flex flex-col gap-5">
        <Card className="p-5">
          <p className="mb-3 text-sm font-semibold">Kdo příspěvek uvidí?</p>
          <input type="hidden" name="access" value={access} />
          <div className="flex flex-col gap-2" role="radiogroup">
            {options.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={access === o.id}
                onClick={() => setAccess(o.id)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                  access === o.id ? "border-brand bg-brand-soft/60" : "border-border hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-lg",
                    access === o.id ? "bg-brand text-brand-fg" : "bg-muted text-muted-fg",
                  )}
                >
                  <o.icon className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-medium">{o.label}</span>
                  <span className="block text-xs text-muted-fg">{o.desc}</span>
                </span>
              </button>
            ))}
          </div>
          {access === "paid" && (
            <Field className="mt-4" label="Minimální úroveň" error={fe?.minTierId}>
              {tiers.length === 0 ? (
                <p className="text-xs text-muted-fg">
                  Nemáš žádné úrovně.{" "}
                  <Link href="/studio/tiers/new" className="text-brand hover:underline">
                    Vytvoř první
                  </Link>
                  .
                </p>
              ) : (
                <Select name="minTierId" defaultValue={post?.minTierId ?? ""}>
                  <option value="">Jakákoliv placená úroveň</option>
                  {tiers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({fmtPrice(t.price)}) a vyšší
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block text-sm font-medium">Připnout na stránku</span>
              <span className="block text-xs text-muted-fg">Zobrazí se nahoře mezi příspěvky</span>
            </span>
            <input type="checkbox" name="isPinned" defaultChecked={post?.isPinned} className="size-5 accent-[var(--brand)]" />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <CalendarClock className="size-4" /> Naplánovat
              </span>
              <span className="block text-xs text-muted-fg">Zveřejnit později</span>
            </span>
            <input
              type="checkbox"
              checked={schedule}
              onChange={(e) => setSchedule(e.target.checked)}
              className="size-5 accent-[var(--brand)]"
            />
          </label>
          {schedule && (
            <Field error={fe?.publishAt}>
              <Input
                type="datetime-local"
                value={publishAt}
                min={toLocalInput(new Date())}
                onChange={(e) => setPublishAt(e.target.value)}
                required
              />
            </Field>
          )}
        </Card>

        <div className="flex flex-col gap-2">
          <SubmitButton size="lg" pendingText="Ukládám…">
            {post ? "Uložit změny" : schedule ? "Naplánovat příspěvek" : "Publikovat"}
          </SubmitButton>
          <ButtonLink href="/studio/posts" variant="ghost">
            Zrušit
          </ButtonLink>
        </div>
      </div>
    </form>
  );
}
