import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

// The body of DELETE /players/me. The player has to type their password
// again: a stolen login token alone must not be enough to erase an account.
export class DeletePlayerDto {
  // 72 is bcrypt's limit (it ignores everything after 72 bytes), and it also
  // stops someone sending a huge string just to waste server time.
  @ApiProperty({ description: 'The current password, as confirmation' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  password: string;
}
