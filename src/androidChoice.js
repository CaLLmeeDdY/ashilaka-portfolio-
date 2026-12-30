export const labels = { "arm64-v8a":"ARM64", "armeabi-v7a":"ARM 32-bit", x86_64:"x86-64" };
export async function androidAbi(nav, limit=600) {
  let timer;
  try {
    const ua=nav?.userAgentData;
    if (ua?.platform !== "Android" || !ua.getHighEntropyValues) return null;
    const hints=await Promise.race([
      ua.getHighEntropyValues(["architecture","bitness","platformVersion","model"]),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(null),limit)})
    ]);
    if (!hints || (hints.platform && hints.platform!=="Android")) return null;
    if (hints.platformVersion && Number(hints.platformVersion.split(".")[0])<7) return null;
    // Exact device/OS combinations checked with adb on the owner's hardware.
    // No device identifiers are stored or sent. Never infer an ABI from a brand.
    if (!hints.architecture && !hints.bitness && hints.model==="SM-A566B" &&
        /^17(?:[.]\d+)*$/.test(hints.platformVersion || "")) return "arm64-v8a";
    const key=hints.architecture+":"+hints.bitness;
    return ({"arm:64":"arm64-v8a","arm:32":"armeabi-v7a","x86:64":"x86_64"})[key] || null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}

export function choices(pin, row, universal) {
  const result=[{...universal, label:"Universal", bytes:pin.bytes, abi:"universal"}];
  if (!pin.variants || !row || row.build!==pin.build || row.version!==pin.version ||
      row.tag!=="v"+pin.version || row.bytes!==pin.bytes || row.sha256!==pin.sha256) return result;
  for (const [abi,label] of Object.entries(labels)) {
    const v=pin.variants[abi], remote=row.variants?.[abi];
    if (!v || !remote || !Number.isSafeInteger(v.bytes) || v.bytes<=0 ||
        v.bytes!==remote.bytes || !/^[a-f0-9]{64}$/.test(v.sha256) || v.sha256!==remote.sha256) continue;
    result.push({...universal, abi, label, bytes:v.bytes, sha256:v.sha256,
      url:universal.url.replace(/\.apk$/, "-"+abi+".apk"),
      version:"Android 7+ · v"+pin.version+" · "+label+" · "+(v.bytes/1e6).toFixed(1)+" MB"});
  }
  return result;
}
export function smallest(list,abi) {
  return list.find(x=>x.abi===abi && x.bytes<list[0].bytes) || list[0];
}
