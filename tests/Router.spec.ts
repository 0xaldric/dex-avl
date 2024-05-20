import { Blockchain, SandboxContract, TreasuryContract } from '@ton/sandbox';
import { beginCell, Cell, toNano } from '@ton/core';
import { Router } from '../wrappers/Router';
import '@ton/test-utils';
import { compile } from '@ton/blueprint';

describe('Factory', () => {
	let code: Cell;

	beforeAll(async () => {
		code = await compile('Factory');
	});

	let blockchain: Blockchain;
	let routerDeployer: SandboxContract<TreasuryContract>;
	let router: SandboxContract<Router>;

	beforeEach(async () => {
		blockchain = await Blockchain.create();
		routerDeployer = await blockchain.treasury('deployer');

		router = blockchain.openContract(
			Router.createFromConfig(
				{
					adminAddress: routerDeployer.address,
					jettonLpWalletCode: beginCell().endCell(),
					lpAccountCode: beginCell().endCell(),
					tempUpgrade: beginCell().endCell(),
				},
				code
			)
		);

		const deployResult = await router.sendDeploy(routerDeployer.getSender(), toNano('0.05'));

		expect(deployResult.transactions).toHaveTransaction({
			from: routerDeployer.address,
			to: router.address,
			deploy: true,
			success: true,
		});
	});

	it('should deploy', async () => {
		// the check is done inside beforeEach
		// blockchain and factory are ready to use
	});
});
