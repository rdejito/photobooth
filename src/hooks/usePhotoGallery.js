import { useEffect, useState } from "react";
import { createGalleryEntry } from "../lib/utils.js";

const STORAGE_KEY = "photobooth-gallery";

/** A stored entry is usable only with an id (delete/key) and an image. */
function isUsablePhoto(entry) {
  return (
    entry !== null &&
    typeof entry === "object" &&
    (typeof entry.id === "number" ||
      (typeof entry.id === "string" && entry.id !== "")) &&
    typeof entry.dataUrl === "string" &&
    entry.dataUrl !== ""
  );
}

function loadGallery() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    // Blocked storage (private mode, disabled cookies) must not crash render;
    // treat it like unreadable bytes: warn and leave storage untouched.
    console.warn("Could not load gallery from localStorage:", error);
    return { photos: [], corrupted: true };
  }
  if (!raw) return { photos: [], corrupted: false };
  try {
    const stored = JSON.parse(raw);
    if (!Array.isArray(stored)) return { photos: [], corrupted: true };
    // Drop malformed entries (nulls, missing id/dataUrl) so rendering and
    // deletePhoto never see shapes they cannot handle.
    return { photos: stored.filter(isUsablePhoto), corrupted: false };
  } catch (error) {
    console.warn("Could not load gallery from localStorage:", error);
    return { photos: [], corrupted: true };
  }
}

export function usePhotoGallery() {
  const [initial] = useState(loadGallery);
  const [gallery, setGallery] = useState(initial.photos);
  const [storageStatus, setStorageStatus] = useState(
    initial.corrupted
      ? "Your saved gallery couldn't be read. It was left untouched so it can be recovered."
      : "",
  );
  useEffect(() => {
    // Never write the loaded value untouched. A one-shot skip flag is unsafe:
    // StrictMode replays mount effects in development, so the replay would
    // burn the flag and write `initial.photos` back — overwriting bytes that
    // couldn't be parsed. Identity against the loaded array is stable across
    // replays; add/delete always produce a new array.
    if (gallery === initial.photos) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gallery));
      setStorageStatus("");
    } catch (error) {
      console.warn("Could not save gallery to localStorage:", error);
      setStorageStatus(
        "Browser storage is full — this photo won't survive a reload. Delete a snapshot to free space.",
      );
    }
  }, [gallery, initial.photos]);

  const addPhoto = (dataUrl, frame, layout = "single-horizontal") => {
    const photo = createGalleryEntry(dataUrl, frame, layout);
    setGallery((photos) => [photo, ...photos]);
    return photo;
  };

  const deletePhoto = (id) => {
    setGallery((photos) => photos.filter((photo) => photo.id !== id));
  };

  return { gallery, addPhoto, deletePhoto, storageStatus };
}
