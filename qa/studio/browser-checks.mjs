import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';

export async function run({owner,a,b,base,key}) {
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const origin='http://127.0.0.1:4173',dist=resolve('../../dist');
  const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp'};
  let step='start';
  try {
    for(const [user,role,width] of [[a,'client',390],[b,'secondary',1280],[owner,'admin',1366]]){
      const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
      const page=await context.newPage();
      await context.addInitScript(token=>{if(window===top)sessionStorage.setItem('netash.studio.session.v1',token)},user.access_token);
      // Intercept every request. No live project or third-party traffic is permitted.
      await context.route('**/*',async route=>{
        const req=route.request(), u=new URL(req.url());
        try {
          if(u.origin===origin && !u.pathname.startsWith('/api/')){
            const file=resolve(dist,'.'+(['/admin','/client'].includes(u.pathname)?'/index.html':u.pathname));
            if(!file.startsWith(dist+'/'))return route.abort();
            return route.fulfill({contentType:types[extname(file)]||'application/octet-stream',body:await readFile(file)});
          }
          if(u.hostname.endsWith('.supabase.co')&&/^\/(auth|rest|storage)\/v1\//.test(u.pathname)){
            const cors={'access-control-allow-origin':origin,'access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'};
            if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
            const headers={'content-type':'application/json',apikey:key};
            if(req.headers().authorization)headers.authorization=req.headers().authorization;
            if(req.headers().prefer)headers.prefer=req.headers().prefer;
            const response=await fetch(base+u.pathname+u.search,{method:req.method(),headers,body:req.postData()??undefined,redirect:'error'});
            return route.fulfill({status:response.status,headers:cors,contentType:response.headers.get('content-type')||'application/json',body:Buffer.from(await response.arrayBuffer())});
          }
        }catch{ return route.abort() }
        return route.abort();
      });
      page.setDefaultTimeout(12000);
      step=role+' dashboard';
      await page.goto(origin+'/'+(role==='secondary'?'admin':role),{waitUntil:'domcontentloaded'});
      const visible=async text=>page.getByText(text,{exact:true}).first().waitFor({state:'visible'});
      if(role==='client'){
        await visible('My websites');
        assert.equal(await page.getByText('You approve publication').count(),0);
        assert.equal(await page.getByText('Administrators',{exact:true}).count(),0);
        assert.equal(await page.getByText('api-bravo',{exact:true}).count(),0);
        console.log('PASS browser client mobile dashboard excludes owner controls');
      }else if(role==='secondary'){
        await visible('Editing access only');
        assert.equal(await page.getByRole('button',{name:/Open submission|Approve & publish|Administrators/}).count(),0);
        const card=page.locator('article').filter({hasText:'internal'});
        await card.getByRole('button',{name:/Edit site/}).click();
        await visible('Administrator · Draft editing');
        assert.equal(await page.getByRole('button',{name:'Owner approval required'}).last().isDisabled(),true);
        console.log('PASS browser other super administrator can edit but cannot approve');
      }else{
        await visible('You approve publication');
        step='review queue';
        await page.getByRole('button',{name:/Review queue/}).first().click();
        const card=page.locator('article').filter({hasText:'internal'});
        await card.getByRole('button',{name:/Open submission/}).click();
        step='review server projection';
        await page.getByRole('button',{name:'Review & publish',exact:true}).last().click();
        await visible('Finish review');
        await visible('Demo · Preview only · Forms and orders are disabled');
        step='edited heading in sandbox';
        await page.frameLocator('iframe[sandbox]').first().getByText('Edited heading',{exact:true}).waitFor();
        await page.getByRole('button',{name:'Finish review'}).click();
        step='publish reviewed demo';
        page.once('dialog',dialog=>dialog.type()==='confirm'&&dialog.message().includes('PUBLIC DEMO')?dialog.accept():dialog.dismiss());
        const done=page.waitForResponse(r=>r.url().endsWith('/rpc/studio_release'));
        await page.getByRole('button',{name:/Approve & publish/}).last().click();
        assert.equal(await (await done).json(),true);
        console.log('PASS browser designated owner reviews edited Visual content and publishes exact demo');
      }
      await context.close();
    }
  }catch(e){throw Error('Browser check failed at '+step+' ('+e.name+')')}
  finally{await browser.close()}
}
