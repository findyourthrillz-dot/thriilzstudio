import { Link } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { useStudioApp } from '../../context/StudioAppContext';
import { EnquiryForm } from '../common/EnquiryForm';

export function QuickBriefModal() {
  const { briefModalOpen, briefPrefill, selectedCity, closeBriefModal } = useStudioApp();

  if (!briefModalOpen) return null;

  const initialCity = selectedCity !== 'All Delta' ? selectedCity : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        aria-label="Close project brief modal backdrop"
        onClick={closeBriefModal}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Start a Studio Project Brief"
        className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#121212] border border-[#262626] rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#262626]">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#FFB703]">
              Quick Studio Brief · {BRAND_CONFIG.studioSlogan}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
              Commission a Production or Booking
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/contact"
              onClick={closeBriefModal}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF] px-2.5 py-1.5 rounded-lg border border-[#262626]"
            >
              Full Form
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </Link>
            <button
              type="button"
              aria-label="Close project brief dialog"
              onClick={closeBriefModal}
              className="p-2 rounded-lg text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#1F1F1F] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <EnquiryForm
          compact
          defaultDivision={briefPrefill.division || 'production'}
          initialCity={initialCity}
          initialBrief={briefPrefill.notes}
        />
      </div>
    </div>
  );
}
