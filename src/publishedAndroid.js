import { choices } from "./androidChoice.js";
const approved = [
  {
  "version": "4.1.32",
  "build": 4142,
  "bytes": 35357844,
  "sha256": "1f1cf0f4818f2f230f1f4a2daa35b088c386185f806f7a4dfae806860d03615f",
  "variants": {
    "arm64-v8a": {
      "bytes": 29204661,
      "sha256": "9eb62d6e49baebe781ca93d43722175e273fb7aad838a4c9a5dc5f6c1ce2e716"
    },
    "armeabi-v7a": {
      "bytes": 26761763,
      "sha256": "58474fb23c35039b8729b1f5da141951f236b5cb0527696c57436603b6c199fd"
    },
    "x86_64": {
      "bytes": 30719094,
      "sha256": "f8eefa055390741c6660809638e3c261e94ad1cbe72679197b2bfbff706dbaa2"
    }
  }
},
  {
  "version": "4.1.21",
  "build": 4131,
  "bytes": 35083998,
  "sha256": "c617859003dde8d5d62abe326c89520a6c1e62971504a15458c9bdfd66e1af5a",
  "variants": {
    "arm64-v8a": {
      "bytes": 28968527,
      "sha256": "afa18774e9d021dc912cc61a888c3225e25b834406a4bf781bab010f4b59009f"
    },
    "armeabi-v7a": {
      "bytes": 26492861,
      "sha256": "e0a19cad5ad1150a1f56f811efd4f2cd3db4e25c40e2ee3efcfe76a2a27798f6"
    },
    "x86_64": {
      "bytes": 30482960,
      "sha256": "5d59b878e671b7b72a61d0ffb3a731df336182eccc6ea3e01f18684479200adc"
    }
  }
},
  { build: 4125, version: "4.1.15", bytes: 72295973, sha256: "12eb9c6a820e898248d64ab46aaa5a6538b29ca53581e04811b0f1616e51ba59" },
  { build: 4124, version: "4.1.14", bytes: 72279565, sha256: "b8a38c4dc8e0e906ddf5726e5d4e96e5584f0b53989e94e67dd98576ccf0ff96" },
  { build: 4123, version: "4.1.13", bytes: 72213917, sha256: "034dd32a7bb66ea9c8c95a1825d6960425a1016e4aa6cfc444619bc28679a404" },
  { build: 4114, version: "4.1.4", bytes: 71630202, sha256: "cf945d3f76542d670430011781faccc5b137e49c4ec7b578332b56569b5a85aa" },
  { build: 4113, version: "4.1.3", bytes: 71466362, sha256: "c7fec6f78fb51ca307a1a5c53f746db9ec4c021e9ec73fd21bf4d4d1dbaa443b" }
];

export function publishedAndroid(feed) {
  if (!Array.isArray(feed?.releases)) return null;
  const item = approved.find(pin => feed.releases.some(r =>
    r?.build === pin.build && r.version === pin.version &&
    r.bytes === pin.bytes && r.sha256 === pin.sha256 &&
    r.tag === "v" + pin.version
  ));
  if (!item) return null;
  const base = "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases";
  return {
    version: "Android 7+ · v" + item.version + " · " + (item.bytes / 1000000).toFixed(1) + " MB",
    button: "Download v" + item.version + " APK",
    notes: base + "/tag/" + "v" + item.version,
    url: base + "/download/" + "v" + item.version + "/NETASH_OS-" + item.version + "-" + item.build + ".apk",
    sha256: item.sha256
  };
}

export function latestAndroid() {
  const item = approved[0];
  return publishedAndroid({ releases: [{ ...item, tag: "v" + item.version }] });
}

export function portfolioChoices(feed) {
  const pin = approved[0];
  const row = Array.isArray(feed?.releases) ? feed.releases.find(r => r?.build === pin.build) : null;
  return choices(pin, row, latestAndroid());
}

export function isPinnedAndroid(url) {
  return approved.some(pin => publishedAndroid({releases:[{...pin,tag:"v"+pin.version}]}).url === url);
}
