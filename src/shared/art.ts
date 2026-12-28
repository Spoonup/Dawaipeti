// The design's illustrations. Width and height keep each picture's own shape.
const art = (source: number, w: number, h: number) => ({ source, ratio: w / h });

export const arts = {
  boxTeal: art(require('../../assets/art/box-teal.webp'), 573, 656),
  boxCoral: art(require('../../assets/art/box-coral.webp'), 573, 656),
  boxEmpty: art(require('../../assets/art/box-empty.webp'), 656, 403),
  phone: art(require('../../assets/art/phone.webp'), 436, 656),
  bell: art(require('../../assets/art/bell.webp'), 568, 656),
  capsules: art(require('../../assets/art/capsules.webp'), 641, 656),
  bottle: art(require('../../assets/art/bottle.webp'), 375, 656),
  jar: art(require('../../assets/art/jar.webp'), 502, 656),
  lock: art(require('../../assets/art/lock.webp'), 497, 656),
  envelope: art(require('../../assets/art/envelope.webp'), 656, 619),
  bin: art(require('../../assets/art/bin.webp'), 547, 656),
  cloud: art(require('../../assets/art/cloud.webp'), 656, 450),
  brokenCapsule: art(require('../../assets/art/capsule-broken.webp'), 656, 549),
  magnifier: art(require('../../assets/art/magnifier.webp'), 544, 656),
  stripTeal: art(require('../../assets/art/strip-teal.webp'), 348, 656),
  stripWhite: art(require('../../assets/art/strip-white.webp'), 448, 656),
  stripCoralPills: art(require('../../assets/art/strip-coral-pills.webp'), 337, 656),
  stripPeach: art(require('../../assets/art/strip-peach.webp'), 543, 656),
};

export type ArtName = keyof typeof arts;
