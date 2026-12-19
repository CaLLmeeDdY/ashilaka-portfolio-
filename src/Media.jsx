import { CloudMedia } from "./CloudMedia";
import React, {
  useState,
  useEffect,
  useContext,
  createContext,
  useRef,
} from "react";
export const Library = createContext(null);

async function shelf(owner, action) {
  if (!owner) throw Error("Sign in again to use the library.");
  const db = await new Promise((ok, fail) => {
    const request = indexedDB.open("netash-photos-" + owner, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("images", { keyPath: "id" });
    request.onsuccess = () => ok(request.result);
    request.onerror = () => fail(request.error);
  });
  try {
    return await new Promise((ok, fail) => {
      const tx = db.transaction("images", "readwrite");
      const store = tx.objectStore("images");
      action?.(store);
      const all = store.getAll();
      tx.oncomplete = () => ok(all.result.sort((a, b) => b.time - a.time));
      tx.onabort = () => fail(tx.error);
    });
  } finally {
    db.close();
  }
}

export function Media({ pick }) {
  const context = useContext(Library);
  const [local, choose] = useState(false);
  return (
    <>
      {context.manager && (
        <div className="tools">
          <button aria-pressed={!local} onClick={() => choose(false)}>
            Site cloud
          </button>
          <button aria-pressed={local} onClick={() => choose(true)}>
            This browser
          </button>
        </div>
      )}
      {local && context.manager ? (
        <LocalMedia pick={pick} />
      ) : (
        <CloudMedia key={context.slug} {...context} pick={pick} />
      )}
    </>
  );
}
function LocalMedia({ pick }) {
  const { owner, readImage } = useContext(Library);
  const [photos, set] = useState([]),
    [q, search] = useState(""),
    [message, say] = useState(""),
    [loading, wait] = useState(false);
  async function run(action) {
    wait(true);
    try {
      set(await shelf(owner, action));
      say("");
    } catch {
      say(
        "Can’t open photo storage. Check browser privacy settings and free space.",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run();
  }, [owner]);
  return (
    <div className="photo-shelf">
      <p>
        Stored in this browser for reuse across sites. Photos you place in a
        draft are saved with that site. Clearing browser data removes the
        library.
      </p>
      <label>
        Add photos to library
        <input
          type="file"
          multiple
          disabled={loading}
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const files = [...e.target.files];
            e.target.value = "";
            wait(true);
            try {
              const items = [];
              for (const file of files)
                items.push({
                  id: crypto.randomUUID(),
                  name: file.name,
                  data: await readImage(file),
                  time: Date.now(),
                });
              await run((store) => items.forEach((x) => store.put(x)));
            } catch (err) {
              say(err.message);
              wait(false);
            }
          }}
        />
      </label>
      {message && <p role="alert">{message}</p>}
      {photos.length > 0 && (
        <input
          aria-label="Search photos"
          placeholder="Search photos…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      )}
      <div className="photo-list">
        {photos
          .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
          .map((p) => (
            <div key={p.id}>
              <img loading="lazy" src={p.data} alt={p.name} />
              <small>{p.name}</small>
              {pick ? (
                <button onClick={() => pick(p.data)}>Use photo</button>
              ) : (
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Remove from this browser’s library? Existing sites keep their copies.",
                      )
                    )
                      run((store) => store.delete(p.id));
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
      </div>
      {!photos.length && !loading && (
        <p>
          Add JPEG, PNG or WebP files, then choose Library beside any image
          field.
        </p>
      )}
    </div>
  );
}

function Crop({ src, done }) {
  const ref = useRef(null);
  const [ratio, aspect] = useState(1),
    [zoom, scale] = useState(1),
    [x, left] = useState(50),
    [y, top] = useState(50);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const w = Math.min(img.width, img.height * ratio) / zoom,
        h = w / ratio;
      canvas.width = Math.max(1, Math.round(w));
      canvas.height = Math.max(1, Math.round(h));
      canvas
        .getContext("2d")
        .drawImage(
          img,
          ((img.width - w) * x) / 100,
          ((img.height - h) * y) / 100,
          w,
          h,
          0,
          0,
          canvas.width,
          canvas.height,
        );
    };
    img.src = src;
    return () => {
      img.onload = null;
    };
  }, [src, x, y, ratio, zoom]);
  return (
    <div className="cropper">
      <canvas ref={ref} />
      <label>
        Shape
        <select value={ratio} onChange={(e) => aspect(+e.target.value)}>
          <option value={1}>Square</option>
          <option value={4 / 3}>Card · 4:3</option>
          <option value={16 / 9}>Banner · 16:9</option>
          <option value={3 / 4}>Portrait · 3:4</option>
        </select>
      </label>
      {[
        ["Zoom", zoom, scale, 1, 3, 0.05],
        ["Horizontal", x, left, 0, 100, 1],
        ["Vertical", y, top, 0, 100, 1],
      ].map(([label, v, fn, min, max, step]) => (
        <label key={label}>
          {label}
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={v}
            onChange={(e) => fn(+e.target.value)}
          />
        </label>
      ))}
      <button onClick={() => done(ref.current.toDataURL("image/webp", 0.86))}>
        Apply crop
      </button>
    </div>
  );
}
export function PhotoTools({ value, onChange }) {
  const [mode, set] = useState("");
  const done = (v) => {
    set("");
    onChange(v);
  };
  return (
    <>
      <div className="tools">
        <button
          aria-pressed={mode === "library"}
          onClick={() => set(mode === "library" ? "" : "library")}
        >
          Library
        </button>
        {value?.startsWith("data:image/") && (
          <button
            aria-pressed={mode === "crop"}
            onClick={() => set(mode === "crop" ? "" : "crop")}
          >
            Crop
          </button>
        )}
      </div>
      {mode === "library" && <Media pick={done} />}
      {mode === "crop" && value?.startsWith("data:image/") && (
        <Crop src={value} done={done} />
      )}
    </>
  );
}
