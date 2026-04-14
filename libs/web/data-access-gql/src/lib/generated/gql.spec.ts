import { gql } from './gql';
import {
  ChangeMyPasswordDocument,
  LoginDocument,
  MeDocument,
  QuestsDocument,
} from './graphql';

describe('generated gql()', () => {
  it('returns typed documents for known operation sources', () => {
    expect(
      gql(`mutation Login($input: LoginInput!) {
  login(input: $input) {
    accessToken
  }
}`)
    ).toBe(LoginDocument);

    expect(
      gql(`query Me {
  me {
    id
    email
    userName
    role
  }
}`)
    ).toBe(MeDocument);

    expect(
      gql(`mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {
  changeMyPassword(input: $input)
}`)
    ).toBe(ChangeMyPasswordDocument);

    expect(
      gql(`query Quests($args: QuestListArgs) {
  questsPage(args: $args) {
    items {
      id
      title
      description
      createdAt
      isDraft
      author {
        id
        userName
      }
      _count {
        questions
      }
    }
    totalCount
  }
}`),
    ).toBe(QuestsDocument);
  });

  it('returns an empty object for unknown operation sources', () => {
    expect(gql('query UnknownOperation { ping }')).toEqual({});
  });
});
