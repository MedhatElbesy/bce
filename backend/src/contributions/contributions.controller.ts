import {
  Controller,
  Post,
  Get,
  UseGuards,
  Body,
  Param,
  BadRequestException,
  Req,
} from '@nestjs/common';
import { ContributionsService } from './contributions.service';
import { CreateContributionDto } from './dto/create-contribution.dto';
import { ContributionResponse } from './interfaces/contribution-response.interface';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SystemAdminGuard } from '../system-admin/guards/system-admin.guard';
import { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';

@Controller('contributions')
export class ContributionsController {
  constructor(private readonly contributionsService: ContributionsService) {}

  /**
   * Submit a Feature or Flow contribution.
   * POST /contributions
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  async submit(
    @Body() dto: CreateContributionDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ContributionResponse> {
    if (!req.user?.sub) {
      throw new BadRequestException('User not authenticated.');
    }
    return this.contributionsService.submit(req.user.sub, dto);
  }

  /**
   * Get a specific contribution by ID.
   * GET /contributions/:id
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getById(@Param('id') id: string): Promise<ContributionResponse> {
    return this.contributionsService.getById(id);
  }

  /**
   * List pending contributions (System Admin only).
   * GET /contributions/pending
   */
  @Get('pending')
  @UseGuards(JwtAuthGuard, SystemAdminGuard)
  async listPending(): Promise<ContributionResponse[]> {
    return this.contributionsService.listPending();
  }

  /**
   * Approve a contribution (System Admin only).
   * POST /contributions/:id/approve
   */
  @Post(':id/approve')
  @UseGuards(JwtAuthGuard, SystemAdminGuard)
  async approve(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ContributionResponse> {
    if (!req.user?.sub) {
      throw new BadRequestException('User not authenticated.');
    }
    return this.contributionsService.approve(id, req.user.sub);
  }

  /**
   * Reject a contribution (System Admin only).
   * POST /contributions/:id/reject
   */
  @Post(':id/reject')
  @UseGuards(JwtAuthGuard, SystemAdminGuard)
  async reject(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ContributionResponse> {
    if (!req.user?.sub) {
      throw new BadRequestException('User not authenticated.');
    }
    return this.contributionsService.reject(id, req.user.sub);
  }

  /**
   * List contributions by current user.
   * GET /contributions/my/list
   */
  @Get('my/list')
  @UseGuards(JwtAuthGuard)
  async listMine(
    @Req() req: AuthenticatedRequest,
  ): Promise<ContributionResponse[]> {
    if (!req.user?.sub) {
      throw new BadRequestException('User not authenticated.');
    }
    return this.contributionsService.listByContributor(req.user.sub);
  }
}
