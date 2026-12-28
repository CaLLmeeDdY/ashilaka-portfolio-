import test from 'node:test'
import assert from 'node:assert/strict'
import {payload} from './release-alert.mjs'
const r={build:4127,version:'4.1.17',tag:'v4.1.17',sha256:'a'.repeat(64)}
const pin={url:'https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.1.17/NETASH_OS-4.1.17-4127.apk',sha256:r.sha256}
test('Only vetted release metadata is sent',()=>{
 const {message:m}=payload({releases:[{...r,url:'https://example.invalid'}]},pin)
 assert.deepEqual(m.data,{kind:'netash.release.v1',build:'4127',version:'4.1.17'})
 assert.equal(m.android.restricted_package_name,'ke.netash.os')
 assert.equal(m.topic,'netash_android_release_v1')
 assert.equal(m.notification,undefined)
})
test('Skip stale, malformed, wrong tag, unofficial or mismatched releases',()=>{
 for(const patch of [{build:4126},{build:4128},{build:'4127'},{version:'4.1.16'},{sha256:'b'.repeat(64)},{tag:'latest'}])
   assert.equal(payload({releases:[{...r,...patch}]},pin),null)
 assert.equal(payload({},pin),null)
 assert.equal(payload({releases:[r]},{...pin,url:'https://example.invalid'}),null)
})
