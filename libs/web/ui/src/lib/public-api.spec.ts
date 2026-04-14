import * as publicApi from '../index';

describe('web-ui public api', () => {
  it('should expose shared ui providers', () => {
    expect(publicApi.provideWebUi).toBeDefined();
    expect(publicApi.AppShellComponent).toBeDefined();
  });
});
