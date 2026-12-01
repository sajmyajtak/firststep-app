import { and, desc, eq, sql } from "drizzle-orm";
import { CheckCircle2, Clock, Gift, Send, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { CopyField } from "@/components/common/copy-field";
import { ShareButton } from "@/components/common/share-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { REFERRAL_BONUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { transactions, users } from "@/lib/db/schema";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Pozvi přátele" };

function shortName(name: string) {
  const [first, last] = name.split(" ");
  return last ? `${first} ${last[0]}.` : first!;
}

export default async function ReferralPage() {
  const user = await requireUser("/pozvi-pratele");
  const h = await headers();
  const origin = process.env.APP_URL?.replace(/\/$/, "") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const link = `${origin}/signup?ref=${user.referralCode}`;
  const qr = await QRCode.toString(link, { type: "svg", margin: 0, color: { dark: "#0f2f2a", light: "#ffffff" } });

  const [friends, [earned]] = await Promise.all([
    db
      .select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl, createdAt: users.createdAt, done: users.referralBonusPaid })
      .from(users)
      .where(eq(users.referredById, user.id))
      .orderBy(desc(users.createdAt)),
    db
      .select({ sum: sql<number>`coalesce(sum(${transactions.amount}), 0)`.mapWith(Number) })
      .from(transactions)
      .where(and(eq(transactions.userId, user.id), eq(transactions.type, "referral"))),
  ]);
  const completed = friends.filter((f) => f.done).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="relative overflow-hidden rounded-[2rem] bg-night-2 px-6 py-10 text-white sm:px-10">
        <div className="pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-action opacity-25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 size-72 rounded-full bg-brand opacity-40 blur-3xl" />
        <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="text-sm font-medium text-white/70">Pozvi přátele</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              {formatMoney(REFERRAL_BONUS)} pro tebe, {formatMoney(REFERRAL_BONUS)} pro kamaráda
            </h1>
            <p className="mt-4 max-w-lg text-white/70">
              Pošli kamarádům svůj odkaz. Jakmile se zaregistrují a splní první výzvu, oba dostanete bonus. Počet pozvaných
              není omezený.
            </p>
          </div>
          <div className="flex flex-col gap-3 rounded-3xl bg-white/10 p-5 backdrop-blur">
            <p className="text-xs text-white/70">Tvůj kód</p>
            <p className="font-mono text-3xl font-semibold tracking-[0.2em]">{user.referralCode}</p>
            <CopyField value={link} label="Kopírovat odkaz" className="border-white/15 bg-white text-night" />
            <div className="flex items-center gap-4 rounded-2xl bg-white p-3 text-night">
              <div className="size-24 shrink-0 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
              <p className="text-sm font-semibold">Ať kamarád naskenuje kód — registrace s tvou pozvánkou se otevře sama.</p>
            </div>
            <ShareButton
              url={`/signup?ref=${user.referralCode}`}
              title="FirstStep"
              text={`Sbírej se mnou odměny za nové účty a tarify na FirstStep. Se mnou dostaneš bonus ${formatMoney(REFERRAL_BONUS)}:`}
            />
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { icon: UserPlus, k: "Pozvaní přátelé", v: String(friends.length) },
          { icon: CheckCircle2, k: "Splnili první výzvu", v: String(completed) },
          { icon: Gift, k: "Získáno za pozvánky", v: formatMoney(earned?.sum ?? 0) },
        ].map((s) => (
          <Card key={s.k} className="p-5">
            <s.icon className="size-5 text-brand" />
            <p className="mt-3 text-3xl font-semibold tracking-tight">{s.v}</p>
            <p className="text-sm text-muted-fg">{s.k}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Jak to funguje</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-5">
              {[
                { icon: Send, t: "Pošli odkaz", d: "Sdílej svůj odkaz nebo kód, třeba ve zprávě nebo na sociálních sítích." },
                { icon: UserPlus, t: "Kamarád se zaregistruje", d: "Přes tvůj odkaz, nebo zadá tvůj kód při registraci." },
                {
                  icon: Gift,
                  t: "Splní první výzvu",
                  d: `Po jejím schválení dostanete oba ${formatMoney(REFERRAL_BONUS)} do peněženky.`,
                },
              ].map((s, i) => (
                <li key={s.t} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
                    <s.icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-medium">
                      {i + 1}. {s.t}
                    </p>
                    <p className="text-sm text-muted-fg">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tvoji pozvaní</CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {friends.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-fg">Zatím nikdo. Pošli odkaz prvnímu kamarádovi!</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {friends.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 py-3">
                    <Avatar src={f.avatarUrl} name={f.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{shortName(f.name)}</p>
                      <p className="text-xs text-muted-fg">Registrace {formatDate(f.createdAt)}</p>
                    </div>
                    {f.done ? (
                      <Badge variant="success">+{formatMoney(REFERRAL_BONUS)}</Badge>
                    ) : (
                      <Badge>
                        <Clock /> Čeká na první výzvu
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
