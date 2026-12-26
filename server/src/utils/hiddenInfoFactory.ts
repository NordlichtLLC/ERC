import { HttpException, HttpStatus } from '@nestjs/common';
import * as AccountTypes from '../modules/accounts/types/account.types.ts';

export function getPrivacyInfoByPolicy(policy: AccountTypes.InfoType) {
	let hiddenInfo: { password: boolean; isBlocked: boolean };

	switch (policy) {
		case AccountTypes.InfoType.PUBLIC:
			hiddenInfo = { password: false, isBlocked: false };
			break;
		case AccountTypes.InfoType.PRIVATE:
			hiddenInfo = { password: true, isBlocked: true };
			break;
		case AccountTypes.InfoType.FULL:
			hiddenInfo = { password: true, isBlocked: false };
			break;
		case AccountTypes.InfoType.ADMIN:
			hiddenInfo = { password: false, isBlocked: true };
			break;
		default:
			throw new HttpException(
				`Unhandled status in controller`,
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
	}

	return hiddenInfo;
}
