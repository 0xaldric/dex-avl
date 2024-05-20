import {
	Address,
	beginCell,
	Cell,
	Contract,
	contractAddress,
	ContractProvider,
	Sender,
	SendMode,
} from '@ton/core';

type RouterConfig = {
	adminAddress: Address;
	jettonLpWalletCode: Cell;
	lpAccountCode: Cell;
	tempUpgrade: Cell;
};

const routerConfigToCell = (config: RouterConfig): Cell => {
	return beginCell()
		.storeUint(1, 1)
		.storeAddress(config.adminAddress)
		.storeRef(config.jettonLpWalletCode)
		.storeRef(config.lpAccountCode)
		.storeMaybeRef(null)
		.storeRef(config.tempUpgrade)
		.endCell();
};

export class Router implements Contract {
	constructor(
		readonly address: Address,
		readonly init?: { code: Cell; data: Cell }
	) {}

	static createFromConfig(config: RouterConfig, code: Cell, workchain = 0): Router {
		const data = routerConfigToCell(config);
		const init = { code, data };
		return new Router(contractAddress(workchain, init), init);
	}

	async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
		await provider.internal(via, {
			value,
			sendMode: SendMode.PAY_GAS_SEPARATELY,
			body: beginCell().endCell(),
		});
	}
}
