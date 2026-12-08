import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { BRAND_CONFIG } from '../../config/brand';

const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Kinetic Hero Slogan Lockup:
 * Renders the official Studio positioning statement with intentional line breaks:
 * EVERY THRILL
 * NEEDS A DEAL.
 * Animates only compositor properties (transform & opacity) and falls back cleanly
 * under prefers-reduced-motion.
 */
export function KineticSloganHero({ compact = false }: { compact?: boolean } = {}) {
  const shouldReduceMotion = useReducedMotion();
  const [lineOne, lineTwo] = BRAND_CONFIG.studioSloganLines;

  return (
    <h1
      className={`font-display font-bold tracking-tight leading-[0.98] text-[#FFFFFF] ${
        compact ? 'text-4xl sm:text-5xl lg:text-[3.5rem]' : 'text-5xl sm:text-6xl lg:text-7xl'
      }`}
    >
      <span className="block overflow-hidden pb-1">
        <motion.span
          className="block"
          initial={shouldReduceMotion ? false : { y: '18%', opacity: 0.01 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 0.45, ease: EASE_EXPO }}
        >
          {lineOne}
        </motion.span>
      </span>
      <span className="block overflow-hidden pb-1">
        <motion.span
          className="block text-[#FF4D00]"
          initial={shouldReduceMotion ? false : { y: '22%', opacity: 0.01 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{ duration: 0.5, delay: shouldReduceMotion ? 0 : 0.1, ease: EASE_EXPO }}
        >
          {lineTwo.slice(0, -1)}
          <span className="text-[#FFB703]">.</span>
        </motion.span>
      </span>
    </h1>
  );
}

/**
 * Subtle editorial divider ribbon connecting sections without crowding chrome.
 * Pauses on hover and collapses cleanly to static presentation when reduced motion is preferred.
 */
export function EditorialSloganRibbon() {
  const shouldReduceMotion = useReducedMotion();
  const segments = [
    BRAND_CONFIG.studioSlogan,
    'Production',
    'Creative Strategy',
    'Talent Representation',
    'Cinema Equipment',
    'Experiential Activations',
  ];

  if (shouldReduceMotion) {
    return (
      <div className="border-b border-[#262626] bg-[#0A0A0A] py-3.5 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs font-display tracking-wide text-[#A3A3A3]">
          <span className="font-bold text-[#FFFFFF]">
            EVERY THRILL <span className="text-[#FF4D00]">NEEDS A DEAL</span>
            <span className="text-[#FFB703]">.</span>
          </span>
          <span>Production · Creative Strategy · Talent · Equipment · Experiences</span>
        </div>
      </div>
    );
  }

  const Track = () => (
    <div className="flex items-center shrink-0 gap-6 pr-6 text-xs font-display tracking-wider whitespace-nowrap">
      {segments.map((item, idx) => (
        <span key={`${item}-${idx}`} className="inline-flex items-center gap-6">
          <span className={idx === 0 ? 'font-bold text-[#FFFFFF]' : 'text-[#A3A3A3]'}>{item}</span>
          <span className="text-[#FFB703] font-mono" aria-hidden="true">
            /
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      aria-label="THRiLLZ Creative Studio Positioning Ribbon"
      className="border-b border-[#262626] bg-[#0A0A0A] overflow-hidden select-none py-3.5"
    >
      <div className="flex w-max animate-slogan-marquee">
        <Track />
        <Track />
        <Track />
        <Track />
      </div>
    </div>
  );
}

interface ShowreelSlateSequenceProps {
  mode: 'opening' | 'closing';
  kicker?: string;
  subtitle?: string;
  action?: ReactNode;
}

/**
 * Showreel & Case Study Opening/Closing Slate:
 * Anchors portfolio archives and production case studies with editorial clapper-inspired
 * framing—no fake telemetry tickers, strictly intentional brand statement + real metadata.
 */
export function ShowreelSlateSequence({
  mode,
  kicker,
  subtitle,
  action,
}: ShowreelSlateSequenceProps) {
  const shouldReduceMotion = useReducedMotion();
  const [lineOne, lineTwo] = BRAND_CONFIG.studioSloganLines;

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0.01, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.4, ease: EASE_EXPO }}
      className="bg-[#121212] border border-[#262626] rounded-xl overflow-hidden"
    >
      <div className="h-1 w-full bg-gradient-to-r from-[#FF4D00] via-[#FFB703] to-[#262626]" />
      <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[#FFB703]">
            <span>{mode === 'opening' ? 'THRiLLZ Studio Reel' : 'Closing Production Slate'}</span>
            {kicker && (
              <>
                <span className="text-[#A3A3A3]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#A3A3A3]">{kicker}</span>
              </>
            )}
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
            {lineOne}{' '}
            <span className="text-[#FF4D00]">
              {lineTwo.slice(0, -1)}
              <span className="text-[#FFB703]">.</span>
            </span>
          </div>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">
            {subtitle || BRAND_CONFIG.supportingStatement}
          </p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </motion.div>
  );
}

/**
 * Branded Loading / Session Verification Slate:
 * Calm introductory frame used during protected route authentication verification.
 */
export function StudioLoadingSlate({ message }: { message: string }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-6">
      <div className="max-w-sm w-full text-center space-y-5">
        <div className="flex items-center justify-center gap-2.5">
          <img
            src={BRAND_CONFIG.logos.primarySvgUrl}
            alt="THRiLLZ"
            className="h-6 w-auto block"
          />
          <span className="text-xs font-mono text-[#A3A3A3] border-l border-[#262626] pl-2.5">
            Creative Studio
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="font-display text-sm font-bold tracking-wide text-[#FFFFFF]">
            EVERY THRILL <span className="text-[#FF4D00]">NEEDS A DEAL</span>
            <span className="text-[#FFB703]">.</span>
          </div>
          <p className="text-xs font-mono text-[#A3A3A3]">{message}</p>
        </div>

        <div className="h-0.5 w-full bg-[#1F1F1F] overflow-hidden rounded-full">
          {shouldReduceMotion ? (
            <div className="h-full w-1/2 mx-auto bg-gradient-to-r from-[#FF4D00] to-[#FFB703]" />
          ) : (
            <motion.div
              className="h-full w-1/2 bg-gradient-to-r from-[#FF4D00] to-[#FFB703]"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
