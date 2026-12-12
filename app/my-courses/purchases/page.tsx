'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { studentApi, formatPrice } from '@/services/lms';
import type { LmsPurchaseHistory } from '@/types/lms';
import { Wallet, CreditCard, ArrowLeft, ReceiptText } from 'lucide-react';
import { useAuth } from '@/app/contexts/AuthContext';

function formatDate(d: string | null | undefined): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function PurchaseHistoryPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const [purchases, setPurchases] = useState<LmsPurchaseHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=%2Fmy-courses%2Fpurchases');
      return;
    }
    studentApi
      .getMyPurchases()
      .then((list) => setPurchases(list))
      .catch(() => setPurchases([]))
      .finally(() => setLoading(false));
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="min-h-screen bg-[#F8F9FF]">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Link
          href="/my-courses"
          className="inline-flex items-center gap-1 text-sm font-medium text-[#00685F] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Courses
        </Link>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#00685F]">Payment records</p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#121C28]">Purchase History</h1>
          <p className="mt-1 text-sm text-[#3D4947]">
            Every course you bought, with how you paid — wallet points or payment gateway.
          </p>
        </div>

        {loading ? (
          <div className="mt-8 rounded-xl border border-[#BCC9C6] bg-white p-8 text-center text-sm text-gray-500">
            Loading your purchases…
          </div>
        ) : purchases.length === 0 ? (
          <div className="mt-8 rounded-xl border border-[#BCC9C6] bg-white p-10 text-center">
            <ReceiptText className="mx-auto h-10 w-10 text-[#00685F]" />
            <p className="mt-3 text-base font-semibold text-[#121C28]">No purchases yet</p>
            <p className="mt-1 text-sm text-[#3D4947]">Courses you buy will appear here.</p>
            <Link
              href="/courses"
              className="mt-4 inline-block rounded-lg px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
              style={{ background: 'linear-gradient(90deg, #0D9488 0%, #2563EB 100%)' }}
            >
              Explore Courses
            </Link>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-xl border border-[#BCC9C6] bg-white shadow-sm">
            <div className="divide-y divide-gray-100">
              {purchases.map((p) => (
                <div key={p.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-[#008378] to-[#0051D5]">
                      {p.course?.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.course.thumbnail_url} alt={p.course.title} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      {p.course ? (
                        <Link
                          href={`/courses/${p.course.slug}`}
                          className="truncate text-sm font-bold text-[#121C28] hover:text-[#00685F]"
                        >
                          {p.course.title}
                        </Link>
                      ) : (
                        <span className="text-sm font-bold text-[#121C28]">Course removed</span>
                      )}
                      <p className="mt-0.5 text-xs text-[#6D7A77]">Purchased {formatDate(p.purchased_at)}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
                    <span className="text-base font-extrabold text-[#121C28]">{formatPrice(p.net_amount)}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.payment_channel === 'gateway'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-teal-100 text-teal-700'
                      }`}
                    >
                      {p.payment_channel === 'gateway' ? (
                        <>
                          <CreditCard className="h-3.5 w-3.5" /> Payment Gateway
                        </>
                      ) : (
                        <>
                          <Wallet className="h-3.5 w-3.5" /> Wallet Points
                        </>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}