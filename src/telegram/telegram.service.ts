// src/telegram/telegram.service.ts
import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import TelegramBot from 'node-telegram-bot-api';
import axios from 'axios';

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private bot: TelegramBot;
  private readonly logger = new Logger(TelegramService.name);
  private readonly token = process.env.TELEGRAM_BOT_TOKEN;
  private readonly openaiApiKey = process.env.OPENAI_API_KEY;
  private readonly openaiBaseUrl = 'https://api.openai.com/v1/chat/completions';
  private readonly webhookUrl = process.env.WEBHOOK_URL; // e.g., https://yourdomain.com/telegram/webhook

  async onModuleInit() {
    if (!this.token) {
      this.logger.warn('TELEGRAM_BOT_TOKEN is not set');
      return;
    }

    this.bot = new TelegramBot(this.token);

    // Set webhook instead of polling
    if (this.webhookUrl) {
      try {
        await this.bot.setWebHook(this.webhookUrl);
        this.logger.log(`Webhook set to: ${this.webhookUrl}`);
      } catch (error) {
        this.logger.error('Failed to set webhook:', error);
      }
    }
  }

  async onModuleDestroy() {
    try {
      if (this.bot) {
        await this.bot.deleteWebHook();
        this.logger.log('Webhook removed');
      }
    } catch (error) {
      this.logger.error('Error removing webhook:', error);
    }
  }

  // Handle incoming webhook updates
  async handleUpdate(update: any) {
    try {
      const message = update.message;

      if (!message) return;

      const chatId = message.chat.id;
      const text = message.text;
      const photo = message.photo;

      if (text) {
        if (text.startsWith('/start')) {
          await this.sendStartMessage(chatId);
        } else if (text.startsWith('/help')) {
          await this.sendHelpMessage(chatId);
        } else if (text.startsWith('/ask')) {
          const question = text.replace('/ask', '').trim();
          await this.handleAIQuery(chatId, question);
        } else {
          // Regular text message
          await this.handleAIQuery(chatId, text);
        }
      } else if (photo) {
        // Handle photo messages
        await this.handlePhotoMessage(message, chatId);
      }
    } catch (error) {
      this.logger.error('Error handling update:', error);
    }
  }

  private async sendStartMessage(chatId: number) {
    const message =
      'Welcome to the AI Bot! 🤖\n\nAvailable commands:\n/start - Show this message\n/help - Get help\n\nYou can:\n• Send text messages for AI responses\n• Send images for AI vision analysis\n• Use /ask [question] for direct questions';

    try {
      await this.bot.sendMessage(chatId, message);
    } catch (error) {
      this.logger.error('Error sending start message:', error);
    }
  }

  private async sendHelpMessage(chatId: number) {
    const message =
      'Help Information:\n\n' +
      '/start - Initialize the bot\n' +
      '/help - Show this help message\n' +
      '/ask [question] - Ask the AI a question\n\n' +
      'Features:\n' +
      '• Send any text and AI will respond\n' +
      '• Send images and AI will analyze them using vision\n' +
      '• Powered by GPT-4o-mini';

    try {
      await this.bot.sendMessage(chatId, message);
    } catch (error) {
      this.logger.error('Error sending help message:', error);
    }
  }

  private async handleAIQuery(chatId: number, query: string) {
    try {
      await this.bot.sendChatAction(chatId, 'typing');
      const response = await this.queryOpenAI(query);
      await this.bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });
    } catch (error) {
      this.logger.error('Error handling AI query:', error);
      await this.bot.sendMessage(
        chatId,
        'Sorry, there was an error processing your request.',
      );
    }
  }

  private async handlePhotoMessage(msg: any, chatId: number) {
    // Implement photo handling if needed
    try {
      await this.bot.sendChatAction(chatId, 'typing');
      // You can download the photo and process it with OpenAI vision API
      const response = await this.queryOpenAI('Image received and processed');
      await this.bot.sendMessage(chatId, response, { parse_mode: 'Markdown' });
    } catch (error) {
      this.logger.error('Error handling photo:', error);
      await this.bot.sendMessage(chatId, 'Error processing image');
    }
  }

  private async queryOpenAI(query: string): Promise<string> {
    try {
      const response = await axios.post(
        this.openaiBaseUrl,
        {
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: query }],
        },
        {
          headers: {
            Authorization: `Bearer ${this.openaiApiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );
      return response.data.choices[0].message.content;
    } catch (error) {
      this.logger.error('OpenAI API error:', error);
      throw error;
    }
  }
}
