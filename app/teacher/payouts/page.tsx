'use client';

import React, { useEffect, useState } from 'react';
import { Wallet, ArrowDownToLine, Banknote } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import StatCard from '@/components/lms/StatCard';
import { useTeacherWallet } from '@/hooks/useTeacherCourses';
import { teacherApi, formatPrice, formatPoints } from '@/services/lms';
import type { ApiError, LmsTeacherPayouts } from '@/types/lms';
import { ErrorNote, StatusBadge, LoadingBlock, formatDate } from '../_shared';

export default function PayoutsPage() {
  const { wallet, loading: walletLoading, error: walletError } = useTeacherWallet();
  const [payouts, setPayouts] = useState<LmsTeacherPayouts | null>(null);
  const [loadingPayouts, setLoadingPayouts] = useState(true);
  const [payoutError, setPayoutError] = useState<ApiError | null>(null);

  useEffect(() => {
    let active = true;
    teacherApi
      .getPayouts()
      .then((res) => {
        if (active) setPayouts(res);
      })
      .catch((err) => {
        if (active) setPayoutError(err as ApiError);
      })
      .finally(() => {
        if (active) setLoadingPayouts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const rupeeValue = wallet ? Math.round(wallet.balance_points * wallet.point_to_rupee) : 0;

  return (
    <TeacherLayout title="Payouts & Wallet" subtitle="Your earnings and payout history">
      <div className="space-y-8">
        {walletError && <ErrorNote error={walletError} />}
        {payoutError && <ErrorNote error={payoutError} />}

        {walletLoading && !wallet && <LoadingBlock label="Loading wallet…" />}

        {wallet && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="Balance" value={formatPoints(wallet.balance_points)} icon={Wallet} />
              <StatCard
                label="₹ value"
                value={`₹${new Intl.NumberFormat('en-IN').format(rupeeValue)}`}
                sub={`1 point = ₹${wallet.point_to_rupee}`}
                icon={Banknote}
              />
              <StatCard
                label="Payout-eligible"
                value={formatPrice(wallet.available_balance)}
                sub="Approved revenue ready for payout"
                icon={ArrowDownToLine}
              />
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-5 py-4">
                <h3 className="text-lg font-semibold text-gray-900">Wallet transactions</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Source</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Points</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Note</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {wallet.transactions.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                          No transactions yet.
                        </td>
                      </tr>
                    )}
                    {wallet.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900 capitalize">{tx.source}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          <span className={Number(tx.points) >= 0 ? 'text-green-600' : 'text-red-600'}>
                            {Number(tx.points) >= 0 ? '+' : ''}
                            {tx.points}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">{tx.note || '—'}</td>
                        <td className="px-4 py-3 text-sm text-gray-500">{formatDate(tx.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {loadingPayouts && !payouts && <LoadingBlock label="Loading payouts…" />}

        {payouts && (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 px-5 py-4">
              <h3 className="text-lg font-semibold text-gray-900">Payout history</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Period</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Gross</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Net</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Reference</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Processed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {payouts.payouts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">
                        No payouts yet.
                      </td>
                    </tr>
                  )}
                  {payouts.payouts.map((payout) => (
                    <tr key={payout.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {formatDate(payout.period_start)} → {formatDate(payout.period_end)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{formatPrice(payout.gross_amount)}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">{formatPrice(payout.net_amount)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={payout.status} />
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{payout.reference || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{formatDate(payout.processed_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
