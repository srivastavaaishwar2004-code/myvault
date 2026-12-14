import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from './chain.mjs'
import {rank,split} from './matching.mjs'

test('split and rank without inventing a match',()=>{
  assert.deepEqual(split('label images; clean data\n'),['label images','clean data'])
  assert.throws(()=>split(' ; '))
  assert.equal(rank('clean CSV data')[0].name,'Dev')
  assert.equal(rank('xyz')[0].score,0)
})

test('local EVM enforces ownership, revision, exact payment and refund',async t=>{
  const app = await start()
  t.after(app.close)
  const doIt = (actor,action,index=0,text='')=>app.run({actor,action,index,text,reward:3})
  await doIt(0,'fund',0,'Label images; Clean CSV')
  assert.equal((await app.state()).escrow,6)
  await assert.rejects(doIt(0,'claim'))
  await doIt(1,'claim')
  await assert.rejects(doIt(2,'claim'))
  await assert.rejects(doIt(0,'cancel'))
  await assert.rejects(doIt(2,'submit',0,'incorrect worker'))
  await doIt(1,'submit',0,'Two cars identified')
  await assert.rejects(doIt(1,'approve'))
  await doIt(0,'revise')
  await assert.rejects(doIt(1,'submit',0,'Two cars identified'),/Duplicate/)
  await doIt(1,'submit',0,'Two cars and a bus identified')
  const balance = ()=>app.provider.getBalance(app.signers[1].address)
  const before = await balance()
  await doIt(0,'approve')
  assert.equal((await balance())-before,3000000000000000n)
  await assert.rejects(doIt(0,'approve'))
  await doIt(0,'cancel',1)
  assert.equal((await app.state()).escrow,0)
})
