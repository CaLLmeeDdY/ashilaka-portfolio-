export function publishedAndroid(feed) {
  const item = Array.isArray(feed?.releases) && feed.releases.find(r =>
    ((r?.build === 4111 && r.version === "4.1.1") || (r?.build === 4112 && r.version === "4.1.2")) && r.tag === "v"+r.version &&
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