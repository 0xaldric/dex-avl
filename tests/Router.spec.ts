import { Blockchain, SandboxContract, TreasuryContract } from '@ton/sandbox';
import { Address, beginCell, Cell, fromNano, toNano } from '@ton/core';
import { Router } from '../wrappers/Router';
import '@ton/test-utils';
import { compile } from '@ton/blueprint';
import { jettonContentToCell, JettonMinter } from '../wrappers/JettonMinter';
import { JettonWallet } from '../wrappers/JettonWallet';
import { OpRouter, FTON_ADDRESS, OpDexAvlEvent } from '../wrappers/Constants';
import { LPWallet } from '../wrappers/LPWallet';
import { LPAccount } from '../wrappers/LPAccount';

describe('Router', () => {
	let routerCode: Cell;
	let LPWalletCode: Cell;
	let LPAccountCode: Cell;
	let jettonMinterCode: Cell;
	let jettonWalletCode: Cell;

	// before All
	let blockchain: Blockchain;
	let routerDeployer: SandboxContract<TreasuryContract>;
	let routerContract: SandboxContract<Router>;

	let jettonDeployer: SandboxContract<TreasuryContract>;
	let jettonMinter: SandboxContract<JettonMinter>;

	let jettonDeployerOther: SandboxContract<TreasuryContract>;
	let jettonMinterOther: SandboxContract<JettonMinter>;

	// jetton
	let userWallet: (address: Address) => Promise<SandboxContract<JettonWallet>>;
	let userWalletOther: (address: Address) => Promise<SandboxContract<JettonWallet>>;
	let lpProviderUser: SandboxContract<TreasuryContract>;

	let lpProviderWallet: SandboxContract<JettonWallet>;
	let lpProviderWalletOther: SandboxContract<JettonWallet>;

	let routerJettonWallet: SandboxContract<JettonWallet>;
	let routerJettonWalletOther: SandboxContract<JettonWallet>;

	let lpProviderLPWallet: SandboxContract<LPWallet>;
	let lpProviderLPAccount: SandboxContract<LPAccount>;
	let lpProviderLPTONAccount: SandboxContract<LPAccount>;

	// beforeEach

	beforeAll(async () => {
		blockchain = await Blockchain.create();

		routerCode = await compile('Router');
		LPWalletCode = await compile('LPWallet');
		LPAccountCode = await compile('LPAccount');
		jettonMinterCode = await compile('JettonMinter');
		jettonWalletCode = await compile('JettonWallet');

		routerDeployer = await blockchain.treasury('deployer');

		routerContract = blockchain.openContract(
			Router.createFromConfig(
				{
					adminAddress: routerDeployer.address,
					gasConsumption: toNano(0.01),
					jettonLpWalletCode: LPWalletCode,
					lpAccountCode: LPAccountCode,
					tempUpgrade: {
						endCode: 0,
						endAdmin: 0,
						admin: routerDeployer.address,
						code: routerCode,
					},
				},
				routerCode
			)
		);

		const deployResult = await routerContract.sendDeploy(
			routerDeployer.getSender(),
			toNano('0.05')
		);

		expect(deployResult.transactions).toHaveTransaction({
			from: routerDeployer.address,
			to: routerContract.address,
			deploy: true,
			success: true,
		});

		// jetton
		const defaultContent = jettonContentToCell({
			type: 1,
			uri: 'https://gateway.pinata.cloud/ipfs/QmUgrgL7SdSgdwfwdWoi2A5ta4o9sZ3qMjyP5Zt7mTXpya',
		});
		jettonDeployer = await blockchain.treasury('jettonDeployer');
		jettonMinter = blockchain.openContract(
			JettonMinter.createFromConfig(
				{
					admin: jettonDeployer.address,
					content: defaultContent,
					wallet_code: jettonWalletCode,
				},
				jettonMinterCode
			)
		);
		await jettonMinter.sendDeploy(jettonDeployer.getSender(), toNano('0.05'));

		// another jetton
		const otherContent = jettonContentToCell({
			type: 1,
			uri: 'https://gateway.pinata.cloud/ipfs/QmbumBYmCvj5Rip8NpHcdKjPcng1sLpKvoYWNaTqmKchVe',
		});
		jettonDeployerOther = await blockchain.treasury('jettonDeployer2');
		jettonMinterOther = blockchain.openContract(
			JettonMinter.createFromConfig(
				{
					admin: jettonDeployerOther.address,
					content: otherContent,
					wallet_code: jettonWalletCode,
				},
				jettonMinterCode
			)
		);
		await jettonMinterOther.sendDeploy(jettonDeployerOther.getSender(), toNano('0.05'));

		userWallet = async (address: Address) =>
			blockchain.openContract(
				JettonWallet.createFromAddress(await jettonMinter.getWalletAddress(address))
			);
		userWalletOther = async (address: Address) =>
			blockchain.openContract(
				JettonWallet.createFromAddress(await jettonMinterOther.getWalletAddress(address))
			);

		// get address

		lpProviderUser = await blockchain.treasury('lpProviderUser');
		lpProviderWallet = await userWallet(lpProviderUser.address);
		lpProviderWalletOther = await userWalletOther(lpProviderUser.address);

		routerJettonWallet = await userWallet(routerContract.address);
		routerJettonWalletOther = await userWalletOther(routerContract.address);

		const lpProviderAddress = await routerContract.getLPWalletAddress(
			lpProviderUser.address,
			routerJettonWallet.address,
			routerJettonWalletOther.address
		);

		lpProviderLPWallet = blockchain.openContract(LPWallet.createFromAddress(lpProviderAddress));

		const lpProviderLpAccountAddress = await routerContract.getLPAccountAddress(
			lpProviderUser.address,
			routerJettonWalletOther.address,
			routerJettonWallet.address
		);

		lpProviderLPAccount = blockchain.openContract(
			LPWallet.createFromAddress(lpProviderLpAccountAddress)
		);

		const lpProviderLpTonAccountAddress = await routerContract.getLPAccountAddress(
			lpProviderUser.address,
			routerJettonWallet.address,
			FTON_ADDRESS
		);

		lpProviderLPTONAccount = blockchain.openContract(
			LPWallet.createFromAddress(lpProviderLpTonAccountAddress)
		);
	});
	// compile

	beforeEach(async () => {});

	it('should lp provider first time', async () => {
		const initialJettonBalance = toNano(1000n);

		await jettonMinter.sendMint(
			jettonDeployer.getSender(),
			lpProviderUser.address,
			initialJettonBalance,
			toNano('0.05'),
			toNano('1')
		);
		await jettonMinterOther.sendMint(
			jettonDeployerOther.getSender(),
			lpProviderUser.address,
			initialJettonBalance,
			toNano('0.05'),
			toNano('1')
		);

		const sentAmount = toNano(10n);
		const forwardAmount = toNano('0.3');

		const firstLPJettonResult = await lpProviderWallet.sendTransfer(
			lpProviderUser.getSender(),
			toNano('0.5'), //tons
			sentAmount,
			routerContract.address,
			null,
			null,
			forwardAmount,
			beginCell()
				.storeUint(OpRouter.provide_lp, 32)
				.storeAddress(routerJettonWalletOther.address)
				.storeCoins(1)
				.endCell()
		);

		expect(firstLPJettonResult.transactions).toHaveTransaction({
			from: routerJettonWallet.address,
			to: routerContract.address,
			success: true,
		});

		const secondLPJettonResult = await lpProviderWalletOther.sendTransfer(
			lpProviderUser.getSender(),
			toNano('0.5'), //tons
			sentAmount,
			routerContract.address,
			null,
			null,
			forwardAmount,
			beginCell()
				.storeUint(OpRouter.provide_lp, 32)
				.storeAddress(routerJettonWallet.address)
				.storeCoins(1)
				.endCell()
		);

		expect(secondLPJettonResult.transactions).toHaveTransaction({
			from: lpProviderLPAccount.address,
			to: routerContract.address,
			success: true,
		});
		const externalMessage = secondLPJettonResult.externals;
		expect(externalMessage.length).toEqual(2); // 2 message: 1. new pool 2. add lp
	});
	it('should lp provider second time', async () => {
		const sentAmount = toNano(10n);
		const forwardAmount = toNano('0.3');

		const firstLPJettonResult = await lpProviderWallet.sendTransfer(
			lpProviderUser.getSender(),
			toNano('0.5'), //tons
			sentAmount,
			routerContract.address,
			null,
			null,
			forwardAmount,
			beginCell()
				.storeUint(OpRouter.provide_lp, 32)
				.storeAddress(routerJettonWalletOther.address)
				.storeCoins(1)
				.endCell()
		);

		expect(firstLPJettonResult.transactions).toHaveTransaction({
			from: routerJettonWallet.address,
			to: routerContract.address,
			success: true,
		});

		const secondLPJettonResult = await lpProviderWalletOther.sendTransfer(
			lpProviderUser.getSender(),
			toNano('0.5'), //tons
			sentAmount,
			routerContract.address,
			null,
			null,
			forwardAmount,
			beginCell()
				.storeUint(OpRouter.provide_lp, 32)
				.storeAddress(routerJettonWallet.address)
				.storeCoins(1)
				.endCell()
		);

		expect(secondLPJettonResult.transactions).toHaveTransaction({
			from: lpProviderLPAccount.address,
			to: routerContract.address,
			success: true,
		});
		expect(secondLPJettonResult.transactions).toHaveTransaction({
			to: lpProviderLPWallet.address,
			success: true,
		});
		const externalMessage = secondLPJettonResult.externals;
		expect(externalMessage.length).toEqual(1); // 1 message: 1. add lp
	});

	it('should swap', async () => {
		const sentAmount = toNano(5n);
		const forwardAmount = toNano('0.3');
		const beforeBalance = await lpProviderWalletOther.getJettonBalance();

		const swapResult = await lpProviderWallet.sendTransfer(
			lpProviderUser.getSender(),
			toNano('0.5'), //tons
			sentAmount,
			routerContract.address,
			null,
			null,
			forwardAmount,
			beginCell()
				.storeUint(OpRouter.swap, 32)
				.storeAddress(routerJettonWalletOther.address)
				.storeCoins(toNano(1))
				.storeAddress(lpProviderUser.address)
				.storeCoins(0)
				.endCell()
		);
		expect(swapResult.transactions).toHaveTransaction({
			to: lpProviderWalletOther.address,
			success: true,
		});

		const externalMessage = Router.extractSwap(swapResult.externals[0].body);
		expect(swapResult.externals.length).toEqual(1);
		expect(externalMessage.opCode).toEqual(OpDexAvlEvent.swap_sell_success);

		const afterBalance = await lpProviderWalletOther.getJettonBalance();
		expect(afterBalance).toBeGreaterThan(beforeBalance);
	});

	it('should get expected amount out', async () => {
		const sentAmount = toNano(5n);
		const expectedAmount = await routerContract.getExpectedAmountOut(
			sentAmount,
			routerJettonWallet.address,
			routerJettonWalletOther.address
		);
		console.log(expectedAmount);
	});

	it('should get expected amount in', async () => {
		const sentAmount = toNano(5n);
		const expectedAmount = await routerContract.getExpectedAmountIn(
			sentAmount,
			routerJettonWallet.address,
			routerJettonWalletOther.address
		);
		console.log(expectedAmount);
	});

	it('should add liquidity with ton twice time', async () => {
		console.log('add liquidity with ton first time');
		const sentAmount = toNano(100n);
		const tonAmount = toNano(10n);
		const minLPAmount = 1;
		const forwardAmount = tonAmount + toNano('0.3');

		const firstLPJettonResult = await lpProviderWallet.sendTransfer(
			lpProviderUser.getSender(),
			toNano('0.2') + forwardAmount, //tons
			sentAmount,
			routerContract.address,
			null,
			null,
			forwardAmount,
			beginCell()
				.storeUint(OpRouter.provide_lp_ton, 32)
				.storeCoins(tonAmount)
				.storeCoins(minLPAmount)
				.endCell()
		);

		expect(firstLPJettonResult.transactions).toHaveTransaction({
			from: routerJettonWallet.address,
			to: routerContract.address,
			success: true,
		});
		let externalMessage = firstLPJettonResult.externals;
		expect(externalMessage.length).toEqual(2); // 2 messages: 1. new pool 2. add lp

		const secondLPJettonResult = await lpProviderWallet.sendTransfer(
			lpProviderUser.getSender(),
			toNano('0.2') + forwardAmount, //tons
			sentAmount,
			routerContract.address,
			null,
			null,
			forwardAmount,
			beginCell()
				.storeUint(OpRouter.provide_lp_ton, 32)
				.storeCoins(tonAmount)
				.storeCoins(minLPAmount)
				.endCell()
		);

		expect(secondLPJettonResult.transactions).toHaveTransaction({
			from: lpProviderLPTONAccount.address,
			to: routerContract.address,
			success: true,
		});
		externalMessage = secondLPJettonResult.externals;
		expect(externalMessage.length).toEqual(1); // 1 message: 1. add lp
	});

	it('should swap swap ton for jetton', async () => {
		const swapAmount = toNano('0.3');
		const minAmountOut = toNano(2n);

		const initialJettonBalance = await lpProviderWallet.getJettonBalance();

		const swapResult = await routerContract.sendSwapTonForJetton(
			lpProviderUser.getSender(),
			toNano('0.5') + swapAmount,
			swapAmount,
			routerJettonWallet.address,
			minAmountOut,
			lpProviderUser.address,
			0,
			null,
			0
		);

		expect(swapResult.transactions).toHaveTransaction({
			from: routerJettonWallet.address,
			to: lpProviderWallet.address,
			success: true,
		});
		const externalMessage = swapResult.externals;
		expect(externalMessage.length).toEqual(1); // 1 message: 1. swap

		const newJettonBalance = await lpProviderWallet.getJettonBalance();
		expect(newJettonBalance).toBeGreaterThan(initialJettonBalance);
		console.log(`Swap ${swapAmount} Jetton, received ${newJettonBalance - initialJettonBalance}`);
	});

	it('should swap jetton for ton', async () => {
		const swapAmount = toNano('0.3');
		const minAmountOut = toNano(2n);

		const initialJettonBalance = await lpProviderWallet.getJettonBalance();

		const swapResult = await routerContract.sendSwapTonForJetton(
			lpProviderUser.getSender(),
			toNano('0.5') + swapAmount,
			swapAmount,
			routerJettonWallet.address,
			minAmountOut,
			lpProviderUser.address,
			0,
			null,
			0
		);

		expect(swapResult.transactions).toHaveTransaction({
			from: routerJettonWallet.address,
			to: lpProviderWallet.address,
			success: true,
		});

		const newJettonBalance = await lpProviderWallet.getJettonBalance();
		expect(newJettonBalance).toBeGreaterThan(initialJettonBalance);
		console.log(`Received ${newJettonBalance - initialJettonBalance}`);
	});

	it('should remove lp position', async () => {
		const lpProviderBalance = await lpProviderLPWallet.getBalance();
		console.log(lpProviderBalance);
		const initialJettonBalance = await lpProviderWallet.getJettonBalance();
		const initialJettonBalaceOther = await lpProviderWalletOther.getJettonBalance();

		const removeResult = await lpProviderLPWallet.sendBurn(
			lpProviderUser.getSender(),
			toNano('0.5'),
			toNano('0.001'),
			lpProviderWallet.address,
			null
		);

		expect(removeResult.transactions).toHaveTransaction({
			from: lpProviderLPWallet.address,
			to: routerContract.address,
			success: true,
		});

		expect(removeResult.transactions).toHaveTransaction({
			from: routerJettonWallet.address,
			to: lpProviderWallet.address,
			success: true,
		});

		expect(removeResult.transactions).toHaveTransaction({
			from: routerJettonWalletOther.address,
			to: lpProviderWalletOther.address,
			success: true,
		});

		const newJettonBalance = await lpProviderWallet.getJettonBalance();
		const newJettonBalanceOther = await lpProviderWalletOther.getJettonBalance();

		console.log(`Received ${newJettonBalance - initialJettonBalance} jetton`);
		console.log(`Received ${newJettonBalanceOther - initialJettonBalaceOther} jetton other`);
	});
});
