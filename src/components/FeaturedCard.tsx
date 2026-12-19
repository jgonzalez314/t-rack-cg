import { basePath } from "@/lib/config";
import { cardClass, gradeChipClass, labelClass } from "./ui";

const image = `${basePath}/showcase/squirtle-psa9.webp`;

/** A photo of one card from the collection, shown on the home screen. */
export function FeaturedCard() {
  return (
    <section className={`${cardClass} mt-4 flex items-center gap-4`}>
      <a
        href={image}
        target="_blank"
        rel="noopener"
        className="shrink-0"
        aria-label="Open the full photo"
      >
        {/* A plain img: the static preview build turns off Next's image optimizer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt="PSA 9 slab of a Pokémon EX FireRed & LeafGreen Squirtle #83"
          width={480}
          height={913}
          className="h-auto w-24 rounded-lg shadow-tile"
        />
      </a>
      <div className="min-w-0">
        <p className={labelClass}>Featured card</p>
        <p className="mt-0.5 text-lg font-semibold text-ink">Squirtle</p>
        <p className="text-sm text-muted">EX FireRed &amp; LeafGreen · #83</p>
        <p className="mt-2">
          <span className={gradeChipClass}>PSA 9</span>
        </p>
      </div>
    </section>
  );
}
