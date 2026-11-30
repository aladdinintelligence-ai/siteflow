'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import {
  Truck,
  CheckCircle2,
  XCircle,
  MapPin,
  Building2,
  Calendar,
  AlertCircle,
  Lock,
  User,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';

export default function SupplierInvitePage() {
  const params = useParams();
  const token = params?.token as string;

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [vehicleReg, setVehicleReg] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [createAccount, setCreateAccount] = useState(false);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [resultState, setResultState] = useState<'accepted' | 'declined' | null>(null);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    api.orders
      .getByInviteToken(token)
      .then((res) => {
        if (res?.order) setOrder(res.order);
        else setError('Invitation link is invalid or has expired.');
      })
      .catch((err) => setError(err?.message || 'Unable to load invitation details.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!driverName.trim() || !vehicleReg.trim()) {
      setError('Driver name and vehicle registration are required.');
      return;
    }
    if (createAccount && password.length < 8) {
      setError('Please choose a password of at least 8 characters to create your supplier account.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.orders.respondToInvite(token, {
        action: 'accept',
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim(),
        vehicleReg: vehicleReg.trim().toUpperCase(),
        createAccount: createAccount ? { password, contactName: driverName.trim() } : undefined,
      });
      setResultState('accepted');
      setResultMsg(
        res?.createdSupplierAccount
          ? 'Booking accepted, driver allocated, and your SiteFlow Supplier account has been created!'
          : 'Booking accepted and driver/vehicle allocated. Site Manager and Gate Marshal have been notified.'
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to submit acceptance.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecline = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await api.orders.respondToInvite(token, {
        action: 'decline',
        declineReason: declineReason.trim() || 'Unable to fulfil order at requested time',
      });
      setResultState('declined');
      setResultMsg('Order declined. The Site Manager has been notified.');
    } catch (err: any) {
      setError(err?.message || 'Failed to decline order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-xs text-[#6B7280]">
        Verifying secure supplier invitation link...
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E7E5E0] rounded-2xl p-6 text-center space-y-3 shadow-sm">
          <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto" />
          <h1 className="text-base font-bold text-[#14171A]">Invalid Invitation Link</h1>
          <p className="text-xs text-[#6B7280]">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-2xl w-full mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E7E5E0] rounded-2xl p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Secure External Supplier Invitation
            </span>
          </div>
          <span className="font-mono text-xs font-bold bg-[#F8F8F6] px-2.5 py-1 rounded-full border border-[#E7E5E0]">
            {order.orderNumber}
          </span>
        </div>
        <h1 className="text-xl font-bold text-[#14171A]">
          Delivery Request for {order.externalSupplierName || order.supplierName}
        </h1>
        <p className="text-xs text-[#6B7280]">
          Customer: <strong className="text-[#14171A]">{order.customerName || 'DJ Civils Ltd'}</strong> • Ordered by:{' '}
          <strong className="text-[#14171A]">{order.orderedBy || 'Chris Jones (Site Manager)'}</strong>
        </p>

        {/* Order Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E7E5E0] text-xs">
          <div className="p-3 bg-[#F8F8F6] rounded-xl border border-[#E7E5E0]">
            <span className="text-[10px] font-semibold uppercase text-[#6B7280] flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Site & Destination
            </span>
            <span className="font-bold text-[#14171A] block mt-0.5">{order.siteName}</span>
            <span className="text-[#4B5563]">{order.destinationName}</span>
          </div>
          <div className="p-3 bg-[#F8F8F6] rounded-xl border border-[#E7E5E0]">
            <span className="text-[10px] font-semibold uppercase text-[#6B7280] flex items-center gap-1">
              <Building2 className="w-3 h-3" /> Material / Service
            </span>
            <span className="font-bold text-[#14171A] block mt-0.5">{order.category}</span>
            <span className="text-[#4B5563]">
              {order.orderedQty} {order.unit} • {order.timeSlot}
            </span>
          </div>
        </div>
        {order.description && (
          <p className="text-xs text-[#4B5563] bg-[#F8F8F6] p-3 rounded-xl border border-[#E7E5E0]">
            {order.description}
          </p>
        )}
      </div>

      {resultState ? (
        <div className="bg-white border border-[#E7E5E0] rounded-2xl p-6 text-center space-y-4 shadow-xs">
          {resultState === 'accepted' ? (
            <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
          ) : (
            <XCircle className="w-10 h-10 text-[#DC2626] mx-auto" />
          )}
          <h2 className="text-base font-bold text-[#14171A]">
            {resultState === 'accepted' ? 'Order Accepted & Dispatched' : 'Order Declined'}
          </h2>
          <p className="text-xs text-[#6B7280]">{resultMsg}</p>
          {createAccount && resultState === 'accepted' && (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 h-10 px-5 bg-[#14171A] text-white rounded-xl text-xs font-semibold"
            >
              <span>Sign In to Supplier Portal</span>
            </Link>
          )}
        </div>
      ) : (
        <form onSubmit={handleAccept} className="bg-white border border-[#E7E5E0] rounded-2xl p-6 space-y-4 shadow-xs text-xs">
          <h2 className="text-sm font-bold text-[#14171A] flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#2563EB]" />
            <span>Accept Order & Allocate Driver / Vehicle</span>
          </h2>

          {error && (
            <div className="p-3 bg-[#FEE2E2] border border-[#FCA5A5] rounded-xl text-[#DC2626] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-[#6B7280] block mb-1 uppercase text-[10px]">
                Assigned Driver Name *
              </label>
              <input
                type="text"
                required
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="e.g. John Smith"
                className="w-full h-10 px-3 border border-[#E7E5E0] rounded-lg"
              />
            </div>
            <div>
              <label className="font-semibold text-[#6B7280] block mb-1 uppercase text-[10px]">
                Vehicle Registration *
              </label>
              <input
                type="text"
                required
                value={vehicleReg}
                onChange={(e) => setVehicleReg(e.target.value.toUpperCase())}
                placeholder="e.g. KY21 ABC"
                className="w-full h-10 px-3 border border-[#E7E5E0] rounded-lg font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-[#6B7280] block mb-1 uppercase text-[10px]">
              Driver Mobile Phone (Optional)
            </label>
            <input
              type="text"
              value={driverPhone}
              onChange={(e) => setDriverPhone(e.target.value)}
              placeholder="+44 7700 900123"
              className="w-full h-10 px-3 border border-[#E7E5E0] rounded-lg"
            />
          </div>

          {/* Optional Account Creation */}
          <div className="p-3.5 bg-[#F8F8F6] rounded-xl border border-[#E7E5E0] space-y-3">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#14171A]">
              <input
                type="checkbox"
                checked={createAccount}
                onChange={(e) => setCreateAccount(e.target.checked)}
                className="rounded"
              />
              <span>Create a free SiteFlow Supplier Account ({order.externalSupplierEmail})</span>
            </label>
            {createAccount && (
              <div>
                <label className="font-semibold text-[#6B7280] block mb-1 uppercase text-[10px]">
                  Set Account Password (min 8 chars)
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a secure password"
                    className="w-full h-9 pl-8 pr-3 bg-white border border-[#E7E5E0] rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#E7E5E0]">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="Reason if declining..."
                className="h-9 px-3 border border-[#E7E5E0] rounded-lg text-xs w-44"
              />
              <button
                type="button"
                disabled={submitting}
                onClick={handleDecline}
                className="h-9 px-3 bg-white hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FCA5A5] rounded-lg font-semibold cursor-pointer"
              >
                Decline
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-5 bg-[#14171A] hover:bg-[#2A2F35] text-white rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#F5B301]" />
              <span>{submitting ? 'Submitting...' : 'Accept Order & Allocate Driver'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
