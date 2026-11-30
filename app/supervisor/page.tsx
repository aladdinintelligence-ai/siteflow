'use client';

import React, { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { Visit, DiscrepancyRecord } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import {
  CheckCircle2,
  AlertTriangle,
  Camera,
  FileCheck,
  Truck,
  Wrench,
  Clock,
  ShieldCheck,
  ClipboardCheck,
  PenTool,
  Calendar,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SupervisorPage() {
  const {
    visits,
    orders,
    sites,
    currentSiteId,
    verifyDelivery,
    updateOrderLifecycle,
  } = useAppStore();

  const [siteFilter, setSiteFilter] = useState<string>(currentSiteId || 'all');
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [receivedQty, setReceivedQty] = useState<number>(0);
  const [isDisputed, setIsDisputed] = useState<boolean>(false);
  const [reasonCode, setReasonCode] = useState<DiscrepancyRecord['reasonCode']>('shortage');
  const [notes, setNotes] = useState<string>('');
  const [receiverSignature, setReceiverSignature] = useState<string>('Gary Nolan (Receiving)');
  const [photoPreview, setPhotoPreview] = useState<string>('');

  const onSiteQueue = useMemo(() => {
    return visits.filter(
      (v) =>
        (siteFilter === 'all' || v.siteId === siteFilter) &&
        ['on_site', 'flagged'].includes(v.status)
    );
  }, [visits, siteFilter]);

  const verifiedHistory = useMemo(() => {
    return visits.filter(
      (v) =>
        (siteFilter === 'all' || v.siteId === siteFilter) &&
        ['verified', 'completed'].includes(v.status)
    );
  }, [visits, siteFilter]);

  const plantAndServiceOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        (siteFilter === 'all' || o.siteId === siteFilter) &&
        (o.bookingSubtype === 'plant_hire' || o.bookingSubtype === 'service' || o.type === 'service') &&
        o.status !== 'declined'
    );
  }, [orders, siteFilter]);

  const openVerification = (visit: Visit) => {
    setSelectedVisit(visit);
    setReceivedQty(visit.dispatchedQty);
    setIsDisputed(false);
    setNotes('');
    setPhotoPreview('');
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) setPhotoPreview(ev.target.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmVerification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVisit) return;
    const proofSummary = `${notes ? notes + ' | ' : ''}Signed: ${receiverSignature}${photoPreview ? ' | Photo attached' : ''}`;
    verifyDelivery(selectedVisit.id, receivedQty, isDisputed, proofSummary, isDisputed ? reasonCode : undefined);
    setSelectedVisit(null);
  };

  return (
    <div className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#14171A] tracking-tight">
              Physical Delivery Verification & Receiving
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-semibold border border-[#BBF7D0]">
              /supervisor
            </span>
          </div>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Verify received quantities, log shortages/discrepancies with photo & signature evidence, and sign off plant hire or service attendance.
          </p>
        </div>

        <select
          value={siteFilter}
          onChange={(e) => setSiteFilter(e.target.value)}
          className="h-10 px-3 bg-white border border-[#E7E5E0] rounded-xl text-xs font-semibold text-[#14171A] cursor-pointer"
        >
          <option value="all">All Sites</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7E5E0] rounded-[16px] p-5 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Awaiting Physical Sign-Off
          </span>
          <span className="text-2xl font-bold text-[#B45309] block mt-1 tabular-nums">
            {onSiteQueue.length}
          </span>
          <span className="text-[11px] text-[#6B7280]">Vehicles currently on site</span>
        </div>

        <div className="bg-white border border-[#E7E5E0] rounded-[16px] p-5 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Plant Hire & Site Services
          </span>
          <span className="text-2xl font-bold text-[#2563EB] block mt-1 tabular-nums">
            {plantAndServiceOrders.length}
          </span>
          <span className="text-[11px] text-[#6B7280]">Active hire & attendance records</span>
        </div>

        <div className="bg-white border border-[#E7E5E0] rounded-[16px] p-5 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Verified & Signed Off
          </span>
          <span className="text-2xl font-bold text-[#16A34A] block mt-1 tabular-nums">
            {verifiedHistory.length}
          </span>
          <span className="text-[11px] text-[#6B7280]">Audit-certified receipts</span>
        </div>
      </div>

      {/* On-Site Receiving Queue */}
      <div className="bg-white border border-[#E7E5E0] rounded-[16px] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E7E5E0] bg-[#FAFAFA] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#14171A]">On-Site Deliveries Awaiting Verification</h2>
            <p className="text-xs text-[#6B7280]">Confirm actual received quantity, attach docket photo, and capture receiver sign-off.</p>
          </div>
        </div>

        <div className="divide-y divide-[#E7E5E0]">
          {onSiteQueue.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B7280]">
              No vehicles currently awaiting physical sign-off on site.
            </div>
          ) : (
            onSiteQueue.map((visit) => (
              <div key={visit.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F9FAFB]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#14171A]">{visit.orderNumber}</span>
                    <StatusBadge status={visit.status} size="sm" />
                    <span className="font-mono text-xs bg-[#F3F4F6] px-2 py-0.5 rounded">{visit.vehicleReg}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#14171A]">
                    {visit.category} • {visit.dispatchedQty} {visit.unit} ({visit.supplierName})
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    Destination: <strong>{visit.destinationName}</strong> ({visit.siteName})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openVerification(visit)}
                  className="h-9 px-4 bg-[#14171A] hover:bg-[#2A2F35] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <ClipboardCheck className="w-4 h-4 text-[#F5B301]" />
                  <span>Verify & Sign Off</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Plant Hire & Site Services Lifecycle */}
      <div className="bg-white border border-[#E7E5E0] rounded-[16px] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E7E5E0] bg-[#FAFAFA]">
          <h2 className="text-sm font-bold text-[#14171A]">Plant Hire & Site Service Attendance</h2>
          <p className="text-xs text-[#6B7280]">Track hire periods, off-hire collections OUT, and service attendance completion (e.g. toilet servicing, tyre repairs).</p>
        </div>

        <div className="divide-y divide-[#E7E5E0]">
          {plantAndServiceOrders.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B7280]">
              No plant hire or service bookings for this site filter.
            </div>
          ) : (
            plantAndServiceOrders.map((order) => {
              const isPlant = order.bookingSubtype === 'plant_hire';
              return (
                <div key={order.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#14171A]">{order.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[10px] font-bold uppercase">
                        {isPlant ? 'Plant Hire' : 'Site Service'}
                      </span>
                      <StatusBadge status={order.status} size="sm" />
                    </div>
                    <p className="font-semibold text-[#14171A]">{order.category} — {order.supplierName}</p>
                    {isPlant ? (
                      <p className="text-[11px] text-[#6B7280]">
                        Asset: <strong>{order.hireDetails?.equipmentId || 'TBC'}</strong> • Start: {order.hireDetails?.hireStartDate || order.requestedDate}
                        {order.hireDetails?.offHireAt && ` • Off-Hired: ${new Date(order.hireDetails.offHireAt).toLocaleDateString()}`}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#6B7280]">
                        Attendance Status: <strong className="uppercase">{order.serviceDetails?.attendanceStatus || 'pending'}</strong>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isPlant ? (
                      !order.hireDetails?.offHireAt ? (
                        <button
                          type="button"
                          onClick={() => updateOrderLifecycle(order.id, { offHire: true, collectionScheduled: true })}
                          className="h-9 px-3.5 bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#B45309] border border-[#FDE68A] rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Mark Off-Hire & Schedule Collection OUT
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-[#16A34A] flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Collection OUT Scheduled
                        </span>
                      )
                    ) : (
                      order.serviceDetails?.attendanceStatus !== 'completed' ? (
                        <button
                          type="button"
                          onClick={() => updateOrderLifecycle(order.id, { attendanceStatus: 'completed', attendanceNotes: 'Service attendance verified on site' })}
                          className="h-9 px-3.5 bg-[#14171A] hover:bg-[#2A2F35] text-white rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Confirm Service Completed
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-[#16A34A] flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Service Signed Off
                        </span>
                      )
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Audit History of Verified Deliveries */}
      <div className="bg-white border border-[#E7E5E0] rounded-[16px] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E7E5E0] bg-[#FAFAFA]">
          <h2 className="text-sm font-bold text-[#14171A]">Verified Delivery & Discrepancy Audit History</h2>
        </div>
        <div className="divide-y divide-[#E7E5E0]">
          {verifiedHistory.map((v) => (
            <div key={v.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-mono font-bold text-[#14171A]">{v.orderNumber}</span>
                <span className="text-[#6B7280] ml-2">{v.category} ({v.receivedQty ?? v.dispatchedQty} / {v.orderedQty} {v.unit})</span>
                {v.proofNote && <p className="text-[11px] text-[#4B5563] mt-0.5">{v.proofNote}</p>}
              </div>
              <div className="flex items-center gap-2">
                {v.discrepancy && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[10px] font-bold">
                    Variance: {v.discrepancy.varianceQty} {v.unit}
                  </span>
                )}
                <StatusBadge status={v.status} size="sm" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Verification Modal */}
      {selectedVisit && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmVerification}
            className="bg-white border border-[#E7E5E0] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E7E5E0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#14171A]">Physical Delivery Sign-Off</h3>
                <p className="text-[#6B7280]">
                  {selectedVisit.orderNumber} • {selectedVisit.vehicleReg} • {selectedVisit.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVisit(null)}
                className="text-[#6B7280] hover:text-[#14171A] font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-[#6B7280] uppercase text-[10px] block mb-1">
                  Dispatched Qty ({selectedVisit.unit})
                </label>
                <input
                  type="text"
                  disabled
                  value={`${selectedVisit.dispatchedQty} ${selectedVisit.unit}`}
                  className="w-full h-9 px-3 bg-[#F8F8F6] border border-[#E7E5E0] rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="font-semibold text-[#6B7280] uppercase text-[10px] block mb-1">
                  Actual Received Qty *
                </label>
                <input
                  type="number"
                  step="any"
                  value={receivedQty}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setReceivedQty(val);
                    if (Math.abs(val - selectedVisit.dispatchedQty) > 0.01) {
                      setIsDisputed(true);
                    }
                  }}
                  className="w-full h-9 px-3 border border-[#E7E5E0] rounded-lg font-mono font-bold"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 font-semibold text-[#B45309] cursor-pointer">
              <input
                type="checkbox"
                checked={isDisputed}
                onChange={(e) => setIsDisputed(e.target.checked)}
              />
              <span>Flag Shortage / Damage / Spec Discrepancy</span>
            </label>

            {isDisputed && (
              <select
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value as any)}
                className="w-full h-9 px-3 border border-[#FCA5A5] bg-[#FEF2F2] rounded-lg text-[#DC2626] font-semibold"
              >
                <option value="shortage">Shortage / Under-delivery</option>
                <option value="damaged">Damaged Goods</option>
                <option value="rejected_spec">Rejected Specification</option>
                <option value="moisture_loss">Moisture / Weight Loss</option>
                <option value="late_arrival">Late Arrival</option>
              </select>
            )}

            <div>
              <label className="font-semibold text-[#6B7280] uppercase text-[10px] block mb-1">
                Photo Evidence (Delivery Docket / Load)
              </label>
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="text-[11px]" />
              {photoPreview && (
                <img src={photoPreview} alt="Docket Preview" className="mt-2 h-24 rounded-lg border border-[#E7E5E0] object-cover" />
              )}
            </div>

            <div>
              <label className="font-semibold text-[#6B7280] uppercase text-[10px] block mb-1">
                Receiver Signature / Name *
              </label>
              <input
                type="text"
                required
                value={receiverSignature}
                onChange={(e) => setReceiverSignature(e.target.value)}
                className="w-full h-9 px-3 border border-[#E7E5E0] rounded-lg font-medium"
              />
            </div>

            <div>
              <label className="font-semibold text-[#6B7280] uppercase text-[10px] block mb-1">
                Verification Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes on delivery condition, slump test, or discrepancy..."
                className="w-full p-2.5 border border-[#E7E5E0] rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E7E5E0]">
              <button
                type="button"
                onClick={() => setSelectedVisit(null)}
                className="h-9 px-4 border border-[#E7E5E0] rounded-lg font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-5 bg-[#14171A] text-white rounded-lg font-bold cursor-pointer"
              >
                Confirm Physical Verification
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
