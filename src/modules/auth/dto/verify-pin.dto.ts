import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyPinDto {
  @ApiProperty({
    description: 'PIN 4 digit angka',
    example: '1234',
  })
  @IsNotEmpty({ message: 'PIN harus diisi' })
  @IsString({ message: 'PIN harus berupa string' })
  @Matches(/^\d{4}$/, { message: 'PIN harus tepat 4 digit angka' })
  pin: string;
}
