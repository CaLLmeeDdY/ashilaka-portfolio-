// Run only after testing the signed builds. Prints a proposed entry for
// the beginning of approved in src/publishedAndroid.js. No writes or uploads.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {labels} from '../src/androidChoice.js';
const [dir,version,code]=process.argv.slice(2);
if (!dir || !/^\d+\.\d+\.\d+$/.test(version) || !/^[1-9]\d{3,8}$/.test(code))
  throw Error('Usage: node scripts/android-pin.mjs DIRECTORY 4.1.20 4130');
const sums=readFileSync(join(dir,'SHA256SUMS'),'utf8').split(/\r?\n/);
function read(abi) {
  const name='NETASH_OS-'+version+'-'+code+(abi?'-'+abi:'')+'.apk';
  const bytes=readFileSync(join(dir,name));
  const sha256=createHash('sha256').update(bytes).digest('hex');
  if(!bytes.length || !sums.includes(sha256+'  '+name))throw Error('Check '+name);
  return {bytes:bytes.length,sha256};
}
const variants=Object.fromEntries(Object.keys(labels).map(abi=>[abi,read(abi)]));
console.log(JSON.stringify({version,build:Number(code),...read(),variants},null,2)+',');
