import { Address, beginCell, Cell, Contract, ContractProvider, Sender, SendMode } from '@ton/core';

export class LPAccount implements Contract {
	constructor(
		readonly address: Address,
		readonly init?: { code: Cell; data: Cell }
	) {}

	static createFromAddress(address: Address) {
		return new LPAccount(address);
	}

	async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
		await provider.internal(via, {
			value,
			sendMode: SendMode.PAY_GAS_SEPARATELY,
			body: beginCell().endCell(),
		});
	}
}
