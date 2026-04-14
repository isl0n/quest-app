import * as dto from './index';

describe('feature-users dto barrel', () => {
  it('should expose admin input and page dto contracts', () => {
    expect(dto.AdminCreateUserInput).toBeDefined();
    expect(dto.AdminResetPasswordInput).toBeDefined();
    expect(dto.AdminUpdateUserInput).toBeDefined();
    expect(dto.UserFilterInputDto).toBeDefined();
    expect(dto.UserListArgsDto).toBeDefined();
    expect(dto.UserPageDto).toBeDefined();
  });
});
