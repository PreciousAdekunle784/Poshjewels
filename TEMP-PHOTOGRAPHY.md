# Temporary photography

Every photograph currently on the site is **temporary stock photography** from [Unsplash](https://unsplash.com), used under the [Unsplash Licence](https://unsplash.com/license) (free to use, no attribution required). It was chosen to match each category until POSH JEWEL's own photography is supplied.

- **None of these photographs shows a POSH JEWEL product.** Product pages say so, and the footer carries a preview-store notice.
- Photographs showing readable third-party watch or jewellery brand names were deliberately rejected. Where no suitable unbranded image was found (four wristwatches), the slot stays a clearly marked placeholder with a shot brief.
- Images are served from `images.unsplash.com` through a custom `next/image` loader (`src/lib/temp-photo.ts`), so Unsplash's CDN does the resizing.

**To replace:** set `src` on the image asset (a file in `/public`, or a host listed in `NEXT_PUBLIC_IMAGE_HOSTS`). When nothing calls `stock()` any more, delete `src/lib/temp-photo.ts` and this file.

| Unsplash photo ID | Used for | Defined in |
| --- | --- | --- |
| `photo-1623321673989-830eff0fd59f` | Gold heart locket held in a hand | content/site.ts |
| `photo-1603974372039-adc49044b6bd` | Gold jewellery laid on an open book beside a mirror | lib/commerce/dev-data.ts |
| `photo-1631965004544-1762fc696476` | Gold pendants resting in an open palm | content/site.ts |
| `photo-1608042314453-ae338d80c427` | Gold rings with coloured stones on a pebble | lib/commerce/dev-data.ts |
| `photo-1560869713-7d0a29430803` | Hair being curled with a curling tong | lib/commerce/dev-data.ts |
| `photo-1596944924616-7b38e7cfac36` | Hands wearing fine gold bracelets and rings | lib/commerce/dev-data.ts |
| `photo-1569388330292-79cc1ec67270` | Hoop earrings and sunglasses laid out on white | content/site.ts |
| `photo-1601821765780-754fa98637c1` | Layered gold necklaces worn with a white shirt | lib/commerce/dev-data.ts |
| `photo-1600721391689-2564bb8055de` | Layered necklaces and fine rings with a white blouse | content/site.ts |
| `photo-1595959183082-7b570b7e08e2` | Long hair moving in the sea breeze | lib/commerce/dev-data.ts |
| `photo-1522337360788-8b13dee7a37e` | Long wavy hair seen from behind · Product: Body Wave Lace Front Wig | lib/commerce/dev-data.ts |
| `photo-1600721391776-b5cd0e0048f9` | Model fastening a hoop earring | lib/commerce/dev-data.ts |
| `photo-1620656798579-1984d9e87df7` | Model in a black top touching a fine gold necklace | content/site.ts |
| `photo-1581044777550-4cfa60707c03` | Model in a pink ruffled dress with drop earrings | content/site.ts |
| `photo-1611652022419-a9419f74343d` | Model in a white shirt wearing a fine gold necklace | content/site.ts |
| `photo-1633810542706-90e5ff7557be` | Model in black wearing a gold chain necklace and bracelet | lib/commerce/dev-data.ts |
| `photo-1519699047748-de8e457a634e` | Model with full kinky curly hair · Product: Kinky Curly Lace Closure | app/(store)/page.tsx, lib/commerce/dev-data.ts |
| `photo-1589156229687-496a31ad1d1f` | Model with voluminous natural curls in a white top | lib/commerce/dev-data.ts |
| `photo-1569397288884-4d43d6738fbd` | Product: Amara Bar Necklace & Cuff Set | lib/commerce/dev-data.ts |
| `photo-1635767798638-3e25273a8236` | Product: Aurelia Layered Chain Necklace | lib/commerce/dev-data.ts |
| `photo-1590548784585-643d2b9f2925` | Product: Aurelia Layered Chain Necklace | content/site.ts, lib/commerce/dev-data.ts |
| `photo-1523264939339-c89f9dadde2e` | Product: Body Wave Lace Front Wig | app/(store)/page.tsx, lib/commerce/dev-data.ts |
| `photo-1617038260897-41a1f14a8ca0` | Product: Celeste Twisted Hoops | lib/commerce/dev-data.ts |
| `photo-1617038220319-276d3cfab638` | Product: Celeste Twisted Hoops | app/(store)/page.tsx, lib/commerce/dev-data.ts |
| `photo-1526510747491-58f928ec870f` | Product: Copper Body Wave Frontal | lib/commerce/dev-data.ts |
| `photo-1611601322175-ef8ec8c85f01` | Product: Deep Wave Bundles | app/(store)/page.tsx, lib/commerce/dev-data.ts |
| `photo-1590439471364-192aa70c0b53` | Product: Hair Care Set | lib/commerce/dev-data.ts |
| `photo-1611085583191-a3b181a88401` | Product: Isla Pearl Pendant | lib/commerce/dev-data.ts |
| `photo-1608508644127-ba99d7732fee` | Product: Lumi Sculpted Huggies | lib/commerce/dev-data.ts |
| `photo-1603561591411-07134e71a2a9` | Product: Margot Rose Stone Ring | lib/commerce/dev-data.ts |
| `photo-1611107683227-e9060eccd846` | Product: Noor Bangle Stack | lib/commerce/dev-data.ts |
| `photo-1629224316810-9d8805b95e76` | Product: Odette Teardrop Earrings | lib/commerce/dev-data.ts |
| `photo-1602173574767-37ac01994b2a` | Product: Rosa Curb Chain Bracelet | lib/commerce/dev-data.ts |
| `photo-1619119069152-a2b331eb392a` | Product: Seren Tennis Bracelet | lib/commerce/dev-data.ts |
| `photo-1604072366595-e75dc92d6bdc` | Product: Silky Straight Bundles | lib/commerce/dev-data.ts |
| `photo-1599643478518-a784e5dc4c8f` | Product: Sola Crescent Pendant | lib/commerce/dev-data.ts |
| `photo-1616683693504-3ea7e9ad6fec` | Product: Straight Fringe Wig | lib/commerce/dev-data.ts |
| `photo-1544005313-94ddf0286df2` | Product: Straight HD Lace Wig | app/(store)/page.tsx, lib/commerce/dev-data.ts |
| `photo-1543294001-f7cd5d7fb516` | Product: Vienne Stacking Ring Set | lib/commerce/dev-data.ts |
| `photo-1524592094714-0f0654e20314` | Rose-gold watch with a white dial held between fingers · Product: Roma Rose Gold Watch | content/site.ts, lib/commerce/dev-data.ts |
| `photo-1531746020798-e6953c6e8e04` | Sleek bun with a fine gold chain | content/site.ts |
| `photo-1620122303020-87ec826cf70d` | Sleek hairline and bun, black and white portrait | lib/commerce/dev-data.ts |
| `photo-1611432579699-484f7990b127` | Smiling portrait with short natural hair and gold hoops | content/site.ts |
| `photo-1533139502658-0198f920d8e8` | Steel watch on a rock at sunset | lib/commerce/dev-data.ts |
| `photo-1495856458515-0637185db551` | Watch with a tan strap resting on a rock above a valley | lib/commerce/dev-data.ts |
| `photo-1517463700628-5103184eac47` | Wrist wearing a watch, trailing through the sea | lib/commerce/dev-data.ts |
