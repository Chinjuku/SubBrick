# Design: calm, card-focused, mobile-first

Search tool suggested claymorphism + indigo (playful, kids). Rejected: conflicts with "calm, plain" and "no generic purple AI look". Direction below is hand-picked.

## Look
Quiet paper-like screen, one big card in the middle, little else.

## Tokens
- bg #F6F3EC (warm paper), card #FFFFFF, ink #23302E, muted #5F6B68 (4.5:1 on bg)
- primary #1F6F66 (deep teal) on-primary #FFFFFF; wrong/forget #B4472F (brick) ; border #DDD7CA
- radius 14px card, 10px buttons; shadow: one soft 0 1px 3px rgba(0,0,0,.08)
- spacing scale 4/8/16/24/32

## Type
- IBM Plex Sans Thai (Thai + Latin), system-ui fallback. Body 16px/1.5, card word 32px/600, meaning 20px.

## Components
- Card: min-height 45vh, tap to flip (150ms fade/rotate, off when prefers-reduced-motion). Front = EN word; back = TH meaning + example.
- Buttons: "จำได้" (teal) / "จำไม่ได้" (brick outline) , min 48px tall, shown after flip.
- Nav: 2 tabs at top: ทบทวน (with due count) / การ์ดทั้งหมด. Manage page: list + add/edit form (visible labels) + delete with confirm.
- Empty state: "วันนี้ทบทวนครบแล้ว" with next due date.

## Responsive / a11y
Mobile-first 375px, max-width 560px centered. Card is a real <button>, visible focus ring (2px teal), keyboard: Space flip, 1/2 answer. Never color-only: buttons have text. No emoji icons.
