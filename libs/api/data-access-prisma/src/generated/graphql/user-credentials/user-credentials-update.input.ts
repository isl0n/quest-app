import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { UserUpdateOneRequiredWithoutCredentialsNestedInput } from '../user/user-update-one-required-without-credentials-nested.input';

@InputType()
export class UserCredentialsUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    passwordHash?: StringFieldUpdateOperationsInput;

    @Field(() => UserUpdateOneRequiredWithoutCredentialsNestedInput, {nullable:true})
    user?: UserUpdateOneRequiredWithoutCredentialsNestedInput;
}
