import {test} from 'node:test';
import assert from 'node:assert/strict';
import {choices,smallest,androidAbi,labels} from '../src/androidChoice.js';
import {releaseFeed} from '../api/android-updates.js';
import {latestAndroid,portfolioChoices,isPinnedAndroid} from '../src/publishedAndroid.js';
const base='https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.1.20/';
const assets=['',...Object.keys(labels)].map((abi,i)=>{
  const name='NETASH_OS-4.1.20-4130'+(abi?'-'+abi:'')+'.apk';
  return {name,state:'uploaded',size:i?30+i:72,digest:'sha256:'+String(i).repeat(64),browser_download_url:base+name};
});
const release={draft:false,prerelease:false,published_at:'2026-12-30',assets,tag_name:'v4.1.20'};
const [row]=releaseFeed([release],true);
const pin=structuredClone(row);
const universal={url:assets[0].browser_download_url,sha256:pin.sha256};
const list=choices(pin,row,universal);
for(const [architecture,bitness,abi] of [['arm','64','arm64-v8a'],['arm','32','armeabi-v7a'],['x86','64','x86_64'],['x86','32',null],['','',null],['arm','',null]]){
  test('hints '+architecture+'/'+bitness,async()=>{
    const detected=await androidAbi({userAgentData:{platform:'Android',getHighEntropyValues:async()=>({architecture,bitness})}});
    assert.equal(detected,abi);
    const selected=smallest(list,detected);
    assert.equal(selected.abi,abi||'universal');
    const asset=assets.find(x=>x.browser_download_url===selected.url);
    assert.equal(selected.bytes,asset.size);
    assert.equal(selected.sha256,asset.digest.slice(7));
  });
}
test('blocked, absent, timeout and non-Android',async()=>{
  for(const ua of [null,{platform:'Windows'}, {platform:'Android',getHighEntropyValues:async()=>{throw Error()}},{platform:'Android',getHighEntropyValues:()=>new Promise(()=>{})}])
    assert.equal(await androidAbi({userAgentData:ua},5),null);
});
test('old updater remains universal only',()=>assert.equal(releaseFeed([release])[0].variants,undefined));
test('unapproved version, offline and legacy URL',()=>{
  assert.equal(portfolioChoices(null)[0].url,latestAndroid().url);
  assert.ok(isPinnedAndroid(latestAndroid().url));assert.equal(isPinnedAndroid('https://example.org'),false);
  assert.equal(choices(pin,{...row,build:4000},universal).length,1);
});
test('tampered, missing or larger variant falls back',()=>{
  for(const patch of [{sha256:'d'.repeat(64)},{bytes:3},null]){
    const copy=structuredClone(row);copy.variants['arm64-v8a']=patch;
    assert.equal(smallest(choices(pin,copy,universal),'arm64-v8a').abi,'universal');
  }
  assert.equal(smallest([list[0],{...list[1],bytes:99}],'arm64-v8a').abi,'universal');
});
test('wrong origin, prerelease, draft',()=>{
  const copy=structuredClone(release);copy.assets[1].browser_download_url='https://example.org/file.apk';
  assert.equal(releaseFeed([copy],true)[0].variants['arm64-v8a'],undefined);
  assert.equal(releaseFeed([{...release,prerelease:true}],true)[0].variants,undefined);
  assert.equal(releaseFeed([{...release,draft:true}],true).length,0);
});
test('exact owner device and OS only for Android with blank CPU hints',async()=>{
  const nav=(model,platformVersion)=>({userAgentData:{platform:'Android',getHighEntropyValues:async()=>({model,platformVersion,architecture:'',bitness:''})}});
  assert.equal(await androidAbi(nav('SM-A566B','17.0.0')),'arm64-v8a');
  assert.equal(await androidAbi(nav('SM-A566B','16.0.0')),null);
  assert.equal(await androidAbi(nav('SM-A566E','17.0.0')),null);
  assert.equal(await androidAbi(nav('','17')),null);
});
