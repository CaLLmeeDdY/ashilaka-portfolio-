import { useRef, useState } from "react";
import "./android-download.css";

export default function AndroidDownload({ build, files, email, beta, github }) {
  const dialog = useRef(null);
  const [choice, select] = useState("");
  const file = files.find(item => item.abi === choice) || build;
  const size = item => (item.bytes / 1000000).toFixed(1) + " MB";
  const support = "mailto:" + email + "?subject=" + encodeURIComponent("NETASH_OS installation help · " + build.version);
  return (
    <div className="project-intro android-intro">
      <p className="eyebrow">Android app</p>
      <h2>NETASH<span>_</span>OS</h2>
      <p>I built NETASH_OS for the calls I get about slow Wi-Fi. I can check the signal in each room, run a speed test and save the results for my next visit.</p>
      <div className="field-entry" id="android-release">
        <a className="field-get" href={build.url}>Download for Android <span aria-hidden="true">↓</span></a>
        <small aria-live="polite">{build.version}{build.abi === "universal" ? " · Universal" : ""}</small>
      </div>
      <div className="android-links">
        <button type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>Installation help &amp; other files</button>
        <a href="/netash-notices.html">Privacy &amp; terms</a>
        <a href={beta}>Request iPhone beta</a>
      </div>
      <dialog aria-label="Android installation help" ref={dialog} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
        <div className="android-sheet">
          <div className="android-top"><h3>Installing NETASH_OS</h3><button type="button" onClick={() => dialog.current.close()}>Close ×</button></div>
          <p>Open the downloaded APK on a phone running Android 7 or later. If you allow installs from your browser, turn that permission off afterwards.</p>
          <h4>Seeing “App not installed”?</h4>
          <p>Keep your current app and back up your records. Check your storage and try the Universal file. If you already have a newer version, keep it.</p>
          <a href={support}>Email me your phone model and the error</a>
          <h4>Choose a file</h4>
          <label>Android download
            <select value={file.abi} onChange={e => select(e.target.value)}>
              {files.map(item => <option key={item.abi} value={item.abi}>{item.label} · {size(item)}</option>)}
            </select>
          </label>
          <a className="field-get" href={file.url}>Download {file.label} APK ↓</a>
          <p>To verify this file, compare its SHA-256 checksum with the one below.</p>
          <code>{file.sha256}</code>
          <h4>Updates</h4>
          <p>Tap the bell in NETASH_OS and choose Check now.</p>
          <h4>Before a speed test</h4>
          <p>Tests can use hundreds of MB. Speedchecker requires background location, may run background tests and shares measurements, IP address, location and device information with its clients. If you choose Nearby, M-Lab publishes your IP address and measurements for research. You can skip the test and use the other tools.</p>
          <div className="android-links">
            <a href={build.notes}>Release notes</a>
            <a href="/field-guide.html">Field guide</a>
            <a href="/speed-test.html">Speed test guide</a>
            <a href="/netash-notices.html#delete">Delete account</a>
            <a href={github}>Web utility</a>
          </div>
        </div>
      </dialog>
    </div>
  );
}
