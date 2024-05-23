import { compile, NetworkProvider, UIProvider } from '@ton/blueprint';
import { jettonContentToCell, JettonMinter } from '../wrappers/JettonMinter';
import { Address, beginCell, Cell, Dictionary, toNano } from '@ton/core';
import { Sha256 } from '@aws-crypto/sha256-js';

export const SNAKE_PREFIX = 0x00;
export const ONCHAIN_CONTENT_PREFIX = 0x00;
export const OFFCHAIN_CONTENT_PREFIX = 0x01;

export const sha256 = (str: string) => {
	const sha = new Sha256();
	sha.update(str);
	return Buffer.from(sha.digestSync());
};

function bufferToChunks(buff: Buffer, chunkSize: number) {
	const chunks: Buffer[] = [];
	while (buff.byteLength > 0) {
		chunks.push(buff.slice(0, chunkSize));
		buff = buff.slice(chunkSize);
	}
	return chunks;
}

export const toKey = (key: string) => {
	return BigInt(`0x${sha256(key).toString('hex')}`);
};

export function makeSnakeCell(data: Buffer) {
	// Create a cell that package the data
	const CELL_MAX_SIZE_BYTES = Math.floor((1023 - 8) / 8);
	const chunks = bufferToChunks(data, CELL_MAX_SIZE_BYTES);

	const b = chunks.reduceRight((curCell, chunk, index) => {
		if (index === 0) {
			curCell.storeInt(SNAKE_PREFIX, 8);
		}
		curCell.storeBuffer(chunk);
		if (index > 0) {
			const cell = curCell.endCell();
			return beginCell().storeRef(cell);
		}
		return curCell;
	}, beginCell());
	return b.endCell();
}

export function buildJettonOnchainMetadata(data: { [s: string]: string }): Cell {
	const dict = Dictionary.empty(Dictionary.Keys.BigUint(256), Dictionary.Values.Cell());

	// Store the on-chain metadata in the dictionary
	Object.entries(data).forEach(([key, value]) => {
		dict.set(toKey(key), makeSnakeCell(Buffer.from(value, 'utf8')));
	});

	return beginCell().storeInt(ONCHAIN_CONTENT_PREFIX, 8).storeDict(dict).endCell();
}

export async function createToken(provider: NetworkProvider): Promise<Address> {
	const wallet_code = await compile('JettonWallet');
	const content = jettonContentToCell({
		type: 1,
		uri: 'https://gateway.pinata.cloud/ipfs/QmUgrgL7SdSgdwfwdWoi2A5ta4o9sZ3qMjyP5Zt7mTXpya',
	});
	const minter = provider.open(
		JettonMinter.createFromConfig(
			{ admin: provider.sender().address!, content, wallet_code },
			await compile('JettonMinter')
		)
	);
	await minter.sendDeploy(provider.sender(), toNano('0.05'));

	await provider.waitForDeploy(minter.address);

	return minter.address;
}
export const getTimeInSecondsFromSpecificDate = (date: Date): number => {
	return Math.floor(date.getTime() / 1000);
};
export const addOneDay = (date: Date): Date => {
	const newDate = new Date(date);
	newDate.setDate(date.getDate() + 1);
	return newDate;
};
export const promptAddress = async (prompt: string, provider: UIProvider) => {
	const promptFinal = prompt;
	do {
		const testAddr = (await provider.input(promptFinal)).replace(/^\s+|\s+$/g, '');
		try {
			return Address.parse(testAddr);
		} catch (e) {
			provider.write(testAddr + ' is not valid!\n');
			prompt = 'Please try again:';
		}
		// eslint-disable-next-line no-constant-condition
	} while (true);
};

export const promptBool = async (
	prompt: string,
	options: [string, string],
	ui: UIProvider,
	choice: boolean = false
) => {
	let yes = false;
	let no = false;
	const opts = options.map(o => o.toLowerCase());

	do {
		const res = (
			choice
				? await ui.choose(prompt, options, (c: string) => c)
				: await ui.input(`${prompt}(${options[0]}/${options[1]})`)
		).toLowerCase();
		yes = res == opts[0];
		if (!yes) no = res == opts[1];
	} while (!(yes || no));

	return yes;
};

export const promptUrl = async (prompt: string, ui: UIProvider) => {
	let retry = false;
	let input = '';
	let res = '';

	do {
		input = await ui.input(prompt);
		try {
			const testUrl = new URL(input);
			// eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars
			res = testUrl.toString();
			retry = false;
		} catch (e) {
			ui.write(input + " doesn't look like a valid url:\n" + e);
			retry = !(await promptBool('Use anyway?(y/n)', ['y', 'n'], ui));
		}
	} while (retry);
	return input;
};

export const CodeType = {
	Launchpad: 1n,
	LaunchpadOverflow: 2n,
	LaunchpadFairLaunch: 3n,
};

export const CodeTokenType = {
	Standard: 1n,
	AntiBot: 2n,
};

export const CodeTokenWalletType = {
	Standard: 1n,
};
