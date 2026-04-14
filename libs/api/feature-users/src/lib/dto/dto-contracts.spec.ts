import { AdminCreateUserInput } from './admin-create-user.input';
import { AdminResetPasswordInput } from './admin-reset-password.input';
import { AdminUpdateUserInput } from './admin-update-user.input';
import {
  UserFilterInputDto,
  UserListArgsDto,
  UserOrderField,
  UserOrderByInputDto
} from './user-list.dto';
import { UserPageDto } from './user-page.dto';

describe('feature-users dto contracts', () => {
  it('keeps representative user dto field types stable', () => {
    expect(
      Reflect.getMetadata('design:type', AdminCreateUserInput.prototype, 'email')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', AdminCreateUserInput.prototype, 'password')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', AdminCreateUserInput.prototype, 'userName')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', AdminCreateUserInput.prototype, 'role')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', AdminResetPasswordInput.prototype, 'userId')
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        AdminResetPasswordInput.prototype,
        'newPassword'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', AdminUpdateUserInput.prototype, 'id')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', AdminUpdateUserInput.prototype, 'userName')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', UserFilterInputDto.prototype, 'role')
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        UserFilterInputDto.prototype,
        'userNameContains'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', UserListArgsDto.prototype, 'filter')
    ).toBe(UserFilterInputDto);
    expect(
      Reflect.getMetadata('design:type', UserListArgsDto.prototype, 'orderBy')
    ).toBe(Array);
    expect(
      Reflect.getMetadata('design:type', UserOrderByInputDto.prototype, 'direction')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', UserOrderByInputDto.prototype, 'field')
    ).toBe(String);
    expect(
      Reflect.getMetadata('design:type', UserPageDto.prototype, 'items')
    ).toBe(Array);
    expect(
      Reflect.getMetadata('design:type', UserPageDto.prototype, 'totalCount')
    ).toBe(Number);
  });

  it('keeps user dto defaults and enum contracts stable', () => {
    const orderBy = new UserOrderByInputDto();
    const page = new UserPageDto();

    orderBy.field = UserOrderField.Email;
    page.items = [];
    page.totalCount = 2;

    expect(orderBy.direction).toBe('asc');
    expect(orderBy.field).toBe(UserOrderField.Email);
    expect(UserOrderField.UserName).toBe('UserName');
    expect(page.totalCount).toBe(2);
  });
});
