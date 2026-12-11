import { HOW_I_BUILD_CARDS, HOW_I_BUILD_COPY } from '../model/howIBuild';
import { TiltedGridRow } from './TiltedGridRow';
import './HowIBuild.css';

const TILE_IMAGES = HOW_I_BUILD_CARDS.map((card) => ({
  src: card.posterSrc,
  alt: card.posterAlt,
}));

export const HowIBuild = () => {
  return (
    <section
      id="how-i-build"
      className="how-i-build-section"
      aria-label="How I build AI systems"
    >
      <div className="hib-band-wrap">
        <TiltedGridRow
          images={TILE_IMAGES}
          speed={4}
          tileHeight={46}
          aspectRatio={5 / 7}
          gap={6}
          axis={54}
          curve={80}
          fade={12}
          className="hib-curved-band"
        >
          <div className="hib-band-overlay">
            <h2 className="hib-heading">{HOW_I_BUILD_COPY.heading}</h2>
            <p className="hib-subheading">{HOW_I_BUILD_COPY.subheading}</p>
          </div>
        </TiltedGridRow>
      </div>

      <div className="hib-index-grid" role="list" aria-label="Eight AI engineering disciplines">
        {HOW_I_BUILD_CARDS.map((card) => (
          <article key={card.id} className="hib-discipline-card" role="listitem">
            <div className="hib-discipline-head">
              <span className="hib-discipline-index">{card.indexLabel}</span>
              <h3 className="hib-discipline-title">{card.title}</h3>
            </div>
            <p className="hib-discipline-summary">{card.summary}</p>
            <ul className="hib-discipline-chips" aria-label={`${card.title} keywords`}>
              {card.chips.map((chip) => (
                <li key={chip} className="hib-discipline-chip">
                  {chip}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
};
