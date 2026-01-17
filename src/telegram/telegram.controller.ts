// src/telegram/telegram.controller.ts
import { Controller, Post, Body, HttpCode, Logger } from '@nestjs/common';
import { TelegramService } from './telegram.service';

@Controller('telegram')
export class TelegramController {
  private readonly logger = new Logger(TelegramController.name);

  constructor(private readonly telegramService: TelegramService) {}

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(@Body() update: any) {
    try {
      this.logger.log(
        'Webhook received:',
        JSON.stringify(update).substring(0, 100),
      );
      await this.telegramService.handleUpdate(update);
      return { ok: true };
    } catch (error) {
      this.logger.error('Webhook error:', error);
      return { ok: false, error: String(error) };
    }
  }
}
