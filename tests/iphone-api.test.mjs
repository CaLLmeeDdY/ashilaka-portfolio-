import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/iphone.js'

function call(method,headers){
  const response={
    headers:{},
    setHeader(name,value){this.headers[name]=value},
    status(code){this.code=code;return this},
    json(data){this.data=data},
    send(data){this.data=data},
    end(){}
  }
  handler({method,headers},response)
  assert.equal(response.headers['Cache-Control'],'private, no-store')
  return response
}

test('reflect only a valid connection address, never cache the result',()=>{
  assert.deepEqual(call('GET',{'x-vercel-forwarded-for':'2001:db8::1'}).data,{ip:'2001:db8::1'})
  assert.deepEqual(call('GET',{'x-forwarded-for':'invalid'}).data,{ip:''})
})
test('only fixed-size binary uploads receive a successful response',()=>{
  const headers={'content-type':'application/octet-stream','content-length':'262144'}
  assert.equal(call('POST',headers).data,'NETASH_OK')
  assert.equal(call('POST',{...headers,'content-length':'2'}).code,400)
  assert.equal(call('POST',{...headers,'content-type':'text/plain'}).code,400)
  assert.equal(call('DELETE',{}).code,405)
})
