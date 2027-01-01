import { useState, type ChangeEvent } from "react";

const SIZE = 128;
const storageKey = (username: string) => `philpci.avatar.${username}`;

function readPicture(username: string): string | null {
  try { return localStorage.getItem(storageKey(username)); } catch { return null; }
}

// Crops to a centred square and shrinks it, so a large photo stays small in storage.
async function toAvatar(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return canvas.toDataURL("image/jpeg", 0.85);
}

interface Props { username: string; isAdmin: boolean; disabled: boolean; onSignOut: () => void }

export function AccountCard({ username, isAdmin, disabled, onSignOut }: Props) {
  const [picture, setPicture] = useState(() => readPicture(username));
  const [error, setError] = useState<string | null>(null);

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const next = await toAvatar(file);
      localStorage.setItem(storageKey(username), next);
      setPicture(next);
      setError(null);
    } catch {
      setError("Couldn't use that image. Try a JPG or PNG.");
    }
    input.value = "";
  };

  const remove = () => {
    try {
      localStorage.removeItem(storageKey(username));
      setPicture(null);
      setError(null);
    } catch {
      setError("Couldn't remove the picture. Try again.");
    }
  };

  return <div className="sidebar-foot account-card">
    <label className="avatar" title={picture ? "Change profile picture" : "Add profile picture"}>
      {picture ? <img src={picture} alt="" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>}
      <span className="avatar-badge" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M6 2v8M2 6h8"/></svg></span>
      <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Profile picture" onChange={(event) => void choose(event)} />
    </label>
    <span className="account-text">
      <strong>{username}</strong>
      <small>{isAdmin ? "Administrator" : "Standard user"}</small>
      {picture && <button type="button" className="remove-photo" onClick={remove}>Remove photo</button>}
    </span>
    {error && <p className="avatar-error" role="alert">{error}</p>}
    <button className="sign-out" disabled={disabled} onClick={onSignOut}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H5v16h4M15 8l4 4-4 4M19 12H9"/></svg>
      Sign out
    </button>
  </div>;
}
