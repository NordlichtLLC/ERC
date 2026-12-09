import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class MailService {
	constructor(private readonly configService: ConfigService) {}

	async sendMail(to: string, subject: string, html: string) {
		const transporter = nodemailer.createTransport({
			host: this.configService.getOrThrow<string>('MAIL_SMTP_HOST'),
			port: this.configService.getOrThrow<string>('MAIL_SMTP_PORT'),
			secure: false,
			auth: {
				user: this.configService.getOrThrow<string>('MAIL_SMTP_USER'),
				pass: this.configService.getOrThrow<string>('MAIL_SMTP_PASSWORD'),
			},
		});

		return transporter.sendMail({
			from: this.configService.getOrThrow<string>('MAIL_SMTP_FROM'),
			to,
			subject,
			html,
		});
	}
}
