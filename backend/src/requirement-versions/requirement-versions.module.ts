import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  RequirementVersion,
  RequirementVersionSchema,
} from './schemas/requirement-version.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RequirementVersion.name, schema: RequirementVersionSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class RequirementVersionsModule {}
