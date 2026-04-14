import { registerEnumType } from '@nestjs/graphql';

export enum UserCredentialsScalarFieldEnum {
    userId = "userId",
    passwordHash = "passwordHash"
}


registerEnumType(UserCredentialsScalarFieldEnum, { name: 'UserCredentialsScalarFieldEnum', description: undefined })
