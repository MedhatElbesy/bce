import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  RequirementVersion,
  RequirementVersionSchema,
} from './schemas/requirement-version.schema';
import { RequirementVersionsService } from './requirement-versions.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RequirementVersion.name, schema: RequirementVersionSchema },
    ]),
  ],
  providers: [RequirementVersionsService],
  exports: [MongooseModule, RequirementVersionsService],
})
export class RequirementVersionsModule {}
