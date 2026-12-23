import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AdminService } from './admin.service';
import { LoginDto } from './dto/login.dto';
import { AdminAuthGuard } from './auth.guard';
import { PlayersService } from '../players/players.service';
import { UpdatePlayerStatusDto } from '../players/dto/update-player-status.dto';
import { PlayerResponseDto } from '../players/dto/player-response.dto';
import { AccessTokenResponseDto } from '../common/dto/access-token-response.dto';
import { ListPlayersQueryDto } from '../players/dto/list-players-query.dto';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  constructor(
    private adminService: AdminService,
    private playersService: PlayersService,
  ) {}

  // Brute-force protection: at most 5 login attempts per minute per IP.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @ApiOkResponse({ type: AccessTokenResponseDto })
  login(@Body() dto: LoginDto): Promise<AccessTokenResponseDto> {
    return this.adminService.login(dto.email, dto.password);
  }

  // A tiny number for the "waiting for review" badge in the admin nav.
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  @Get('players/pending-count')
  @ApiOkResponse({ schema: { example: { count: 3 } } })
  async pendingCount(): Promise<{ count: number }> {
    return { count: await this.playersService.countByStatus('PENDING') };
  }

  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  @Get('players')
  @ApiOkResponse({ type: [PlayerResponseDto] })
  listPlayers(@Query() query: ListPlayersQueryDto): Promise<PlayerResponseDto[]> {
    return this.playersService.findAll(query.status);
  }

  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  @Patch('players/:id/status')
  @ApiOkResponse({ type: PlayerResponseDto })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePlayerStatusDto,
    @Req() req: { admin: { email: string } },
  ): Promise<PlayerResponseDto> {
    // req.admin is set by AdminAuthGuard from the verified token + database.
    return this.playersService.updateStatus(id, dto.status, req.admin.email);
  }
}
