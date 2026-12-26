export function publishedAndroid(feed) {
  const item = Array.isArray(feed?.releases) && feed.releases.find(r =>
    r?.build === 4111 && r.version === "4.1.1" && r.tag === "v4.1.1" &&
    Number.isSafeInteger(r.bytes) && r.bytes > 0 && /^[a-f0-9]{64}$/.test(r.sha256)
  );
  if (!item) return null;
  const base = "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases";
  return {
    version: "Android 7+ · v4.1.1 · " + (item.bytes / 1000000).toFixed(1) + " MB",
    button: "Download v4.1.1 APK",
    notes: base + "/tag/v4.1.1",
    url: base + "/download/v4.1.1/NETASH_OS-4.1.1-4111.apk",
    sha256: item.sha256
  };
}