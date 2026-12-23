import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import type { Request } from 'express'
import { AuthService, SESSION_COOKIE } from './auth.service.js'

/** Rejects requests that don't carry a valid admin session. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>()
    if (await this.auth.isValid(req.cookies?.[SESSION_COOKIE])) return true
    throw new UnauthorizedException('Please sign in.')
  }
}
