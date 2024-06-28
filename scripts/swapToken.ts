import { NetworkProvider } from '@ton/blueprint';
import { promptAddress } from '../helpers/utils';
import { Address, beginCell, toNano } from '@ton/core';
import { JettonMaster } from '@ton/ton';
import { JettonWallet } from '../wrappers/JettonWallet';
import { OpRouter } from '../wrappers/Constants';

export async function run(provider: NetworkProvider) {
	const ui = provider.ui();
	const routerPrompt = `Please specify router address`;
	const routerAddress = await promptAddress(routerPrompt, ui);

	const sender = provider.sender();
	const senderAddress = sender.address!;

	const jettonMinterFirstAddress = Address.parse(
		'kQBrhbvMVXXH0PSxAe6adBZ55EBDIXVfVo_V_1Us1GuZcfHS'
	);
	const jettonMinterSecondAddress = Address.parse(
		'kQDw-QJWF12hpiQB0zd9Xo07z457tdWwCrMXR7GSbA-N7aeU'
	);

	const jettonMinterFirst = provider.open(JettonMaster.create(jettonMinterFirstAddress));
	const jettonMinterSecond = provider.open(JettonMaster.create(jettonMinterSecondAddress));

	const routerJettonWalletFirstAddress = await jettonMinterFirst.getWalletAddress(routerAddress);
	const routerJettonWalletSecondAddress = await jettonMinterSecond.getWalletAddress(routerAddress);

	const senderJettonWalletFirstAddress = await jettonMinterFirst.getWalletAddress(senderAddress);
	const senderJettonWalletSecondAddress = await jettonMinterSecond.getWalletAddress(senderAddress);

	const senderJettonWalletFirst = provider.open(
		JettonWallet.createFromAddress(senderJettonWalletFirstAddress)
	);

	const senderJettonWalletSecond = provider.open(
		JettonWallet.createFromAddress(senderJettonWalletSecondAddress)
	);

	const sentAmount = toNano(1);
	const forwardAmount = toNano('0.3');

	await senderJettonWalletFirst.sendTransfer(
		sender,
		toNano('0.5'), //tons
		sentAmount,
		routerAddress,
		null,
		null,
		forwardAmount,
		beginCell()
			.storeUint(OpRouter.swap, 32)
			.storeAddress(routerJettonWalletSecondAddress)
			.storeCoins(toNano(1))
			.storeAddress(senderAddress)
			.storeCoins(0)
			.endCell()
	);

	// run methods on `factory`
}
