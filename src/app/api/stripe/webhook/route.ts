import { getStripe, handleStripeEvent, isStripeEnabled } from "@/lib/payments";

export async function POST(request: Request) {
  if (!isStripeEnabled() || !process.env.STRIPE_WEBHOOK_SECRET) {
    return Response.json({ error: "Stripe není nakonfigurovaný" }, { status: 400 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Chybí podpis" }, { status: 400 });

  const body = await request.text();
  let event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return Response.json({ error: `Neplatný podpis: ${(err as Error).message}` }, { status: 400 });
  }

  try {
    await handleStripeEvent(event);
  } catch (err) {
    console.error("Stripe webhook error", err);
    return Response.json({ error: "Zpracování selhalo" }, { status: 500 });
  }
  return Response.json({ received: true });
}
