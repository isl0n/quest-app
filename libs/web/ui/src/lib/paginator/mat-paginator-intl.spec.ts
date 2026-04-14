import { createMatPaginatorIntl } from './mat-paginator-intl';

describe('createMatPaginatorIntl', () => {
  it('configures the russian paginator labels', () => {
    const paginatorIntl = createMatPaginatorIntl();

    expect(paginatorIntl.itemsPerPageLabel).toBe('На странице');
    expect(paginatorIntl.nextPageLabel).toBe('Следующая страница');
    expect(paginatorIntl.previousPageLabel).toBe('Предыдущая страница');
    expect(paginatorIntl.firstPageLabel).toBe('Первая страница');
    expect(paginatorIntl.lastPageLabel).toBe('Последняя страница');
  });

  it('formats the visible item range for empty and non-empty pages', () => {
    const paginatorIntl = createMatPaginatorIntl();

    expect(paginatorIntl.getRangeLabel(0, 10, 0)).toBe('0 из 0');
    expect(paginatorIntl.getRangeLabel(0, 0, 24)).toBe('0 из 24');
    expect(paginatorIntl.getRangeLabel(0, 10, 24)).toBe('1–10 из 24');
    expect(paginatorIntl.getRangeLabel(1, 10, 24)).toBe('11–20 из 24');
    expect(paginatorIntl.getRangeLabel(2, 10, 24)).toBe('21–24 из 24');
  });
});
