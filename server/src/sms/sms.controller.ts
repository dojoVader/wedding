import { Body, Controller, DefaultValuePipe, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common'
import { AdminGuard } from '../admin/admin.guard.js'
import { EnableDeliveryReportsDto } from './dto/enable-delivery-reports.dto.js'
import { SaveSmsSettingsDto } from './dto/save-sms-settings.dto.js'
import { SmsService } from './sms.service.js'

/** Called by KudiSMS with what became of each text. */
@Controller('sms/webhook')
export class SmsWebhookController {
  constructor(private readonly sms: SmsService) {}

  // The body arrives as plain text; see configureApp.
  @Post(':secret')
  @HttpCode(200)
  report(@Param('secret') secret: string, @Body() body: unknown) {
    return this.sms.deliveryReport(secret, body)
  }
}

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

  @Post('delivery-reports')
  @HttpCode(200)
  deliveryReports(@Body() dto: EnableDeliveryReportsDto) {
    return this.sms.enableDeliveryReports(dto.site)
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
