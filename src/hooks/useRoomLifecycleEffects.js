import { useEffect } from "react";
import { readRejoinSession } from "../lib/rejoin.js";

/**
 * Mount/unmount lifecycle for `usePeerRoom`: auto-rejoin the saved room on
 * load, and tear the session down on unmount/pagehide. Split out of the hook
 * so session wiring stays in one module; everything the effects touch is
 * passed in as refs/stable setters.
 */
export function useRoomLifecycleEffects({
  sessionRef,
  requestIdRef,
  pendingRef,
  unmountedRef,
  joinRoom,
  setJoinStatus,
}) {
  // Restore the last room on load so a refresh or accidental tab close returns
  // the guest to the same booth without re-typing the code. Room codes left by
  // an explicit leave or a closed room are already cleared, so only a genuine
  // disconnect reaches here.
  useEffect(() => {
    const saved = readRejoinSession();
    if (!saved?.room) return;
    setJoinStatus("Reconnecting to your booth…");
    joinRoom(saved.room, { rejoin: true });
    // Run once on mount; joinRoom only reads refs and stable state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Release the camera and signal departure both when the component unmounts
  // and when the browser unloads the page (tab close, reload, navigation).
  // `pagehide` is skipped when the page is entering the back/forward cache,
  // since such a page can resume with its session intact. The unload teardown
  // also stops the local tracks so the camera light goes out immediately.
  useEffect(() => {
    unmountedRef.current = false;
    const teardown = (options) => {
      requestIdRef.current += 1;
      pendingRef.current = null;
      sessionRef.current?.destroy(options);
      sessionRef.current = null;
    };
    const handlePageHide = (event) => {
      if (event.persisted) return;
      teardown({ unload: true });
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      unmountedRef.current = true;
      window.removeEventListener("pagehide", handlePageHide);
      teardown();
    };
  }, []);
}
