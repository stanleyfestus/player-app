import { Body, Controller, Delete, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PlayersService } from './players.service';
import { CreatePlayerDto } from './dto/create-player.dto';
import { UpdatePlayerDto } from './dto/update-player.dto';
import { DeletePlayerDto } from './dto/delete-player.dto';
import { PlayerLoginDto } from './dto/player-login.dto';
import { PlayerResponseDto } from './dto/player-response.dto';
import { AccessTokenResponseDto } from '../common/dto/access-token-response.dto';
import { PlayerAuthGuard } from './player-auth.guard';

// Note: there is deliberately no public "list all players" route here
// anymore. Admin already has GET /admin/players (in AdminController) for
// that — reusing it instead of adding a second near-identical endpoint
// avoids having two routes that do the same thing with different auth,
// which is exactly the kind of thing that's easy to accidentally leave
// unguarded later.
@ApiTags('players')
@Controller('players')
export class PlayersController {
  constructor(private playersService: PlayersService) {}

  // Registration is limited too (10 per hour per IP) so nobody can flood
  // the database with fake players.
  @Throttle({ default: { limit: 10, ttl: 3_600_000 } })
  @Post()
  @ApiCreatedResponse({ type: PlayerResponseDto })
  register(@Body() dto: CreatePlayerDto): Promise<PlayerResponseDto> {
    return this.playersService.create(dto);
  }

  // Brute-force protection: at most 5 login attempts per minute per IP.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @ApiOkResponse({ type: AccessTokenResponseDto })
  login(@Body() dto: PlayerLoginDto): Promise<AccessTokenResponseDto> {
    return this.playersService.login(dto.email, dto.password);
  }

  @UseGuards(PlayerAuthGuard)
  @ApiBearerAuth()
  @Get('me')
  @ApiOkResponse({ type: PlayerResponseDto })
  me(@Req() req: any): Promise<PlayerResponseDto> {
    // req.player was set by PlayerAuthGuard from the verified token — the
    // id in the URL is never trusted for "get my profile" routes, only
    // the id baked into the token the player logged in with.
    return this.playersService.findOwnProfile(req.player.sub);
  }

  // Players edit their own profile only: the id comes from the token, and
  // UpdatePlayerDto has no status/email/password/dateOfBirth fields.
  @UseGuards(PlayerAuthGuard)
  @ApiBearerAuth()
  @Patch('me')
  @ApiOkResponse({ type: PlayerResponseDto })
  updateMe(@Req() req: any, @Body() dto: UpdatePlayerDto): Promise<PlayerResponseDto> {
    return this.playersService.updateOwnProfile(req.player.sub, dto);
  }

  // Players delete their own account only: the id comes from the token and
  // the password must be sent again. Limited to 5 tries a minute per IP,
  // because this route also checks a password and so could be used to
  // guess one with a stolen token.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseGuards(PlayerAuthGuard)
  @ApiBearerAuth()
  @Delete('me')
  @ApiOkResponse({ description: 'The account was deleted' })
  deleteMe(@Req() req: any, @Body() dto: DeletePlayerDto) {
    return this.playersService.deleteOwnAccount(req.player.sub, dto.password);
  }
}
