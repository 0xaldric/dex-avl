import { CompilerConfig } from '@ton/blueprint';

export const compile: CompilerConfig = {
	lang: 'func',
	targets: [
		'contracts/common/stdlib.fc',
		'contracts/common/messages.fc',
		'contracts/common/op.fc',
		'contracts/common/logger.fc',
		'contracts/common/utils.fc',
		'contracts/lp_account/op.fc',
		'contracts/lp_account/params.fc',
		'contracts/lp_account/errors.fc',
		'contracts/lp_account/storage.fc',
		'contracts/lp_account/get.fc',
		'contracts/lp_account/pool-calls.fc',
		'contracts/lp_account/user-calls.fc',
		'contracts/lp_account/getter.fc',
		'contracts/lp_account/lp_account.fc',
	],
};
