import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Requirement, RequirementSchema } from './schemas/requirement.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Requirement.name, schema: RequirementSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class RequirementsModule {}
