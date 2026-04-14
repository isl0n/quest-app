import { gql } from '@apollo/client/core';

import {
  type QuestResultArchive,
  type QuestResultArchiveCreateInput
} from '../generated/graphql';

export interface QuestResultArchiveCreateMutation {
  questResultArchiveCreate: Pick<QuestResultArchive, 'id' | 'archivedAt' | 'reason'>;
}

export interface QuestResultArchiveCreateMutationVariables {
  input: QuestResultArchiveCreateInput;
}

export const QUEST_RESULT_ARCHIVE_CREATE_MUTATION = gql`
  mutation QuestResultArchiveCreate($input: QuestResultArchiveCreateInput!) {
    questResultArchiveCreate(input: $input) {
      id
      archivedAt
      reason
    }
  }
`;
