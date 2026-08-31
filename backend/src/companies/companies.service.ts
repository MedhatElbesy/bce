import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import {
  Company,
  CompanyDocument,
  CompanyStatus,
} from './schemas/company.schema';
import { CompanyMembershipsService } from '../company-memberships/company-memberships.service';
import { BusinessesService } from '../businesses/businesses.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { CompanyResponse } from './interfaces/company-response.interface';

/**
 * Owns the Company lifecycle (Module 38 §companies, V4 ADR-001/ADR-002,
 * ADR-030 §30.47/§30.48: creation, retrieval, update, archive — no hard
 * delete in MVP). Company creation also creates the creator's initial
 * `company_admin` CompanyMembership (Module 40) and the Company's Default
 * Business (Module 41, V4 ADR-002) — all three documents commit or roll
 * back together in one transaction.
 */
@Injectable()
export class CompaniesService {
  constructor(
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly membershipsService: CompanyMembershipsService,
    private readonly businessesService: BusinessesService,
  ) {}

  async create(
    userId: string,
    dto: CreateCompanyDto,
  ): Promise<CompanyResponse> {
    const userObjectId = new Types.ObjectId(userId);
    const session = await this.connection.startSession();
    try {
      let company!: CompanyDocument;
      await session.withTransaction(async () => {
        const [created] = await this.companyModel.create(
          [
            {
              name: dto.name,
              description: dto.description,
              logo: dto.logo,
              createdBy: userObjectId,
            },
          ],
          { session },
        );
        company = created;
        // The user who creates a Company becomes its Company Admin — the
        // only initial-membership rule V4 requires (ADR-030 §30.47: there is
        // no separate "owner" concept; createdBy is audit-only).
        await this.membershipsService.createInitialAdmin(
          company._id,
          userObjectId,
          session,
        );
        // V4 ADR-002: a Default Business is auto-created alongside the
        // Company, so a Company Admin can create a Company Project
        // immediately. No BusinessMembership is granted here — see
        // Module_41 doc, "Deferred Decisions": Company Admin's authority
        // over Businesses derives from CompanyMembership directly
        // (ADR-003), not from holding a BusinessMembership.
        await this.businessesService.createDefault(
          company._id,
          userObjectId,
          session,
        );
      });
      return this.toResponse(company);
    } finally {
      await session.endSession();
    }
  }

  async findMine(userId: string): Promise<CompanyResponse[]> {
    const companyIds =
      await this.membershipsService.listActiveCompanyIdsForUser(userId);
    const companies = await this.companyModel
      .find({ _id: { $in: companyIds } })
      .exec();
    return companies.map((company) => this.toResponse(company));
  }

  async findOne(companyId: string): Promise<CompanyResponse> {
    const company = await this.companyModel.findById(companyId).exec();
    if (!company) {
      throw new NotFoundException('Company not found.');
    }
    return this.toResponse(company);
  }

  async update(
    companyId: string,
    dto: UpdateCompanyDto,
  ): Promise<CompanyResponse> {
    const company = await this.companyModel.findById(companyId).exec();
    if (!company) {
      throw new NotFoundException('Company not found.');
    }
    if (dto.name !== undefined) company.name = dto.name;
    if (dto.description !== undefined) company.description = dto.description;
    if (dto.logo !== undefined) company.logo = dto.logo;
    await company.save();
    return this.toResponse(company);
  }

  async archive(companyId: string): Promise<CompanyResponse> {
    const company = await this.companyModel.findById(companyId).exec();
    if (!company) {
      throw new NotFoundException('Company not found.');
    }
    company.status = CompanyStatus.ARCHIVED;
    await company.save();
    return this.toResponse(company);
  }

  private toResponse(company: CompanyDocument): CompanyResponse {
    return {
      id: company._id.toString(),
      name: company.name,
      description: company.description,
      logo: company.logo,
      status: company.status,
      createdBy: company.createdBy.toString(),
    };
  }
}
