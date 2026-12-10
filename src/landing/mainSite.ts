/** Links from the landing page to the main demo site, which lives on its own domain in production. */
export const mainSite = (path = '/') => `${import.meta.env.VITE_MAIN_SITE_URL ?? ''}${path}`;
