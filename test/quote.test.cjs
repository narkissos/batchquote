const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const html = fs.readFileSync(path.join(__dirname, '../docs/index.html'), 'utf8')
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1]
new vm.Script(script)
const ctx = vm.createContext({})
vm.runInContext(script.slice(script.indexOf('function estimate'), script.indexOf('function draw')), ctx)
const {estimate, floorQuote} = ctx
const sample = {unit:500,qty:50,post:0,hours:400,wage:2500,other:0,ship:1500,ad:1200,coupon:1000,goal:5000,tax:0}
test('worked example in cents and corresponding whole dollar quote', () => {
  const d=sample
  assert.deepEqual([estimate(d,50000,0,0).net,estimate(d,50000,1000,0).net,estimate(d,50000,0).net,estimate(d,50000).net],[8705,4180,2705,-1220])
  assert.equal(floorQuote(d),58900)
  assert.equal(estimate(d,58900).net,5068)
})
test('ad cap, shipping, tax and opt-out', () => {
  assert.equal(estimate(sample,200000).ads,10000)
  assert.equal(estimate(sample,200000,0,1500).ads,10000)
  const a=estimate({...sample,post:1000,tax:1000},50000)
  assert.equal(a.proc,1543)
  assert.equal(a.tx,2990)
  assert.equal(a.ads,5520)
  assert.equal(estimate(sample,200000,0,0).ads,0)
})
test('4000 whole dollar boundaries and out-of-range case', () => {
  for(let i=0;i<4000;i++){
    const d={...sample,ad:[0,1200,1500][i%3],coupon:(i*83)%9501,tax:i%3001,post:i%5300,goal:13*i}
    const f=floorQuote(d)
    assert.ok(f>0 && f%100===0 && estimate(d,f).net>=d.goal)
    if(f>100)assert.ok(estimate(d,f-100).net<d.goal)
  }
  assert.equal(floorQuote({...sample,qty:10000,unit:100000,coupon:9500}),null)
})
test('only preset responses are used for GitHub feedback', () => {
  const els={task:{selectedIndex:1,selectedOptions:[{dataset:{t:'示例|The example'}}]},impact:{selectedIndex:1,selectedOptions:[{dataset:{t:'体验|Just exploring'}}]},copyFeedback:{dataset:{t:'复制|Copy'}},issue:{setAttribute(){},removeAttribute(){delete this.href}},preview:{}}
  const env=vm.createContext({$:id=>els[id],t:x=>x.split('|')[1],URLSearchParams})
  vm.runInContext(script.slice(script.indexOf('function feedback()'),script.indexOf("$('impact').onchange")),env)
  env.feedback()
  const u=new URL(els.issue.href)
  assert.equal(u.origin+u.pathname,'https://github.com/narkissos/batchquote/issues/new')
  assert.deepEqual([...u.searchParams.keys()],['title','body'])
  assert.equal(u.searchParams.get('body'),els.preview.textContent)
  assert.equal(els.preview.textContent,'Task — The example\nResult — Just exploring\n\nBatchQuote · US custom orders')
  els.task.selectedIndex=0
  env.feedback()
  assert.equal(els.issue.href,undefined)
})
