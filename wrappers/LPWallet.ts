import { Address, beginCell, Cell, Contract, ContractProvider, Sender, SendMode } from '@ton/core';

export class LPWallet implements Contract {
	constructor(
		readonly address: Address,
		readonly init?: { code: Cell; data: Cell }
	) {}

	static createFromAddress(address: Address) {
		return new LPWallet(address);
	}

	async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
		await provider.internal(via, {
			value,
			sendMode: SendMode.PAY_GAS_SEPARATELY,
			body: beginCell().endCell(),
		});
	}

	async getBalance(provider: ContractProvider): Promise<bigint> {
		const res = await provider.get('get_wallet_data', []);
		return res.stack.readBigNumber();
	}
}
