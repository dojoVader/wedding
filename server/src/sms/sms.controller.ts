import { Body, Controller, DefaultValuePipe, Get, HttpCode, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common'
import { AdminGuard } from '../admin/admin.guard.js'
import { SaveSmsSettingsDto } from './dto/save-sms-settings.dto.js'
import { SmsService } from './sms.service.js'

/** The admin SMS page. */
@Controller('admin/sms')
@UseGuards(AdminGuard)
export class AdminSmsController {
  constructor(private readonly sms: SmsService) {}

  @Get('settings')
  settings() {
    return this.sms.getSettings()
  }

  @Put('settings')
  save(@Body() dto: SaveSmsSettingsDto) {
    return this.sms.saveSettings(dto)
  }

  @Get('balance')
  balance() {
    return this.sms.balance()
  }

  /** ?page=1 */
  @Get('messages')
  messages(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.sms.log(Math.max(1, page))
  }

  @Post('test')
  @HttpCode(200)
  test() {
    return this.sms.sendTest()
  }
}
