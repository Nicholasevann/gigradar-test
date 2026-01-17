import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { TelegramService } from '../src/telegram/telegram.service';

let telegramService: TelegramService;

async function initializeService() {
  if (!telegramService) {
    const app = await NestFactory.createApplicationContext(AppModule);
    telegramService = app.get(TelegramService);
  }
  return telegramService;
}

export default async (req: VercelRequest, res: VercelResponse) => {
  try {
    // Only handle POST requests to /telegram/webhook
    if (req.method !== 'POST' || !req.url?.includes('telegram/webhook')) {
      res.status(404).json({ error: 'Not Found' });
      return;
    }

    const service = await initializeService();
    await service.handleUpdate(req.body);

    res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
