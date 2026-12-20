export function hostname(input){
 return String(input||'').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/+$/,'').replace(/\.$/,'')
}
export function validHost(d){
 return typeof d==='string'&&d.length<=253&&/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d)&&!/(^|\.)(netash\.co\.ke|vercel\.app|localhost|local|internal|invalid|test|example\.com)$/.test(d)&&!/^((co|or|ne|ac|go|sc|me|mobi|info)\.ke|co\.uk|com\.au)$/.test(d)
}
export function mobile(input){
 const n=String(input||'').replace(/[\s()+-]/g,'').replace(/^0/,'254')
 return /^254[17]\d{8}$/.test(n)?n:''
}
