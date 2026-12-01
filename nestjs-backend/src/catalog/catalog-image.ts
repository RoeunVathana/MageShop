const BROKEN_IMAGE_IDS: Record<string, string> = {
  '1525609004556-c46c7dcfb9f1': '1492144534655-ae79c964c9d7',
  '1583512603805-3cc6b7b0b7c1': '1450778869180-41d0601e046e',
  '1585421514738-01798e5d3c5a': '1558618666-fcd25c85cd64',
  '1607853202273-797f1c22a99a': '1593305841991-05c297ba4575',
  '1558904541-4d6b88e8e9f3': '1585320806297-9794b3e4eeae',
  '1497366754035-fd21d35d0d1b': '1450101499163-c8848c66ca85',
  '1594736797933-d0e501ba2fe9': '1596461404969-9ae70f2830c1',
  '1542736667-069246bdbc74': '1517836357463-d25dfeac3438',
  '1529139574466-a303027c1d8': '1529139574466-a303027c1d8b',
  '1529139574466-a303027c1d8bb': '1529139574466-a303027c1d8b',
  '1555617981-dac3880eac6b': '1591488320449-011701bb6704',
  '1609592807908-1e434850fa91': '1527864550417-7fd91fc51a46',
}

export function resolveCatalogImageUrl(url: string | null | undefined): string | null {
  if (!url) return null

  return Object.entries(BROKEN_IMAGE_IDS).reduce(
    (resolved, [brokenId, workingId]) => resolved.replace(`photo-${brokenId}`, `photo-${workingId}`),
    url,
  )
}

export function resolveCatalogGalleryUrls(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => resolveCatalogImageUrl(typeof item === 'string' ? item : null))
    .filter((item): item is string => Boolean(item))
}
