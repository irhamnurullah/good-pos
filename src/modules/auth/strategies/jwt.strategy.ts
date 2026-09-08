import { IdCipher } from '@common/utils/cipher.util';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface JwtPayload {
  id: number | string;
  username: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.PRIVATE_KEY_JWT as string,
    });
  }

  validate(payload: JwtPayload) {
    const decryptedId = IdCipher.decrypt(String(payload.id));
    return { id: decryptedId, username: payload.username };
  }
}
