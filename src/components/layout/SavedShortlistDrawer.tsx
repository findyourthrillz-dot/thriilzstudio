import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Trash2, X } from 'lucide-react';
import { useStudioApp } from '../../context/StudioAppContext';
import { formatShortlistBriefSummary } from '../../utils/studioApp';
import { SafeImage } from '../common/SafeImage';

export function SavedShortlistDrawer() {
  const {
    savedItems,
    savedDrawerOpen,
    setSavedDrawerOpen,
    removeSaved,
    clearSaved,
    openBriefModal,
  } = useStudioApp();

  if (!savedDrawerOpen) return null;

  const kindLabel: Record<string, string> = {
    portfolio: 'Production',
    equipment: 'Equipment Kit',
    talent: 'Talent Profile',
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close saved shortlist backdrop"
        onClick={() => setSavedDrawerOpen(false)}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved Studio Shortlist"
        className="relative z-10 w-full max-w-md bg-[#0A0A0A] border-l border-[#262626] h-full flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[#262626] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-4 h-4 text-[#FF4D00]" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#FFFFFF]">
              Saved Shortlist ({savedItems.length})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {savedItems.length > 0 && (
              <button
                type="button"
                onClick={clearSaved}
                className="text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF] px-2 py-1"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              aria-label="Close saved shortlist"
              onClick={() => setSavedDrawerOpen(false)}
              className="p-2 rounded-lg text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#1F1F1F] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {savedItems.length === 0 ? (
            <div className="bg-[#121212] border border-[#262626] rounded-2xl p-8 text-center space-y-4">
              <Bookmark className="w-8 h-8 text-[#A3A3A3] mx-auto" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="font-display text-sm font-semibold text-[#FFFFFF]">
                  No saved items yet
                </p>
                <p className="text-xs text-[#A3A3A3] leading-relaxed">
                  Bookmark productions, cinema equipment packages, or verified talent to build a
                  working shortlist for your next brief.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <Link
                  to="/equipment"
                  onClick={() => setSavedDrawerOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#1F1F1F] border border-[#262626] rounded-xl text-[#FFFFFF] hover:border-[#FF4D00]/60"
                >
                  Browse Equipment
                </Link>
                <Link
                  to="/talent"
                  onClick={() => setSavedDrawerOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#1F1F1F] border border-[#262626] rounded-xl text-[#FFFFFF] hover:border-[#FF4D00]/60"
                >
                  Browse Talent
                </Link>
              </div>
            </div>
          ) : (
            savedItems.map((item) => (
              <div
                key={`${item.kind}-${item.id}`}
                className="bg-[#121212] border border-[#262626] rounded-2xl p-3.5 flex items-center gap-3.5"
              >
                <Link
                  to={item.route}
                  onClick={() => setSavedDrawerOpen(false)}
                  className="w-16 h-16 rounded-xl overflow-hidden bg-[#181818] border border-[#262626] shrink-0 block"
                >
                  {item.imageUrl && (
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-mono text-[#FF4D00]">
                    {kindLabel[item.kind] || item.kind}
                  </div>
                  <Link
                    to={item.route}
                    onClick={() => setSavedDrawerOpen(false)}
                    className="block font-display text-sm font-semibold text-[#FFFFFF] hover:text-[#FF4D00] truncate"
                  >
                    {item.title}
                  </Link>
                  <div className="text-xs text-[#A3A3A3] truncate">{item.subtitle}</div>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${item.title} from shortlist`}
                  onClick={() => removeSaved(item.kind, item.id)}
                  className="p-2 rounded-lg text-[#A3A3A3] hover:text-red-400 hover:bg-[#1F1F1F] transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {savedItems.length > 0 && (
          <div className="p-6 border-t border-[#262626] bg-[#121212] space-y-3">
            <button
              type="button"
              onClick={() =>
                openBriefModal({
                  notes: formatShortlistBriefSummary(savedItems),
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
            >
              Commission Brief with Shortlist
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <Link
              to="/contact"
              onClick={() => setSavedDrawerOpen(false)}
              className="block text-center text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF]"
            >
              Or open full Project Desk page
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
