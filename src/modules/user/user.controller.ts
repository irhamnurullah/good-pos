import { Controller, Get } from '@nestjs/common';
import { UserService } from './user.service';
import { Public } from '@/common/decorators/public.decorator';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Public()
  @Get('list')
  getUsers() {
    return this.userService.getUsers();
  }
}
