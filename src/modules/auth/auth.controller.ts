import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyPinDto } from './dto/verify-pin.dto';
import { Public } from '@common/decorators/public.decorator';
import { AllowUnverifiedPin } from '@common/decorators/allow-unverified-pin.decorator';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @ApiOperation({ summary: 'Register user baru' })
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @ApiOperation({ summary: 'Login user' })
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @ApiBearerAuth('access-token')
  @AllowUnverifiedPin()
  @ApiOperation({ summary: 'Get current user profile' })
  @Get('profile')
  getProfile(@CurrentUser() user: UserPayload) {
    return this.authService.getProfile(user.id);
  }

  @ApiBearerAuth('access-token')
  @AllowUnverifiedPin()
  @ApiOperation({ summary: 'Verifikasi PIN kasir' })
  @Post('pin')
  verifyPin(@CurrentUser() user: UserPayload, @Body() dto: VerifyPinDto) {
    return this.authService.verifyPin(user.id, user.tenant_id, dto);
  }
}
