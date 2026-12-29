// Deploy DecoToken (DECO) on QMS Testnet 2 (chain 19480) only, quest wallet.
// Key decrypted in memory from encrypted keystore, never printed/logged/committed.
const fs = require('fs'), path = require('path');
const solc = require(path.join(process.env.HOME, 'workspace/tokens/node_modules/solc'));
const { ethers } = require(path.join(process.env.HOME, 'workspace/tokens/node_modules/ethers'));
const { loadWallet } = require(path.join(process.env.HOME, 'workspace/quest-wallet/src/keystore.js'));
const c = require('./config');

function findImports(p) {
  try {
    const full = p.startsWith('@')
      ? path.join(process.env.HOME, 'workspace/tokens/node_modules', p)
      : path.join(__dirname, '../contracts', p);
    return { contents: fs.readFileSync(full, 'utf8') };
  } catch (e) { return { error: 'not found ' + p }; }
}
function compile() {
  const src = fs.readFileSync(path.join(__dirname, '../contracts/DecoToken.sol'), 'utf8');
  const input = { language: 'Solidity', sources: { 'DecoToken.sol': { content: src } },
    settings: { evmVersion: 'paris', optimizer: { enabled: true, runs: 200 },
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } } };
  const out = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
  const errs = (out.errors || []).filter(e => e.severity === 'error');
  if (errs.length) throw new Error(errs.map(e => e.formattedMessage).join('\n'));
  const k = out.contracts['DecoToken.sol'].DecoToken;
  return { abi: k.abi, bytecode: '0x' + k.evm.bytecode.object, solc: solc.version() };
}
(async () => {
  const art = compile();
  console.log('solc', art.solc, 'evmVersion paris bytecode bytes', (art.bytecode.length - 2) / 2);
  fs.mkdirSync(path.join(__dirname, '../build'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../build/DecoToken.json'),
    JSON.stringify({ abi: art.abi, bytecode: art.bytecode, evmVersion: 'paris' }, null, 2));
  const req = new ethers.FetchRequest(c.rpc);
  req.timeout = 60000; req.setHeader('User-Agent', 'Mozilla/5.0');
  const p = new ethers.JsonRpcProvider(req, c.chainId, { staticNetwork: true });
  const net = await p.getNetwork();
  if (Number(net.chainId) !== c.chainId) throw new Error('chain guard ' + net.chainId);
  const w = loadWallet().connect(p);
  if (w.address !== c.quest) throw new Error('quest wallet mismatch');
  const balBefore = await p.getBalance(c.quest);
  const nonce = await p.getTransactionCount(c.quest);
  const gasPrice = (await p.getFeeData()).gasPrice;
  console.log('quest', c.quest, 'bal QMS', ethers.formatEther(balBefore), 'nonce', nonce,
    'block', await p.getBlockNumber(), 'gasPrice wei', gasPrice.toString());
  const f = new ethers.ContractFactory(art.abi, art.bytecode, w);
  const est = await p.estimateGas({ from: c.quest, data: art.bytecode });
  console.log('deploy gas estimate', est.toString(), 'est cost QMS', ethers.formatEther(est * gasPrice));
  if (balBefore < est * gasPrice * 2n) throw new Error('insufficient QMS for deploy + margin');
  const ct = await f.deploy();
  const tx = ct.deploymentTransaction();
  console.log('deploy tx', tx.hash, c.explorer + '/tx/' + tx.hash);
  await ct.waitForDeployment();
  const rc = await tx.wait();
  if (rc.status !== 1) throw new Error('deploy reverted');
  const addr = await ct.getAddress();
  const code = await p.getCode(addr);
  const balAfter = await p.getBalance(c.quest);
  const res = {
    chain: c.chain, chainId: c.chainId, rpc: c.rpc, explorer: c.explorer, faucet: c.faucet,
    quest: c.quest, faucetTx: c.faucetTx, faucetTxUrl: c.explorer + '/tx/' + c.faucetTx,
    deco: { address: addr, addressUrl: c.explorer + '/address/' + addr,
      tx: tx.hash, txUrl: c.explorer + '/tx/' + tx.hash, block: rc.blockNumber,
      gasUsed: rc.gasUsed.toString(), gasPriceWei: (rc.gasPrice ?? gasPrice).toString(),
      feeQMS: ethers.formatEther(rc.gasUsed * (rc.gasPrice ?? gasPrice)),
      name: await ct.name(), symbol: await ct.symbol(), decimals: Number(await ct.decimals()),
      totalSupply: ethers.formatUnits(await ct.totalSupply(), 18),
      questBalanceDECO: ethers.formatUnits(await ct.balanceOf(c.quest), 18),
      owner: await ct.owner(), codeBytes: (code.length - 2) / 2 },
    questQMSBefore: ethers.formatEther(balBefore), questQMSAfter: ethers.formatEther(balAfter),
    nonceBefore: nonce, evmVersion: 'paris', solc: art.solc,
    deployedAtGMT7: new Date(Date.now() + 7 * 3600e3).toISOString().replace('Z', '+07:00'),
  };
  fs.writeFileSync(path.join(__dirname, '../results.json'), JSON.stringify(res, null, 2) + '\n');
  console.log(JSON.stringify(res, null, 2));
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
