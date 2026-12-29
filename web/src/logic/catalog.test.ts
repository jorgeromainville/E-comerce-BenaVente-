import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CATALOG_FILTERS,
  buildCatalogApiQuery,
  buildCatalogSearchParams,
  buildPageList,
  countActiveCatalogFilters,
  parseCatalogFilters,
  validatePriceRange,
} from './catalog.ts';

test('parseCatalogFilters normaliza y descarta valores inválidos', () => {
  const filters = parseCatalogFilters(
    '?search=%20polo%20pima%20&category=Polos&size=m&minPrice=50&maxPrice=abc&sort=raro&page=-3',
  );
  assert.equal(filters.search, 'polo pima');
  assert.equal(filters.category, 'polos');
  assert.equal(filters.size, 'M');
  assert.equal(filters.minPrice, '50');
  assert.equal(filters.maxPrice, '');
  assert.equal(filters.sort, 'newest');
  assert.equal(filters.page, 1);
});

test('parseCatalogFilters acepta sort y page válidos', () => {
  const filters = parseCatalogFilters('?sort=price_asc&page=3');
  assert.equal(filters.sort, 'price_asc');
  assert.equal(filters.page, 3);
});

test('buildCatalogApiQuery usa los nombres de parámetros de la API', () => {
  const query = buildCatalogApiQuery({
    ...DEFAULT_CATALOG_FILTERS,
    search: 'polo',
    category: 'polos',
    size: 'M',
    minPrice: '50',
    maxPrice: '100',
    sort: 'price_asc',
    page: 2,
  });
  assert.equal(query.get('search'), 'polo');
  assert.equal(query.get('categorySlug'), 'polos');
  assert.equal(query.get('size'), 'M');
  assert.equal(query.get('minPrice'), '50');
  assert.equal(query.get('maxPrice'), '100');
  assert.equal(query.get('sort'), 'price_asc');
  assert.equal(query.get('page'), '2');
  assert.equal(query.get('limit'), '9');
});

test('buildCatalogSearchParams omite valores por defecto y conserva filtros', () => {
  const defaults = buildCatalogSearchParams(DEFAULT_CATALOG_FILTERS);
  assert.equal(defaults.toString(), '');

  const params = buildCatalogSearchParams({
    ...DEFAULT_CATALOG_FILTERS,
    category: 'casacas',
    sort: 'price_desc',
    page: 2,
  });
  assert.equal(params.get('category'), 'casacas');
  assert.equal(params.get('sort'), 'price_desc');
  assert.equal(params.get('page'), '2');
  assert.equal(params.has('search'), false);
});

test('validatePriceRange detecta rangos inválidos', () => {
  assert.equal(validatePriceRange('', ''), null);
  assert.equal(validatePriceRange('50', '100'), null);
  assert.ok(validatePriceRange('100', '50'));
  assert.ok(validatePriceRange('-1', ''));
  assert.ok(validatePriceRange('abc', ''));
});

test('buildPageList arma una paginación compacta con elipsis', () => {
  assert.deepEqual(buildPageList(1, 1), [1]);
  assert.deepEqual(buildPageList(1, 0), []);
  assert.deepEqual(buildPageList(1, 5), [1, 2, 3, 'ellipsis', 5]);
  assert.deepEqual(buildPageList(5, 5), [1, 'ellipsis', 3, 4, 5]);
  assert.deepEqual(buildPageList(3, 4), [1, 2, 3, 4]);
  assert.deepEqual(buildPageList(5, 10), [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  assert.deepEqual(buildPageList(99, 3), [1, 2, 3]);
});

test('countActiveCatalogFilters cuenta filtros activos', () => {
  assert.equal(countActiveCatalogFilters(DEFAULT_CATALOG_FILTERS), 0);
  assert.equal(
    countActiveCatalogFilters({
      ...DEFAULT_CATALOG_FILTERS,
      search: 'polo',
      category: 'polos',
      minPrice: '50',
      sort: 'price_asc',
      page: 2,
    }),
    3,
  );
});
