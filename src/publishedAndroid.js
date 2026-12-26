export function publishedAndroid(feed) {
  const item = Array.isArray(feed?.releases) && feed.releases.find(r =>
    r?.build === 4113 && r.version === "4.1.3" &&
    r.sha256 === "c7fec6f78fb51ca307a1a5c53f746db9ec4c021e9ec73fd21bf4d4d1dbaa443b" && r.bytes === 71466362 && r.tag === "v"+r.version &&
    Number.isSafeInteger(r.bytes) && r.bytes > 0 && /^[a-f0-9]{64}$/.test(r.sha256)
  );
  if (!item) return null;
  const base = "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases";
  return {
    version: "Android 7+ · v" + item.version + " · " + (item.bytes / 1000000).toFixed(1) + " MB",
    button: "Download v" + item.version + " APK",
    notes: base + "/tag/" + item.tag,
    url: base + "/download/" + item.tag + "/NETASH_OS-" + item.version + "-" + item.build + ".apk",
    sha256: item.sha256
  };
}