import { SetMetadata } from '@nestjs/common';

export const ALLOW_UNVERIFIED_PIN_KEY = 'allowUnverifiedPin';
export const AllowUnverifiedPin = () =>
  SetMetadata(ALLOW_UNVERIFIED_PIN_KEY, true);
