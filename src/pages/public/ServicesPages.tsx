import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CheckCircle2, MapPin } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { api, type CoverageMatrixItem } from '../../services/api';
import type { DivisionCityCoverage, DivisionSlug, ServiceDivision } from '../../shared/types';
import { SafeImage } from '../../components/common/SafeImage';
import { EnquiryForm } from '../../components/common/EnquiryForm';

export function ServicesHubPage() {
  const [divisions, setDivisions] = useState<ServiceDivision[]>([]);
  const [coverageMatrix, setCoverageMatrix] = useState<CoverageMatrixItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getDivisions(), api.getPublicCoverage()])
      .then(([divRes, covRes]) => {
        setDivisions(divRes.divisions);
        setCoverageMatrix(covRes.matrix);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="max-w-3xl space-y-4">
        <p className="text-xs font-mono text-[#FFB703]">
          Integrated Studio Capabilities · {BRAND_CONFIG.studioSlogan}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
          Five Divisions Engineered to Operate Together
        </h1>
        <p className="text-base text-[#A3A3A3] leading-relaxed">
          {BRAND_CONFIG.supportingStatement} Commission a single discipline or deploy all five
          divisions across Asaba, Warri, Abraka, and Ughelli.
        </p>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-xl bg-[#121212] border border-[#262626] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {divisions.map((div) => {
              const divCoverage = coverageMatrix.find((m) => m.divisionSlug === div.slug);
              return (
                <div
                  key={div.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-[#121212] border border-[#262626] rounded-xl p-6 sm:p-8 items-center"
                >
                  <div className="lg:col-span-4 aspect-[4/3] rounded-lg overflow-hidden bg-[#181818] border border-[#262626]">
                    <SafeImage
                      src={div.heroImage}
                      alt={div.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="lg:col-span-8 space-y-4">
                    <div className="text-xs font-mono text-[#FF4D00]">Division {div.number}</div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold">{div.title}</h2>
                    <p className="text-sm text-[#A3A3A3] leading-relaxed">{div.summary}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#FFFFFF]/80 pt-1">
                      {div.services.slice(0, 6).map((svc, idx) => (
                        <span key={svc}>
                          {svc}
                          {idx < Math.min(div.services.length, 6) - 1 ? ' ·' : ''}
                        </span>
                      ))}
                    </div>
                    {divCoverage && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-0 pt-4 border-t border-[#262626] sm:divide-x sm:divide-[#262626]">
                        {divCoverage.cities.map((c) => (
                          <div
                            key={c.city}
                            className="sm:px-3.5 first:sm:pl-0 last:sm:pr-0 text-xs flex items-center justify-between gap-2"
                          >
                            <span className="font-medium text-[#FFFFFF]">{c.city}</span>
                            <span
                              className={`font-mono text-[11px] ${
                                c.available ? 'text-emerald-400' : 'text-[#A3A3A3]'
                              }`}
                            >
                              {c.available ? 'Active' : 'On Request'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="pt-2">
                      <Link
                        to={`/services/${div.slug}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
                      >
                        Explore Division {div.number}
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function DivisionDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [division, setDivision] = useState<ServiceDivision | null>(null);
  const [coverage, setCoverage] = useState<CoverageMatrixItem['cities']>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.getDivisions(), api.getPublicCoverage()])
      .then(([divRes, covRes]) => {
        const match = divRes.divisions.find((d) => d.slug === slug);
        setDivision(match || null);
        const matrixRow = covRes.matrix.find((m) => m.divisionSlug === slug);
        setCoverage(matrixRow?.cities || []);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-6 py-20 text-sm text-[#A3A3A3]">Loading division…</div>;
  }

  if (!division) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 space-y-4">
        <h1 className="font-display text-3xl font-bold">Division Not Found</h1>
        <Link to="/services" className="text-sm text-[#FF4D00] hover:underline">
          Back to All Divisions
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-14 space-y-16">
      <Link
        to="/services"
        className="inline-flex items-center gap-2 text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        All Divisions
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <div className="text-xs font-mono text-[#FF4D00]">Division {division.number}</div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
            {division.title}
          </h1>
          <p className="text-base text-[#A3A3A3] leading-relaxed">{division.summary}</p>
          <p className="text-sm font-medium text-[#FFFFFF] pt-1">{division.philosophy}</p>
        </div>
        <div className="lg:col-span-6 aspect-[16/10] rounded-xl overflow-hidden border border-[#262626] bg-[#121212]">
          <SafeImage
            src={division.heroImage}
            alt={division.title}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Live Delta State Coverage Status for this Division (Hairline-divided strip) */}
      {coverage.length > 0 && (
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
          <div className="text-xs font-mono text-[#FF4D00]">
            Delta State Service Coverage · {division.shortTitle}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-0 pt-4 border-t border-[#262626] lg:divide-x lg:divide-[#262626]">
            {coverage.map((c) => (
              <div key={c.city} className="lg:px-5 first:lg:pl-0 last:lg:pr-0 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#FFFFFF] inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FF4D00]" aria-hidden="true" />
                    {c.city}
                  </span>
                  <span
                    className={`text-xs font-mono ${
                      c.available ? 'text-emerald-400' : 'text-[#F59E0B]'
                    }`}
                  >
                    {c.available ? 'Active' : 'On Request'}
                  </span>
                </div>
                <p className="text-xs text-[#A3A3A3] leading-relaxed">{c.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#FF4D00]">Service Catalogue</h2>
          <ul className="space-y-2.5 text-sm text-[#FFFFFF]">
            {division.services.map((s) => (
              <li key={s} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#FF4D00] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#FF4D00]">Operational Capabilities</h2>
          <ul className="space-y-3 text-sm text-[#A3A3A3] leading-relaxed">
            {division.capabilities.map((c) => (
              <li key={c} className="pb-3 border-b border-[#1F1F1F] last:border-b-0 last:pb-0">
                {c}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#FF4D00]">Standard Deliverables</h2>
          <ul className="space-y-3 text-sm text-[#A3A3A3] leading-relaxed">
            {division.deliverables.map((d) => (
              <li key={d} className="pb-3 border-b border-[#1F1F1F] last:border-b-0 last:pb-0">
                {d}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-[#121212] border border-[#262626] rounded-xl p-8">
        <div className="mb-6">
          <p className="text-xs font-mono text-[#FF4D00] mb-1">Division Brief</p>
          <h2 className="font-display text-2xl font-bold">
            Request Quotation or Production Scope — {division.shortTitle}
          </h2>
        </div>
        <EnquiryForm defaultDivision={division.slug as DivisionSlug} />
      </div>
    </div>
  );
}
