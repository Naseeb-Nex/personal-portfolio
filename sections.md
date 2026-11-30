# Portfolio sections (planning doc, source for later development)

Status: DRAFT v1, structure proposed, owner answers pending (see Open decisions).

Principle: an AI engineer is judged on proof, so proof comes early. Start small: 3 verified projects + 1 full case study. Content facts live in data/content files, never inline JSX. Every section gets a wireframe before it is built. Review with the installed design skills (impeccable, hallmark, ui-ux-pro-max, wireframe, taste, anti-slop-frontend).

## Order (navbar link in brackets)

1. Hero [Home] - "Engineering the Future" / "AI built for the real world", lilpix robot, one proof line, one CTA ("See my work"). Robot follows the mouse across the whole hero section.
2. Proof bar - slim strip: verified roles, shipped systems, domains, stack. Real facts/metrics only.
3. Selected work [Work] - 3 projects; each: problem, role, result, stack, status, demo/GitHub links. Spotlight-card style from DESIGN.md.
4. Case study [Work, sub-page /work/<slug>] - 1 full deep dive on its own page. Template: problem, constraints, architecture diagram, model/data/RAG, evals, serving, failure modes, tradeoffs, results, links.
5. Talk to my portfolio [Ask] - existing chat widget becomes the live demo (answers about the owner, projects, availability). AI-native proof (6/8 award sites have one).
6. About [About] - short, human, with engineering principles (absorbs the Manifesto section).
7. Experience [Experience] - timeline (existing Career).
8. Contact [Contact] - availability + links.

Optional, only with real content (else cut): "Open work" strip (open source, writing/talks, research) after Experience; Testimonials.

## Mapping to existing code

Navbar -> hero nav (Island dock, in progress); HeroContent -> Hero; Manifesto -> folded into About; PixelTransition -> section handoff only, must never delay proof; AboutMe -> About; Career -> Experience; Contact -> Contact; LiquidEther / xylophone background stays subordinate to readability. New: ProofBar, SelectedWork, CaseStudy template, LiveDemos (chat), optional OpenWork.

## Research basis

17 sites round 1 (Snellenberg, Kowalski, Coursey, Freiberg, Lovin, Duarte, Bruno Simon, Resn, Hoverstat, Active Theory; Karpathy, Chip Huyen, Lilian Weng, Eugene Yan, Hamel Husain, Simon Willison, Swyx) + 8 Awwwards AI portfolios round 2. Frequency across the 8 (directional only): hero 8/8, selected work 8/8, contact 8/8, interactive AI proof 6/8, 3D/WebGL/motion 6/8, about/timeline 5/8, writing/research 3/8. Typical order: identity > interaction hook > selected work > case studies/timeline > about/skills > contact. Mature AI personal sites lean on writing, talks, OSS as proof.

## Open decisions (owner)

1. Which 3 projects, and which 1 gets the full case study (need: one-line problem, role, real result/metric, stack, status, links).
2. Chat widget as the "Talk to my portfolio" demo? (recommended: yes)
3. Include "Open work" strip? (recommended: only if 2+ real items)
4. Testimonials? (recommended: skip until real quotes exist)
5. Copy tone: confident-plain (recommended) / technical-dry / playful.
6. Case study as separate page (recommended) / inline.

## Coordination

Navbar links must match this order; hero robot layout rework and Island dock navbar are in flight in other workspaces.
