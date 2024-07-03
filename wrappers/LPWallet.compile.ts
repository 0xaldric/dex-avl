import { CompilerConfig } from '@ton/blueprint';

export const compile: CompilerConfig = {
	lang: 'func',
	targets: [
		'contracts/common/stdlib.fc',
		'contracts/common/messages.fc',
		'contracts/common/logger.fc',
		'contracts/common/op.fc',
		'contracts/lp_wallet/errors.fc',
		'contracts/lp_wallet/op.fc',
		'contracts/lp_wallet/params.fc',
		'contracts/lp_wallet/lp-utils.fc',
		'contracts/lp_wallet/lp-wallet.fc',
	],
};
