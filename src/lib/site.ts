export const SITE_NAME = 'Field Editor';

/** The browser tab. An open map comes first, because tabs cut off the end. */
export const tabTitle = (map?: string): string => (map ? `${map} | ${SITE_NAME}` : `${SITE_NAME} | DISSIDIA FINAL FANTASY OPERA OMNIA`);
