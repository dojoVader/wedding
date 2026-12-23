import { Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common'
import { ThrottlerGuard } from '@nestjs/throttler'
import type { CookieOptions, Request, Response } from 'express'
import { AdminGuard } from './admin.guard.js'
import { AuthService, SESSION_COOKIE, SESSION_TTL_MS } from './auth.service.js'

const cookieOptions = (req: Request): CookieOptions => ({
  path: '/api',
  httpOnly: true,
  sameSite: 'strict',
  secure: req.secure,
})

@Controller('admin')
export class AdminController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  async login(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { username, password } = (body ?? {}) as Record<string, unknown>
    const token =
      typeof username === 'string' && typeof password === 'string' ? await this.auth.login(username, password) : null
    if (!token) throw new UnauthorizedException('Incorrect username or password.')
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(req), maxAge: SESSION_TTL_MS })
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[SESSION_COOKIE])
    res.clearCookie(SESSION_COOKIE, cookieOptions(req))
  }

  // Add admin-only endpoints below with @UseGuards(AdminGuard).
  @Get('me')
  @HttpCode(204)
  @UseGuards(AdminGuard)
  me() {}
}
