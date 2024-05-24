import { toNano } from '@ton/core';
import { Router } from '../wrappers/Router';
import { compile, NetworkProvider, sleep } from '@ton/blueprint';

export async function run(provider: NetworkProvider) {
	const sender = provider.sender();
	const senderAddress = sender.address!;
	const routerCode = await compile('Router');
	const LPWalletCode = await compile('LPWallet');
	const LPAccountCode = await compile('LPAccount');

	const router = provider.open(
		Router.createFromConfig(
			{
				gasConsumption: toNano('0.01'),
				adminAddress: senderAddress,
				jettonLpWalletCode: LPWalletCode,
				lpAccountCode: LPAccountCode,
				tempUpgrade: {
					endCode: 0,
					endAdmin: 0,
					admin: senderAddress,
					code: routerCode,
				},
			},
			routerCode
		)
	);

	await router.sendDeploy(provider.sender(), toNano('0.05'));

	await provider.waitForDeploy(router.address);

	// run methods on `factory`
}
