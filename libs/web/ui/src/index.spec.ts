import * as publicApi from './index';

describe('web-ui root entrypoint', () => {
  it('re-exports the shared UI surface from a single barrel', () => {
    expect(publicApi.AppShellComponent).toBeDefined();
    expect(publicApi.QaCardComponent).toBeDefined();
    expect(publicApi.QaPageHeaderComponent).toBeDefined();
    expect(publicApi.QaListControlsPanelComponent).toBeDefined();
    expect(publicApi.QaResultCardComponent).toBeDefined();
    expect(publicApi.QaResultArchiveDialogComponent).toBeDefined();
    expect(publicApi.QaCompactPaginatorComponent).toBeDefined();
    expect(publicApi.QaLoadingBlockComponent).toBeDefined();
    expect(publicApi.QaErrorBlockComponent).toBeDefined();
    expect(publicApi.QaEmptyStateComponent).toBeDefined();
    expect(publicApi.QaNotFoundBlockComponent).toBeDefined();
    expect(publicApi.ThemeService).toBeDefined();
    expect(publicApi.QaToastService).toBeDefined();
    expect(publicApi.provideWebUi).toBeDefined();
  });
});
