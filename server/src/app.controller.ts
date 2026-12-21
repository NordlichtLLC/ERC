import { Controller, Get } from '@nestjs/common';
import { ReturnDataFactory } from './utils/returnDataFactory.ts';

@Controller()
export class AppController {
	@Get()
	getResponse() {
		const responseData = ReturnDataFactory.pack({ context: 'check status', statusCode: 200 });

		return responseData;
	}

	@Get('/test/error')
	testError() {
		throw new Error('Internal test error');
	}
}
