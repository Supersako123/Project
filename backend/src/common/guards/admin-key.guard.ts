import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

@Injectable()
export class AdminKeyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.configService.getOrThrow<string>('ADMIN_API_KEY');
    const supplied = context
      .switchToHttp()
      .getRequest<Request>()
      .get('x-admin-key');
    if (!supplied) throw new UnauthorizedException();
    const actualBytes = Buffer.from(supplied);
    const expectedBytes = Buffer.from(expected);
    if (
      actualBytes.length !== expectedBytes.length ||
      !timingSafeEqual(actualBytes, expectedBytes)
    ) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
