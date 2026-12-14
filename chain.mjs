import { readFileSync } from 'node:fs'
import solc from 'solc'
import ganache from 'ganache'
import { BrowserProvider, ContractFactory, id } from 'ethers'
import { people, rank, split } from './matching.mjs'

export async function start() {
  const content = readFileSync(new URL('./Vault.sol', import.meta.url),'utf8')
  const compiled = JSON.parse(solc.compile(JSON.stringify({
    language:'Solidity', sources:{'Vault.sol':{content}},
    settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}
  })))
  if (!compiled.contracts) throw Error(JSON.stringify(compiled.errors))
  const {abi,evm} = compiled.contracts['Vault.sol'].Vault
  const rpc = ganache.provider({ logging:{quiet:true}, wallet:{totalAccounts:4} })
  const provider = new BrowserProvider(rpc, undefined, {cacheTimeout:-1})
  provider.pollingInterval = 100
  const signers = await provider.listAccounts()
  const vault = await new ContractFactory(abi,evm.bytecode.object,signers[0]).deploy()
  await vault.waitForDeployment()
  const tasks = []
  const history = []
  const unit = 10n ** 15n

  async function run({actor,action,index,text='',reward}) {
    if (!Number.isInteger(actor) || !signers[actor]) throw Error('Unknown account')
    const wallet = vault.connect(signers[actor])
    let tx, update
    if (action === 'fund') {
      if (actor !== 0 || !Number.isInteger(reward) || reward < 1 || reward > 1000)
        throw Error('Use the client account and 1–1000 mETH per task.')
      const rows = split(text)
      tx = await wallet.fund(rows.map(s => id(s)),{value:BigInt(rows.length*reward)*unit})
      update = () => rows.forEach(title => tasks.push({title, reward, matches:rank(title)}))
    } else {
      if (!Number.isInteger(index) || !tasks[index]) throw Error('Unknown task')
      const task = tasks[index]
      if (action === 'submit') {
        const result = text.trim()
        if (result.length < 8 || result.length > 500) throw Error('Use 8–500 characters.')
        if (tasks.some(t => t.result === result)) throw Error('Duplicate submission.')
        tx = await wallet.submit(index,id(result))
        update = () => { task.result = result }
      } else if (action === 'claim') tx = await wallet.claim(index)
      else if (action === 'revise') tx = await wallet.revise(index)
      else if (['approve','cancel'].includes(action)) tx = await wallet.settle(index,action==='approve')
      else throw Error('Unknown action')
    }
    const receipt = await tx.wait()
    update?.()
    history.unshift({hash:tx.hash,block:receipt.blockNumber,actor,action,index})
  }

  async function state() {
    const rows = await Promise.all(tasks.map(async (t,i) => {
      const job = await vault.jobs(i)
      return {...t, stage:Number(job.stage), worker:signers.findIndex(s => s.address===job.worker)}
    }))
    const balance = await provider.getBalance(vault.target)
    return {tasks:rows,people,history,escrow:Number(balance/unit),contract:vault.target}
  }
  return {run,state,vault,provider,signers,close:()=>rpc.disconnect()}
}

