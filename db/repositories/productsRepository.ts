import { catalogRepository, CatalogSnapshot } from "./catalogRepository";

export type { CatalogSnapshot };

/**
 * @deprecated Use `catalogRepository` directly instead.
 */
export const productsRepository = catalogRepository;
