const deny=()=>{throw Error('network disabled')}
globalThis.fetch=deny
require('node:net').Socket.prototype.connect=deny
require('node:dns').promises.Resolver.prototype.resolveNs=async()=>[]
process.env.VITE_NETASH_STAGE_URL='https://aaaaaaaaaaaaaaaaaaaa.supabase.co'
