"use client";

/**
 * "Book for this concern" on the centre page's cards: sets the booking form's Concern dropdown
 * and scrolls up to the form, without leaving the page. The card's title still opens the concern page.
 */
export function ConcernPick({ slug, label }: { slug: string; label: string }) {
  return (
    <a
      className="concern-go pick"
      href="#book"
      aria-label={`Book for this concern: ${label}`}
      onClick={() => window.dispatchEvent(new CustomEvent("ssw:pick-concern", { detail: slug }))}
    >
      Book for this concern <span className="arrow">→</span>
    </a>
  );
}
