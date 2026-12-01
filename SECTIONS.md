# Portfolio sections (planning doc, source for later development)

Status: DRAFT v2. Owner decisions recorded below; content gaps remain marked `TODO(owner)`.

Principles:

- Proof comes early. Use verified facts only; never invent metrics or outcomes.
- Content facts live in one data/content file or registry, never inline JSX.
- Build reusable structures so adding projects and case studies does not require a redesign.
- Apply DESIGN.md: no orange gradients anywhere. Gradients are allowed only on capsules and spotlight cards.

## Order (navbar link in brackets)

1. Hero [Home] - "Engineering the Future" / "AI built for the real world", lilpix robot, one proof line, one CTA ("See my work"). Robot follows the mouse across the whole hero section.
2. Proof bar - slim strip: verified roles, shipped systems, domains, stack. Real facts and metrics only.
3. Selected work [Work] - data-driven project list using one projects data file/registry. Feature CashBuffer only for now; add more projects to the registry later without redesigning this section. Each project supports: problem, role, real result, stack, status, and demo/GitHub links. Spotlight-card style from DESIGN.md.
4. Case study [Work, sub-page `/work/<slug>`] - reusable case-study template on a separate page. CashBuffer is the first entry; add more case studies later by adding entries, not by changing the page structure. Required fields: problem, role, real result, stack, status, and links. Owner will provide more content later; every unknown field stays `TODO(owner)` and no metrics are invented.
5. Talk to my portfolio [Ask] - existing chat widget as the live demo, labeled "Talk to my portfolio". Demo: yes.
6. About [About] - short, human, with engineering principles (absorbs the Manifesto section).
7. Experience [Experience] - timeline (existing Career).
8. Contact [Contact] - availability + links.

Optional sections:

- Open work strip: include only when there are 2+ real items.
- Testimonials: do not include until real quotes exist.

## Section 3: Selected work

Selected work is a registry-driven list, not a one-off layout. The initial registry contains one project:

### CashBuffer

- Repository: `Naseeb-Nex/CashBuffer`
- Description: open-source household cash-flow tracker.
- Product shape: Next.js web app, FastAPI backend, and email ingestion worker.
- Problem: `TODO(owner)`
- Role: `TODO(owner)`
- Real result: `TODO(owner)`
- Stack: Next.js; FastAPI; email ingestion worker.
- Status: `TODO(owner)`
- Demo: `TODO(owner)`
- GitHub: `Naseeb-Nex/CashBuffer`

Future projects must be added to the same projects data file/registry. Do not create a new layout or hard-code project-specific markup.

## Section 4: Case study

Route pattern: `/work/<slug>`.

Reusable entry template:

- `slug`: stable URL identifier.
- `title`: project name.
- `problem`: user problem and context.
- `role`: owner contribution.
- `real result`: verified outcome or metric; use `TODO(owner)` until supplied.
- `stack`: technologies and services used.
- `status`: current project status.
- `links`: repository, demo, and other verified links.

First entry: `cashbuffer`.

- Title: CashBuffer
- Problem: `TODO(owner)`
- Role: `TODO(owner)`
- Real result: `TODO(owner)`
- Stack: Next.js; FastAPI; email ingestion worker.
- Status: `TODO(owner)`
- Links: GitHub `Naseeb-Nex/CashBuffer`; demo `TODO(owner)`.

Keep this template stable as more case studies are added. Do not fill content gaps with assumptions, estimated metrics, or placeholder claims that look factual.

## Accepted defaults

- Chat widget label: "Talk to my portfolio"; use as demo: yes.
- Open work strip: only with 2+ real items.
- Testimonials: no until real quotes exist.
- Tone: confident-plain.
- Case study: separate page.
- Orange gradients: none anywhere. Gradients only on capsules and spotlight cards, per DESIGN.md.

## Open decisions (owner)

1. **Resolved:** feature CashBuffer only for now (`Naseeb-Nex/CashBuffer`).
2. Chat widget as the "Talk to my portfolio" demo? **Resolved: yes.**
3. Include "Open work" strip? **Resolved: only with 2+ real items.**
4. Testimonials? **Resolved: skip until real quotes exist.**
5. Copy tone? **Resolved: confident-plain.**
6. Case study as separate page or inline? **Resolved: separate page at `/work/<slug>`.**
7. CashBuffer content gaps (problem, role, real result, status, demo) remain **TODO(owner)** until owner provides them.

## Coordination

Navbar links must match this order. Keep Selected work and Case study data-driven and reusable; add projects and case studies through their registries/templates rather than redesigning sections.
