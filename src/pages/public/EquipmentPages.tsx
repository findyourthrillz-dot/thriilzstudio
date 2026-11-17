import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2 } from 'lucide-react';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { calculateRentalQuote, formatCurrency, hasDateRangeOverlap } from '../../shared/domain';
import type { EquipmentItem } from '../../shared/types';
import { SafeImage } from '../../components/common/SafeImage';

const EQUIPMENT_CATEGORIES = [
  'All',
  'Cameras',
  'Lenses',
  'Lighting',
  'Audio Equipment',
  'Video Equipment',
  'Grip Equipment',
];

const CITY_FILTERS = ['All Cities', ...DELTA_LAUNCH_CITIES.map((c) => c.city)];

export function EquipmentCataloguePage() {
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [category, setCategory] = useState('All');
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getPublicEquipment(category, cityFilter === 'All Cities' ? undefined : cityFilter)
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, [category, cityFilter]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-mono text-[#FF4D00]">Division 04 · Delta State Equipment Vault</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
            Cinema Packages &amp; Production Resources
          </h1>
          <p className="text-base text-[#A1A1AA]">
            Studio-owned and vetted partner inventory staged in Asaba and Warri, with regional
            dispatch to Abraka and Ughelli by schedule. Every reservation is checked against
            confirmed bookings and maintenance calendars before approval.
          </p>
        </div>
        <Link
          to="/auth/register"
          className="px-5 py-2.5 text-sm font-semibold border border-white/20 text-[#FFFFFF] rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 self-start"
        >
          List Partner Equipment
        </Link>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#FF4D00] text-[#0A0A0A]'
                  : 'bg-[#121212] text-[#A1A1AA] border border-white/10 hover:text-[#FFFFFF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter equipment by city">
          {CITY_FILTERS.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setCityFilter(city)}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-colors whitespace-nowrap ${
                cityFilter === city
                  ? 'bg-white/15 text-[#FFFFFF] border border-[#FF4D00]/60'
                  : 'bg-[#121212] text-[#A1A1AA] border border-white/10 hover:text-[#FFFFFF]'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-xl bg-[#121212] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-[#121212] border border-white/10 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-[#A1A1AA]">
            No approved equipment inventory is stationed directly in “{cityFilter}” for “{category}”.
            Equipment for Abraka or Ughelli shoots can be requested from our Asaba and Warri hubs.
          </p>
          {cityFilter !== 'All Cities' && (
            <button
              type="button"
              onClick={() => setCityFilter('All Cities')}
              className="px-4 py-2 text-xs font-semibold bg-white/10 text-[#FFFFFF] rounded-lg hover:bg-white/15"
            >
              Show All Inventory
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((eq) => (
            <Link
              key={eq.id}
              to={`/equipment/${eq.slug}`}
              className="group bg-[#121212] border border-white/10 hover:border-white/25 rounded-xl overflow-hidden flex flex-col transition-colors"
            >
              <div className="aspect-[4/3] bg-[#181818] overflow-hidden">
                <SafeImage
                  src={eq.imageUrl}
                  alt={eq.name}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="text-xs text-[#A1A1AA] mb-1.5">
                    {eq.category} · {eq.locationCity} ·{' '}
                    {eq.ownershipType === 'studio_owned' ? 'Studio Vault' : eq.ownerName}
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] transition-colors">
                    {eq.name}
                  </h2>
                  <p className="text-xs text-[#A1A1AA] mt-2 line-clamp-2">{eq.description}</p>
                </div>
                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                  <span className="text-[#FF4D00] font-semibold tabular-nums">
                    {formatCurrency(eq.dailyRateMinor, eq.currency)} / day
                  </span>
                  <span className="text-zinc-400 tabular-nums">
                    Deposit {formatCurrency(eq.securityDepositMinor, eq.currency)}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function EquipmentDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [item, setItem] = useState<EquipmentItem | null>(null);
  const [loading, setLoading] = useState(true);

  const [requesterName, setRequesterName] = useState(user?.fullName || '');
  const [requesterEmail, setRequesterEmail] = useState(user?.email || '');
  const [requesterPhone, setRequesterPhone] = useState(user?.phone || '');
  const [startDate, setStartDate] = useState('2026-12-21');
  const [endDate, setEndDate] = useState('2026-12-23');
  const [projectNotes, setProjectNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedRef, setConfirmedRef] = useState('');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getEquipmentBySlug(slug)
      .then((res) => setItem(res.item))
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const liveConflict = useMemo(() => {
    if (!item || !startDate || !endDate) return null;
    const bookingHit = item.confirmedBookings.find((b) =>
      hasDateRangeOverlap(startDate, endDate, b.startDate, b.endDate)
    );
    if (bookingHit) {
      return `Overlaps confirmed booking ${bookingHit.reference} (${bookingHit.startDate} to ${bookingHit.endDate})`;
    }
    const maintHit = item.maintenanceWindows.find((m) =>
      hasDateRangeOverlap(startDate, endDate, m.startDate, m.endDate)
    );
    if (maintHit) {
      return `Overlaps maintenance window (${maintHit.startDate} to ${maintHit.endDate})`;
    }
    return null;
  }, [item, startDate, endDate]);

  const quote = useMemo(() => {
    if (!item) return null;
    return calculateRentalQuote(item.dailyRateMinor, item.securityDepositMinor, startDate, endDate);
  }, [item, startDate, endDate]);

  async function handleRentalSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitRentalRequest({
        equipmentId: item.id,
        requesterName,
        requesterEmail,
        requesterPhone,
        startDate,
        endDate,
        projectNotes,
      });
      setConfirmedRef(res.rental.reference);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit rental enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="max-w-6xl mx-auto px-6 py-20 text-sm text-[#A1A1AA]">Loading equipment…</div>;
  }

  if (!item) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-20 space-y-4">
        <h1 className="font-display text-3xl font-bold">Equipment Not Found</h1>
        <Link to="/equipment" className="text-sm text-[#FF4D00] hover:underline">
          Back to Equipment Catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-14 space-y-12">
      <Link
        to="/equipment"
        className="inline-flex items-center gap-2 text-xs font-mono text-[#A1A1AA] hover:text-[#FFFFFF]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to Equipment Vault
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 space-y-6">
          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-white/10 bg-[#121212]">
            <SafeImage src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
          </div>

          <div className="bg-[#121212] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Technical Specifications</h2>
            <ul className="space-y-2 text-sm text-[#A1A1AA]">
              {item.specs.map((s) => (
                <li key={s} className="pb-2 border-b border-white/10 last:border-b-0 last:pb-0">
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#121212] border border-white/10 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-[#FF4D00]">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              Blocked Dates (Confirmed Bookings &amp; Maintenance)
            </div>
            {item.confirmedBookings.length === 0 && item.maintenanceWindows.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">No upcoming blocked windows recorded.</p>
            ) : (
              <ul className="space-y-1.5 text-xs font-mono text-zinc-300 tabular-nums">
                {item.confirmedBookings.map((b) => (
                  <li key={b.reference}>
                    Booked ({b.reference}): {b.startDate} to {b.endDate}
                  </li>
                ))}
                {item.maintenanceWindows.map((m) => (
                  <li key={m.startDate}>
                    Maintenance ({m.reason}): {m.startDate} to {m.endDate}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="text-xs font-mono text-[#FF4D00]">
              {item.category} · {item.locationCity}, Delta State · Condition: {item.condition}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {item.name}
            </h1>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">{item.description}</p>
            <div className="flex flex-wrap gap-6 pt-2 text-sm font-mono tabular-nums">
              <div>
                <div className="text-xs text-[#A1A1AA]">Daily Rate</div>
                <div className="text-lg font-semibold text-[#FFFFFF]">
                  {formatCurrency(item.dailyRateMinor, item.currency)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#A1A1AA]">Refundable Deposit</div>
                <div className="text-lg font-semibold text-[#FFFFFF]">
                  {formatCurrency(item.securityDepositMinor, item.currency)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#A1A1AA]">Owner</div>
                <div className="text-lg font-semibold text-[#FFFFFF]">{item.ownerName}</div>
              </div>
            </div>
          </div>

          {confirmedRef ? (
            <div className="bg-[#121212] border border-emerald-500/30 rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Request Logged · Status: Pending Approval
              </div>
              <h2 className="font-display text-xl font-semibold">
                Rental Enquiry {confirmedRef} Submitted
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Dates have been checked and your request is queued for Studio Operations review,
                formal quotation, and payment verification before confirmation.
              </p>
              <button
                type="button"
                onClick={() => setConfirmedRef('')}
                className="px-4 py-2 text-xs font-semibold bg-white/10 rounded-lg hover:bg-white/15"
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleRentalSubmit}
              className="bg-[#121212] border border-white/10 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold">
                Check Availability &amp; Request Rental
              </h2>

              {error && (
                <div role="alert" className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {error}
                </div>
              )}

              {liveConflict && (
                <div role="alert" className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                  Conflict Detected: {liveConflict}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rnt-start" className="block text-xs text-[#A1A1AA] mb-1">
                    Pickup Date *
                  </label>
                  <input
                    id="rnt-start"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
                  />
                </div>
                <div>
                  <label htmlFor="rnt-end" className="block text-xs text-[#A1A1AA] mb-1">
                    Return Date *
                  </label>
                  <input
                    id="rnt-end"
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
                  />
                </div>
              </div>

              {quote && (
                <div className="bg-[#0A0A0A] border border-white/10 rounded-lg p-4 space-y-2 text-xs font-mono tabular-nums">
                  <div className="flex justify-between text-[#A1A1AA]">
                    <span>Rental ({quote.days} days)</span>
                    <span>{formatCurrency(quote.subtotalMinor, item.currency)}</span>
                  </div>
                  <div className="flex justify-between text-[#A1A1AA]">
                    <span>VAT (7.5%)</span>
                    <span>{formatCurrency(quote.vatMinor, item.currency)}</span>
                  </div>
                  <div className="flex justify-between text-[#A1A1AA]">
                    <span>Security Deposit</span>
                    <span>{formatCurrency(quote.securityDepositMinor, item.currency)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-[#FFFFFF] pt-2 border-t border-white/10">
                    <span>Estimated Total</span>
                    <span className="text-[#FF4D00]">
                      {formatCurrency(quote.totalPayableMinor, item.currency)}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rnt-name" className="block text-xs text-[#A1A1AA] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="rnt-name"
                    type="text"
                    required
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
                  />
                </div>
                <div>
                  <label htmlFor="rnt-phone" className="block text-xs text-[#A1A1AA] mb-1">
                    Phone *
                  </label>
                  <input
                    id="rnt-phone"
                    type="tel"
                    required
                    value={requesterPhone}
                    onChange={(e) => setRequesterPhone(e.target.value)}
                    placeholder="+234 803 123 4567"
                    className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rnt-email" className="block text-xs text-[#A1A1AA] mb-1">
                  Email *
                </label>
                <input
                  id="rnt-email"
                  type="email"
                  required
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div>
                <label htmlFor="rnt-notes" className="block text-xs text-[#A1A1AA] mb-1">
                  Production / Shoot Notes
                </label>
                <textarea
                  id="rnt-notes"
                  rows={2}
                  value={projectNotes}
                  onChange={(e) => setProjectNotes(e.target.value)}
                  placeholder="Delta State shoot location (Asaba/Warri/Abraka/Ughelli), lens mount needed..."
                  className="w-full px-3 py-2 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !quote}
                className="w-full py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg hover:bg-[#FF6624] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Submitting Rental Request…' : 'Submit Rental Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
