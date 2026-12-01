import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  SupabaseAuthGuard,
  type AuthenticatedUser,
} from '../../common/guards/supabase-auth.guard';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import {
  AdminService,
  type AdminOverview,
  type AdminUser,
} from './admin.service';

/*
  AdminController — the cross-department control view.
  GET   /admin/overview     totals + analytics (Day 6 + Day 8)
  GET   /admin/users        every profile (Day 7)
  POST  /admin/users        create an officer/admin account
  PATCH /admin/users/:id    assign role + department
  Guard first (401), admin role second (403), RLS underneath.
  User writes additionally need the service role (503 until set).
*/
@Controller('admin')
@UseGuards(SupabaseAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  async overview(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AdminOverview> {
    return this.adminService.getOverview(user);
  }

  @Get('users')
  async users(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ users: AdminUser[] }> {
    return this.adminService.listUsers(user);
  }

  @Post('users')
  async createUser(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateUserDto,
  ): Promise<{ user: AdminUser }> {
    return this.adminService.createUser(user, body);
  }

  @Patch('users/:id')
  async updateUser(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateUserDto,
  ): Promise<{ user: AdminUser }> {
    return this.adminService.updateUser(user, id, body);
  }
}
