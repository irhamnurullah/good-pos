import { IdCipher } from '@common/utils/cipher.util';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface JwtPayload {
  id: number | string;
  email?: string;
  name?: string;
  username?: string;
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
    const rawId = payload.id;
    const decryptedId =
      typeof rawId === 'string' && rawId.includes(':')
        ? IdCipher.decrypt(rawId)
        : typeof rawId === 'string' && !isNaN(Number(rawId))
          ? Number(rawId)
          : rawId;

    return {
      id: Number(decryptedId),
      email: payload.email,
      name: payload.name ?? payload.username,
      username: payload.username ?? payload.name,
    };
  }
}
