import { paginationSchema } from '@common/http/pagination.dto';
import type { RequestUser } from '@common/request-context';
import { HistoryPageDto } from '@modules/audit/dto/history.dto';
import { CurrentUser } from '@modules/auth';
import { RequireAction } from '@modules/auth/decorators/roles.decorator';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { z } from 'zod';
import { CustomersService } from './customers.service';
import {
  assignCustomerSchema,
  AssigneeDto,
  assigneeSearchSchema,
  changeStatusSchema,
  createCustomerSchema,
  CustomerDto,
  CustomerListDto,
  customerSearchSchema,
  updateCustomerSchema,
  type AssignCustomerDto,
  type AssigneeSearchDto,
  type ChangeCustomerStatusDto,
  type CreateCustomerDto,
  type CustomerSearchDto,
  type UpdateCustomerDto,
} from './dto/customer.dto';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  @RequireAction('customers.view')
  list(
    @CurrentUser() user: RequestUser,
    @Query({ schema: customerSearchSchema }) query: CustomerSearchDto,
  ): Promise<CustomerListDto> {
    return this.customers.list(user, query);
  }

  @Get('assignees')
  @RequireAction('customers.view')
  assignees(
    @CurrentUser() user: RequestUser,
    @Query({ schema: assigneeSearchSchema }) query: AssigneeSearchDto,
  ): Promise<AssigneeDto[]> {
    return this.customers.assignees(user, query.purpose);
  }

  @Post()
  @RequireAction('customers.create')
  @ApiCreatedResponse({ type: CustomerDto })
  @ApiNoContentResponse({ description: 'Created without permission to read the customer' })
  async create(
    @CurrentUser() user: RequestUser,
    @Body({ schema: createCustomerSchema }) dto: CreateCustomerDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CustomerDto | void> {
    const customer = await this.customers.create(user, dto);
    if (!customer) response.status(HttpStatus.NO_CONTENT);
    return customer;
  }

  @Patch('status')
  @RequireAction('customers.view')
  changeStatus(
    @CurrentUser() user: RequestUser,
    @Body({ schema: changeStatusSchema }) dto: ChangeCustomerStatusDto,
  ): Promise<CustomerDto[]> {
    return this.customers.changeStatus(user, dto);
  }

  @Get(':id')
  @RequireAction('customers.view')
  detail(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CustomerDto> {
    return this.customers.detail(user, id);
  }

  @Patch(':id')
  @RequireAction('customers.update')
  update(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateCustomerSchema }) dto: UpdateCustomerDto,
  ): Promise<CustomerDto> {
    return this.customers.update(user, id, dto);
  }

  @Patch(':id/assignment')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequireAction('customers.assign')
  assign(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: assignCustomerSchema }) dto: AssignCustomerDto,
  ): Promise<void> {
    return this.customers.assign(user, id, dto.assigneeId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequireAction('customers.delete')
  remove(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.customers.remove(user, id);
  }

  @Get(':id/history')
  @RequireAction('customers.history.view')
  history(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query({ schema: paginationSchema }) query: z.infer<typeof paginationSchema>,
  ): Promise<HistoryPageDto> {
    return this.customers.history(user, id, query.page, query.size);
  }
}
