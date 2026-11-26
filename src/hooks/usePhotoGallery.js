import { useEffect, useRef, useState } from "react";
import { createGalleryEntry } from "../lib/utils.js";

const STORAGE_KEY = "photobooth-gallery";

function loadGallery() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { photos: [], corrupted: false };
  try {
    const stored = JSON.parse(raw);
    return { photos: Array.isArray(stored) ? stored : [], corrupted: !Array.isArray(stored) };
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
  const skipFirstWriteRef = useRef(initial.corrupted);

  useEffect(() => {
    // Never overwrite bytes we couldn't parse on the very first render.
    if (skipFirstWriteRef.current) {
      skipFirstWriteRef.current = false;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gallery));
      setStorageStatus("");
    } catch (error) {
      console.warn("Could not save gallery to localStorage:", error);
      setStorageStatus(
        "Browser storage is full — this photo won't survive a reload. Delete a snapshot to free space.",
      );
    }
  }, [gallery]);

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
