import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import {
  Business,
  BusinessDocument,
  BusinessStatus,
} from './schemas/business.schema';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { BusinessResponse } from './interfaces/business-response.interface';

const DEFAULT_BUSINESS_NAME = 'Default Business';

/**
 * Owns the Business lifecycle (Module 38 §businesses, V4 ADR-002). No
 * `isDefault` marker exists on the schema by design (see the schema's own
 * comment) — the Default Business created alongside a Company is an
 * ordinary, unmarked row created by `createDefault()`; nothing downstream
 * ever needs to tell it apart from a manually-created one.
 */
@Injectable()
export class BusinessesService {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
  ) {}

  async create(
    companyId: string,
    userId: string,
    dto: CreateBusinessDto,
  ): Promise<BusinessResponse> {
    const business = await this.businessModel.create({
      companyId: new Types.ObjectId(companyId),
      name: dto.name,
      description: dto.description,
      createdBy: new Types.ObjectId(userId),
    });
    return this.toResponse(business);
  }

  /**
   * Called from CompaniesService's Company-creation transaction (V4: "when
   * a Company is created, automatically create its Default Business").
   * Takes the same Mongoose session so both documents commit or roll back
   * together.
   */
  async createDefault(
    companyId: Types.ObjectId,
    createdBy: Types.ObjectId,
    session: ClientSession,
  ): Promise<BusinessDocument> {
    const [business] = await this.businessModel.create(
      [{ companyId, name: DEFAULT_BUSINESS_NAME, createdBy }],
      { session },
    );
    return business;
  }

  async listForCompany(companyId: string): Promise<BusinessResponse[]> {
    const businesses = await this.businessModel
      .find({ companyId: new Types.ObjectId(companyId) })
      .sort({ createdAt: 1 })
      .exec();
    return businesses.map((business) => this.toResponse(business));
  }

  async findOne(businessId: string): Promise<BusinessResponse> {
    const business = await this.businessModel.findById(businessId).exec();
    if (!business) {
      throw new NotFoundException('Business not found.');
    }
    return this.toResponse(business);
  }

  async update(
    businessId: string,
    dto: UpdateBusinessDto,
  ): Promise<BusinessResponse> {
    const business = await this.businessModel.findById(businessId).exec();
    if (!business) {
      throw new NotFoundException('Business not found.');
    }
    if (dto.name !== undefined) business.name = dto.name;
    if (dto.description !== undefined) business.description = dto.description;
    await business.save();
    return this.toResponse(business);
  }

  async archive(businessId: string): Promise<BusinessResponse> {
    const business = await this.businessModel.findById(businessId).exec();
    if (!business) {
      throw new NotFoundException('Business not found.');
    }
    business.status = BusinessStatus.ARCHIVED;
    await business.save();
    return this.toResponse(business);
  }

  private toResponse(business: BusinessDocument): BusinessResponse {
    return {
      id: business._id.toString(),
      companyId: business.companyId.toString(),
      name: business.name,
      description: business.description,
      status: business.status,
      createdBy: business.createdBy.toString(),
    };
  }
}
