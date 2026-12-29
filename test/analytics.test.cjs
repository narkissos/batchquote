const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const {randomUUID} = require('node:crypto')
const html = fs.readFileSync(path.join(__dirname,'../docs/index.html'),'utf8')
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1]
const source = script.slice(script.indexOf('function makeMetrics'),script.indexOf('const metrics='))
function setup(options={}) {
  const out=[],timers=new Map(),events={},store=options.store||new Map()
  const elements={privacy:{hidden:true},analyticsChange:{hidden:true},allow:{},decline:{focus(){}},privacyState:{},
    form:{valid:true,checkValidity(){return this.valid}},price:{value:'123456.89'},draft:{value:'secret buyer name'}}
  const context={
    $:id=>elements[id], en:true,t:s=>s.split('|')[1],URL,URLSearchParams,crypto:{randomUUID},
    navigator:options.navigator||{},
    document:{referrer:options.referrer||'https://t.co/SECRET'},
    location:new URL(options.url||'https://narkissos.github.io/batchquote/?utm_content=x_post_01&price=123456.89#private'),
    window:{addEventListener:(key,fn)=>events[key]=fn},
    localStorage:{
      getItem(k){if(options.blockStorage)throw Error('disabled');return store.get(k)??null},
      setItem(k,v){if(options.blockStorage)throw Error('disabled');store.set(k,v)},removeItem(k){store.delete(k)}
    },
    setTimeout(fn,ms){assert.equal(ms,1500);timers.set(fn,fn);return fn},
    clearTimeout(fn){timers.delete(fn)},
    fetch(url,init){
      out.push({url,init,...JSON.parse(init.body)})
      return options.offline?Promise.reject(new Error('offline')):Promise.resolve({ok:true})
    }
  }
  vm.createContext(context)
  vm.runInContext(source,context)
  const metrics=context.makeMetrics()
  return {out,store,events,elements,metrics,context,
    allow:()=>elements.allow.onclick?.(),
    decline:()=>elements.decline.onclick?.(),
    tick(){for(const fn of [...timers.values()]){timers.delete(fn);fn()}},
    names:()=>out.map(x=>x.event)}
}
test('opt-in only, no retrospective clicks, no invalid orders, debounced once per quote',()=>{
  const m=setup()
  assert.equal(m.elements.privacy.hidden,false)
  m.metrics.edit();m.tick();m.metrics.action('apply')
  assert.equal(m.store.size,0);assert.deepEqual(m.out,[])
  m.allow();m.events.pageshow()
  m.metrics.reset('new');m.elements.form.valid=false
  m.metrics.edit();m.tick()
  assert.deepEqual(m.names(),['view','start'])
  m.elements.form.valid=true
  m.metrics.edit();m.metrics.edit();m.tick();m.metrics.edit();m.tick()
  m.metrics.action('apply')
  m.metrics.copyDone() // Clipboard rejected, success callback not called.
  assert.deepEqual(m.names(),['view','start','complete','apply'])
  m.metrics.copyDone()()
  m.metrics.action('feedback')
  assert.deepEqual(m.names().slice(-2),['copy','feedback'])
  assert.equal(m.out[2].mode,'new')
  m.metrics.reset('example');m.metrics.action('apply')
  assert.equal(m.out.at(-1).mode,'example')
  m.metrics.edit();m.events.pagehide();m.tick()
  assert.equal(m.out.at(-1).mode,'edited')
  assert.equal(m.names().filter(x=>x==='complete').length,2)
})
test('allowlisted payload only, no data values, arbitrary properties or referrer',()=>{
  const m=setup()
  m.allow();m.metrics.edit();m.tick()
  m.metrics.action('buyer@email.invalid')
  assert.equal(m.out.length,3)
  for(const entry of m.out){
    assert.equal(entry.url,'https://stats.quantvire.com/v1/event')
    assert.equal(entry.init.credentials,'omit')
    assert.equal(entry.init.referrerPolicy,'no-referrer')
    assert.equal(entry.init.redirect,'error')
    assert.deepEqual(Object.keys(JSON.parse(entry.init.body)).sort(),['channel','event','id','language','mode','project','visitor'])
    assert.equal(entry.project,'batchquote')
    assert.equal(entry.language,'en')
    assert.equal(entry.channel,'x_post_01')
    assert.equal(entry.init.headers['Content-Type'],'application/json')
    assert.notEqual(entry.visitor,entry.id)
    assert.equal(new Set(m.out.map(x=>x.id)).size,3)
    assert.doesNotMatch(entry.init.body,/123456|buyer|SECRET|private|http|utm_/i)
  }
  assert.equal(new Set(m.out.map(x=>x.visitor)).size,1)
  const x=setup({url:'https://narkissos.github.io/batchquote/?utm_source=secret&utM_content=private'})
  x.allow();assert.equal(x.out[0].channel,'x')
  assert.equal(x.out[0].url,'https://stats.quantvire.com/v1/event')
})
test('decline, reconsider, revoke across tabs, expiration and reload',()=>{
  const m=setup();m.decline();m.metrics.edit();m.tick()
  assert.deepEqual(m.out,[])
  const second=setup({store:m.store})
  assert.equal(second.elements.privacy.hidden,true)
  second.elements.analyticsChange.onclick()
  assert.equal(second.elements.privacy.hidden,false)
  second.allow()
  const third=setup({store:m.store})
  assert.equal(third.out[0].visitor,second.out[0].visitor)
  const late=third.metrics.copyDone()
  third.metrics.edit()
  second.elements.analyticsChange.onclick()
  third.tick();late();third.events.storage({key:null})
  assert.deepEqual(third.names(),['view','start'])
  assert.doesNotMatch(JSON.stringify([...m.store]),new RegExp(second.out[0].visitor))
  second.allow()
  assert.notEqual(second.out[0].visitor,second.out[1].visitor)
  for(const [k,v] of m.store)m.store.set(k,JSON.stringify({...JSON.parse(v),until:1}))
  const expired=setup({store:m.store})
  assert.deepEqual(expired.out,[]);assert.equal(expired.elements.privacy.hidden,false)
})
test('no collection outside production or with privacy signals, or blocked storage',()=>{
  for(const options of [
    {url:'file:///BatchQuote.html'},{url:'http://localhost:8080/batchquote/'},
    {url:'https://narkissos.github.io/unrelated/'},{url:'https://example.org/batchquote/'},
    {navigator:{doNotTrack:'1'}},{navigator:{globalPrivacyControl:true}},
    {blockStorage:true}
  ]){
    const m=setup(options)
    m.allow();m.metrics.edit();m.tick();m.metrics.copyDone()()
    assert.deepEqual(m.out,[]);assert.equal(m.store.size,0)
  }
})
test('network failure does not block interactions, cancel pending quotes on reset',()=>{
  const m=setup({offline:true})
  m.allow();m.metrics.edit();m.metrics.reset('example');m.tick()
  assert.deepEqual(m.names(),['view','start'])
})
