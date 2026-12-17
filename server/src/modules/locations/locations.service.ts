import locationsData from '../../data/locations.json';

export interface LocationCity {
  name: string;
  barangays: string[];
}

export interface LocationProvince {
  name: string | null;
  cities: LocationCity[];
}

export interface LocationRegion {
  name: string;
  provinces: LocationProvince[];
}

export interface LocationsPayload {
  note: string;
  allowManual: boolean;
  regions: LocationRegion[];
}

const data: LocationsPayload = locationsData as LocationsPayload;

export function getLocations(): LocationsPayload {
  return data;
}

/**
 * Validates parent-child consistency for known preset locations while allowing
 * manual entry ("Other") at any level. Rejects mismatched known parent-child pairs
 * (e.g., NCR with a non-null province, or Region X paired with Cebu).
 */
export function validateAddressHierarchy(address: {
  region: string;
  province: string | null;
  city: string;
  barangay: string;
}): { ok: true } | { ok: false; field: string; message: string } {
  const regionName = address.region.trim();
  const provinceName = address.province?.trim() || null;
  const cityName = address.city.trim();

  if (regionName.toUpperCase() === 'NCR' && provinceName !== null) {
    return { ok: false, field: 'address.province', message: 'NCR does not use a province.' };
  }

  const matchedRegion = data.regions.find((r) => r.name.toLowerCase() === regionName.toLowerCase());
  if (!matchedRegion) {
    // Manual region — allow any valid province/city/barangay
    return { ok: true };
  }

  // If province is in another known region's preset list, reject mismatch!
  if (provinceName) {
    const knownOwnerRegion = data.regions.find((r) =>
      r.provinces.some((p) => p.name && p.name.toLowerCase() === provinceName.toLowerCase()),
    );
    if (knownOwnerRegion && knownOwnerRegion.name.toLowerCase() !== matchedRegion.name.toLowerCase()) {
      return {
        ok: false,
        field: 'address.province',
        message: `${provinceName} belongs to ${knownOwnerRegion.name}, not ${matchedRegion.name}.`,
      };
    }
  }

  // If city is in another known province's preset list, reject mismatch!
  const matchedProvince = matchedRegion.provinces.find((p) =>
    provinceName === null ? p.name === null : p.name?.toLowerCase() === provinceName.toLowerCase(),
  );
  if (matchedProvince) {
    for (const r of data.regions) {
      for (const p of r.provinces) {
        const hasCity = p.cities.some((c) => c.name.toLowerCase() === cityName.toLowerCase());
        if (hasCity) {
          const sameRegion = r.name.toLowerCase() === matchedRegion.name.toLowerCase();
          const sameProv =
            (p.name === null && matchedProvince.name === null) ||
            (p.name !== null &&
              matchedProvince.name !== null &&
              p.name.toLowerCase() === matchedProvince.name.toLowerCase());
          if (!sameRegion || !sameProv) {
            return {
              ok: false,
              field: 'address.city',
              message: `${cityName} does not match the selected region/province.`,
            };
          }
        }
      }
    }
  }

  return { ok: true };
}
