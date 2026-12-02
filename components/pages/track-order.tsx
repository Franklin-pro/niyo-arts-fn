"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Alert, Button, Card, Input, Spin, Tag } from "antd";
import { SearchOutlined, TruckOutlined } from "@ant-design/icons";
import { getOrder } from "@/services/api";
import type { ApiOrder } from "@/services/api";

function statusLabel(value?: string) {
  return value?.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Pending";
}

function statusColor(value?: string) {
  const status = value?.toLowerCase() ?? "";
  if (["delivered", "completed", "fulfilled"].includes(status)) return "success";
  if (["shipped", "dispatched", "in_transit"].includes(status)) return "processing";
  if (["cancelled", "canceled", "failed"].includes(status)) return "error";
  return "warning";
}

function ReferenceForm({ initialReference, loading, onTrack }: { initialReference: string; loading: boolean; onTrack: (reference: string) => void }) {
  const [reference, setReference] = useState(initialReference);
  return (
    <form onSubmit={(event) => { event.preventDefault(); onTrack(reference.trim()); }} className="flex flex-col gap-3 sm:flex-row">
      <Input
        size="large"
        aria-label="Order reference"
        placeholder="e.g. NY-8348CCB41E026B1DF365F0868DD20370"
        value={reference}
        onChange={(event) => setReference(event.target.value)}
        prefix={<SearchOutlined className="text-zinc-400" />}
      />
      <Button size="large" type="primary" htmlType="submit" loading={loading} className="sm:min-w-40">Track order</Button>
    </form>
  );
}

function TrackOrderContent() {
  const params = useSearchParams();
  const router = useRouter();
  const queryReference = params.get("reference") ?? "";
  const [lookup, setLookup] = useState<{ reference: string; order?: ApiOrder; error?: string } | null>(null);
  const loading = !!queryReference && lookup?.reference !== queryReference;
  const order = lookup?.reference === queryReference ? lookup.order ?? null : null;
  const error = lookup?.reference === queryReference ? lookup.error ?? "" : "";

  useEffect(() => {
    if (!queryReference) return;
    let active = true;
    getOrder(queryReference)
      .then(({ data }) => { if (active) setLookup({ reference: queryReference, order: data }); })
      .catch((reason: unknown) => {
        if (!active) return;
        setLookup({ reference: queryReference, error: reason instanceof Error ? reason.message : "We couldn’t find an order with that reference." });
      });
    return () => { active = false; };
  }, [queryReference]);

  const submit = (value: string) => {
    if (!value) return;
    router.push(`/track-order?reference=${encodeURIComponent(value)}`);
  };

  return (
    <main className="min-h-[65vh] bg-[#f7f5f0] px-4 py-12 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[.24em] text-[#8d7130]">Niyo Arts · Order support</p>
          <h1 className="mt-3 font-serif text-4xl text-zinc-900 sm:text-5xl">Track your order</h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-zinc-600">Enter the order reference from your confirmation email to see its latest status.</p>
        </div>

        <Card className="rounded-2xl shadow-sm" styles={{ body: { padding: "clamp(20px, 5vw, 36px)" } }}>
          <ReferenceForm key={queryReference} initialReference={queryReference} loading={loading} onTrack={submit} />

          {loading && <div className="py-12 text-center"><Spin size="large" /><p className="mt-3 text-sm text-zinc-500">Looking up your order…</p></div>}
          {!loading && error && (
            <Alert className="mt-6" type="error" showIcon message="We couldn’t load this order" description={<>{error} If you placed this order while signed in, you can also find it in <Link href="/account">your account</Link>.</>} />
          )}
          {!loading && order && (
            <section className="mt-8 border-t border-zinc-100 pt-7" aria-live="polite">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-zinc-500">Order reference</p>
                  <h2 className="mt-1 break-all font-mono text-lg font-semibold text-zinc-900">{order.reference}</h2>
                </div>
                <Tag color={statusColor(order.status)} className="px-3 py-1 text-sm">{statusLabel(order.status)}</Tag>
              </div>
              <div className="mt-7 rounded-xl bg-[#f8f7f3] p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#8d7130]"><TruckOutlined /></span>
                  <div>
                    <p className="font-medium text-zinc-900">{statusLabel(order.status)}</p>
                    <p className="mt-1 text-sm text-zinc-600">Payment: {statusLabel(order.paymentStatus)}</p>
                  </div>
                </div>
                {order.updatedAt && <p className="mt-4 text-xs text-zinc-500">Last updated {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(order.updatedAt))}</p>}
              </div>
              <p className="mt-5 text-sm leading-6 text-zinc-600">For delivery questions, <Link href="/contact" className="font-medium text-[#80651f] underline underline-offset-4">contact our team</Link> and include your order reference.</p>
            </section>
          )}
        </Card>
        <p className="mt-5 text-center text-sm text-zinc-500">Need help? <Link href="/contact" className="underline underline-offset-4">Get in touch</Link></p>
      </div>
    </main>
  );
}

export function TrackOrderPage() {
  return <Suspense fallback={<main className="min-h-[65vh] p-12 text-center">Loading order tracking…</main>}><TrackOrderContent /></Suspense>;
}
