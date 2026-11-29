import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { buildCurvedReceptionDesk } from '../../kits/hotel-lobby-a';
import { hDet, hRig } from '../../kits/hotel-grammar';
import { hotelLobbyMeta } from '../meta/hotel-lobby';

const metaById = new Map(hotelLobbyMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing hotel-lobby metadata for "${id}".`);
  return {
    id: m.id,
    code: m.code,
    category: m.category,
    browseCategory: m.browseCategory,
    name: m.name,
    primary: m.primary,
    accent: m.accent,
    description: m.description,
    ...(m.kit !== undefined ? { kit: m.kit } : {}),
    ...(m.params !== undefined ? { params: m.params } : {}),
    physicsBody,
    riggedParts,
    detachableParts,
    build,
  };
}

export const hotelLobbyPack: readonly ProceduralAssetDef[] = [
  def(
    'curved-reception-desk',
    'static',
    [
      hRig('KeyDrawer', 'Staff key drawer', 'slide', 'z', [-0.24, 0], 'Slides the left staff-side key and stationery drawer rearward'),
      hRig('CheckInScreen', 'Check-in monitor', 'rotate', 'x', [-22, 22], 'Tilts the reception workstation display screen up and down'),
    ],
    [
      hDet('DeskAccessories', 'Guest desk accessories', 'Brass reception service bell, leather registration folio, and pen stand'),
    ],
    buildCurvedReceptionDesk,
  ),
];
