import React, { useState, useEffect } from "react";
import { upload, gallery, download, remove } from "./cloud";
export function CloudMedia({ slug, token, readImage, pick, manager }) {
  const [images, set] = useState([]),
    [busy, wait] = useState(false),
    [note, say] = useState(""),
    [offset, move] = useState(0);
  async function refresh(action, at = offset) {
    wait(true);
    say("");
    try {
      if (action) await action();
      const rows = await gallery(slug, token, at);
      const pictures = [];
      for (let i = 0; i < rows.length; i += 4) {
        pictures.push(
          ...(await Promise.all(
            rows.slice(i, i + 4).map(async (r) => ({
              ...r,
              data: await download(slug, token, r.name),
            })),
          )),
        );
      }
      set(pictures);
      move(at);
    } catch (err) {
      say(err.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  return (
    <div className="photo-shelf">
      <b>Cloud · {slug}</b>
      <p>
        Shared with this site’s editors. Photos on published pages are public.
        Saved drafts and history protect photos from removal.
      </p>
      <label>
        Upload to cloud
        <input
          type="file"
          multiple
          disabled={busy}
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const files = [...e.target.files];
            e.target.value = "";
            refresh(async () => {
              for (const file of files)
                await upload(slug, token, await readImage(file));
            }, 0);
          }}
        />
      </label>
      <p role="status">
        {busy
          ? "Syncing photos…"
          : note || (!images.length ? "No photos here yet." : "")}
      </p>
      <div className="photo-list">
        {images.map(({ name, data, created_at }) => (
          <div key={name}>
            <img alt="Cloud photo" src={data} />
            <small>{new Date(created_at).toLocaleDateString()}</small>
            {pick ? (
              <button onClick={() => pick(data)}>Use photo</button>
            ) : (
              manager && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Remove this unused cloud photo?"))
                      refresh(() => remove(slug, token, name));
                  }}
                >
                  Remove
                </button>
              )
            )}
          </div>
        ))}
      </div>
      {offset > 0 && (
        <button disabled={busy} onClick={() => refresh(null, offset - 24)}>
          Previous
        </button>
      )}
      {images.length === 24 && (
        <button disabled={busy} onClick={() => refresh(null, offset + 24)}>
          Next
        </button>
      )}
    </div>
  );
}
