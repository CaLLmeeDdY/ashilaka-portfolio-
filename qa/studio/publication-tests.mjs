import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {publicCopy} from '../../src/publication.js';

export async function publicationTests(db) {
  const output=await build({stdin:{contents:`export { catalog, fromTemplate } from "./catalog.js";
    export {validateSite} from "./Blocks.jsx"; export {original} from "./data.js";`,
    resolveDir:resolve('../../src')},nodePaths:[resolve('node_modules')],platform:'node',
    external:['react'],format:'cjs',bundle:true,write:false});
  const mod={exports:{}};
  Function('module','require',output.outputFiles[0].text)(mod,createRequire(import.meta.url));
  const {catalog,fromTemplate,validateSite,original}=mod.exports;
  const copy=async doc=>(await db.query('select netash_private.public_projection($1::jsonb) as doc',[JSON.stringify(doc)])).rows[0].doc;
  const normalize=x=>JSON.parse(JSON.stringify(x));
  assert.ok(catalog.length>=10);
  for(const template of catalog){
    for(const demo of [true,false]){
      const draft=normalize({...fromTemplate(template),demo,projectName:'internal',domainRequest:'private.invalid'});
      const result=await copy(draft);
      assert.deepEqual(result,normalize(publicCopy(draft)),template.title);
      if(demo) assert.equal(validateSite(result),undefined,template.title);
    }
  }
  assert.deepEqual(await copy(original),normalize(publicCopy(original)));
  const visual={first:'Example',kind:'Business',design:'Visual',email:'private@example.invalid',
    demo:true,domainRequest:'private.invalid',projectName:'internal',chat:'https://wa.me/254700000000',
    payment:'PayBill',recipient:'internal',reference:'internal',merchant:'123456',phone:'private',
    social:[['Profile','https://private.invalid']],extra:[['Title','Details','https://private.invalid','']],
    blocks:[{type:'Links',items:[['Call','https://private.invalid']]},{type:'Shop',items:[['A','B','1','','C','private']]},
    {type:'Rooms',items:[['Room','B','2','','private']]},{type:'Feature',items:[['Label','B','','Visit','private']]},
    {hidden:true,type:'FAQ',items:[['private','private']]}],
    visual:{images:1,root:{lang:'en'},styles:[{css:'body{color:red}',media:''},{href:'https://assets.example.org/base.css',media:'print'}],
    nodes:[{tag:'body',a:{},children:[1,2]},{tag:'h1',a:{class:'hero'},children:['original text'],edit:{text:{0:'Edited heading'},color:'#ffffff'}},
    {tag:'img',a:{src:'https://assets.example.org/old.jpg'},children:[],edit:{photo:'https://assets.example.org/new.jpg','background-color':'#123456'}}]}};
  const doc=await copy(visual);
  assert.deepEqual(doc,publicCopy(visual));
  assert.doesNotMatch(JSON.stringify(doc),/private|internal|original text|old.jpg/);
  assert.equal(doc.visual.nodes[1].children[0],'Edited heading');
  assert.equal(doc.visual.nodes[2].a.src,'https://assets.example.org/new.jpg');
  const unsafe=structuredClone(visual);
  unsafe.visual.nodes[1].a.onclick='untrusted';unsafe.visual.root.hiddenState='secret';
  assert.deepEqual(await copy(unsafe),doc);
  for(const modify of [v=>v.nodes[0].children.push(0),v=>v.nodes[1].tag='script',v=>v.nodes[2].edit.photo='javascript:void(0)',v=>v.nodes[1].edit.text[0]={secret:true},v=>v.nodes[0].children.pop()]){
    const bad=structuredClone(visual);modify(bad.visual);
    await assert.rejects(copy(bad),/Invalid Visual/);
  }
  console.log('PASS templates',catalog.length,'demo and standard, portfolio, Visual edits, private data and invalid trees');
  return {visual,doc};
}
