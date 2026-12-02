import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allCentres, centreHub, commonFaq, concernOptions, getCentre, programmesFor } from "@ssw/content";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { Rich } from "@/components/landing/Rich";
import { CentreHero, ConcernCards, ConcernNav, Faq, Journey, SiteFooter, SiteHeader, VisitUs, Why } from "@/components/landing/Sections";
import { StickyBar } from "@/components/landing/StickyBar";

/**
 * A centre's own page (/ahmedabad): the booking form straight under the hero, with a Concern
 * dropdown, then one card per concern for people who want to read first. Each card's button picks
 * its concern in the form; its title opens the concern page. Pre-rendered like the landing pages.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return allCentres();
}

type Params = { centre: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const centre = getCentre((await params).centre);
  if (!centre) return {};
  const title = `Ayurveda consultations in ${centre.city} · Sri Sri Wellbeing`;
  const description = `Book a Nadi Pariksha consultation with our Ayurveda doctors at ${centre.name}, ${centre.shortAddress}: knees, back and joints, sleep and stress, or women's wellness.`;
  return {
    title,
    description,
    alternates: { canonical: `/${centre.slug}` },
    openGraph: { title, description, images: ["/images/hero.jpg"], locale: "en_IN" },
  };
}

export default async function CentrePage({ params }: { params: Promise<Params> }) {
  const centre = getCentre((await params).centre);
  if (!centre) notFound();
  const programmes = programmesFor(centre.slug);

  return (
    <>
      <SiteHeader centre={centre} />
      <ConcernNav centre={centre} programmes={programmes} current={null} />
      <main>
        <CentreHero centre={centre} />

        <section id="book">
          <div className="wrap">
            <h2>Book your Nadi Pariksha consultation</h2>
            <ul className="plain bullets">
              {centreHub.bullets(centre).map((b, i) => (
                <li key={i}>
                  <Rich text={b} />
                </li>
              ))}
            </ul>
            <BookingFlow
              centre={{
                slug: centre.slug,
                name: centre.name,
                shortAddress: centre.shortAddress,
                receptionPhone: centre.receptionPhone,
                mapUrl: centre.mapUrl,
              }}
              concerns={concernOptions(centre.slug)}
              formId="centre"
            />
          </div>
        </section>

        <ConcernCards
          id="concerns"
          centre={centre}
          programmes={programmes}
          heading={centreHub.concernsHeading}
          intro={centreHub.concernsIntro}
          pickInForm
        />
        <Journey steps={centreHub.steps} />
        <Why items={centreHub.why} />
        <VisitUs centre={centre} />
        <Faq items={commonFaq} />
      </main>
      <SiteFooter centre={centre} />
      <StickyBar />
    </>
  );
}
