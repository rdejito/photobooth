import { useEffect, useRef, useState } from "react";
import { PeerRoomSession } from "../services/PeerRoomSession.js";
import {
  clearRejoinSession,
  createDeviceId,
  normalizeRoomCode,
  readRejoinSession,
  saveRejoinSession,
} from "../lib/rejoin.js";
import { ENTER_ROOM_CODE_MESSAGE } from "../lib/constants.js";
import { getCameraPermissionMessage, requestBoothStream } from "./boothCamera.js";

export function usePeerRoom({ onPhoto, onCountdown }) {
  const [stage, setStage] = useState("join");
  const [joinStatus, setJoinStatus] = useState(
    "Share a room code or create a new photobooth.",
  );
  const [callStatus, setCallStatus] = useState("");
  const [participants, setParticipants] = useState([]);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [roomCode, setRoomCode] = useState("");
  const sessionRef = useRef(null);
  // The in-flight start ({ requestId, role, room }), or null. Gates duplicate
  // submits of the same attempt while allowing a deliberate different-room
  // join to supersede; only the owning request may clear it (a superseded
  // attempt settling late must not clear a newer attempt's flag).
  const pendingRef = useRef(null);
  const requestIdRef = useRef(0);
  const unmountedRef = useRef(false);

  const startSession = async (role, room, deviceId = null, rejoinToken = null) => {
    const requestId = ++requestIdRef.current;
    pendingRef.current = { requestId, role, room };
    let stream = null;
    let session = null;
    try {
      stream = await requestBoothStream();
      if (unmountedRef.current || requestId !== requestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (sessionRef.current) {
        sessionRef.current.destroy();
        sessionRef.current = null;
      }
      if (role === "guest") saveRejoinSession(room, deviceId, rejoinToken);
      session = new PeerRoomSession({
        stream,
        deviceId,
        rejoinToken,
        onRejoinToken: (token) => {
          if (role === "guest" && sessionRef.current === session) {
            saveRejoinSession(room, deviceId, token);
          }
        },
        onParticipants: setParticipants,
        onStatus: setCallStatus,
        onPhoto,
        onCountdown,
        onRoomFull: () => {
          if (sessionRef.current !== session) return;
          onCountdown(null);
          sessionRef.current = null;
          session.destroy();
          clearRejoinSession();
          setStage("join");
          setParticipants([]);
          setJoinStatus("This room is full. The limit is four participants.");
        },
        onRoomClosed: () => {
          if (sessionRef.current !== session) return;
          onCountdown(null);
          sessionRef.current?.destroy();
          sessionRef.current = null;
          clearRejoinSession();
          setRoomCode("");
          setStage("join");
          setParticipants([]);
          setJoinStatus("The room creator ended the photobooth.");
        },
        onConnectionFailed: (message) => {
          if (sessionRef.current !== session) return;
          sessionRef.current = null;
          session.destroy();
          onCountdown(null);
          setParticipants([]);
          setCameraEnabled(true);
          clearRejoinSession();
          setRoomCode("");
          setStage("join");
          setJoinStatus(message);
        },
      });
      sessionRef.current = session;
      setCameraEnabled(true);
      setStage("call");
      if (role === "host") session.startHost(room);
      else session.join(room);
    } catch (error) {
      console.error(`Could not ${role === "host" ? "create" : "join"} room:`, error);
      // Tear down whatever this attempt acquired — current or superseded —
      // so a throw after camera access never leaks tracks or leaves a
      // half-started session registered. destroy() also stops tracks;
      // stopping again is harmless.
      if (session) {
        if (sessionRef.current === session) sessionRef.current = null;
        try {
          session.destroy();
        } catch {
          // Best effort: tracks are stopped directly below.
        }
      }
      if (stream) stream.getTracks().forEach((track) => track.stop());
      // A superseded/unmounted attempt must not overwrite newer state.
      if (unmountedRef.current || requestId !== requestIdRef.current) return;
      setJoinStatus(
        stream
          ? "Something went wrong starting the booth — check the console and try again."
          : getCameraPermissionMessage(error),
      );
      setStage("join");
      // No camera means no booth: don't auto-join a room never entered later.
      if (role === "guest") clearRejoinSession();
    } finally {
      if (pendingRef.current?.requestId === requestId) pendingRef.current = null;
    }
  };

  const createRoom = (roomInput, setRoomInput) => {
    if (pendingRef.current?.role === "host") return;
    const room = normalizeRoomCode(roomInput) ||
      normalizeRoomCode(Math.random().toString(36).slice(2, 7));
    setRoomInput(room);
    setRoomCode(room);
    setCallStatus(`Opening photobooth "${room}"...`);
    startSession("host", room);
  };

  const joinRoom = (roomInput, { rejoin = false } = {}) => {
    const room = normalizeRoomCode(roomInput || "");
    if (!room) {
      setJoinStatus(ENTER_ROOM_CODE_MESSAGE);
      return;
    }
    if (pendingRef.current?.role === "guest" && pendingRef.current.room === room) return;
    // Reuse this device's rejoin id, but persist only after camera access
    // succeeds. A token is room-scoped, so a different code starts with none.
    const saved = readRejoinSession();
    const deviceId = saved?.deviceId || createDeviceId();
    const rejoinToken = saved?.room === room ? saved.rejoinToken : null;
    setRoomCode(room);
    const verb = rejoin ? "Reconnecting to" : "Joining";
    setCallStatus(`${verb} photobooth "${room}"...`);
    startSession("guest", room, deviceId, rejoinToken);
  };

  const leaveRoom = () => {
    requestIdRef.current += 1;
    pendingRef.current = null;
    clearRejoinSession();
    setRoomCode("");
    sessionRef.current?.destroy();
    sessionRef.current = null;
    setParticipants([]);
    setCameraEnabled(true);
    setStage("join");
  };

  const toggleCamera = () => {
    const tracks = sessionRef.current?.stream.getVideoTracks() ?? [];
    if (tracks.length === 0) {
      setCallStatus("No camera track is available.");
      return;
    }

    const nextEnabled = !cameraEnabled;
    tracks.forEach((track) => {
      track.enabled = nextEnabled;
    });
    sessionRef.current?.setCameraEnabled(nextEnabled);
    setCameraEnabled(nextEnabled);
  };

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

  return {
    stage,
    setStage,
    joinStatus,
    setJoinStatus,
    callStatus,
    setCallStatus,
    participants,
    cameraEnabled,
    toggleCamera,
    roomCode,
    isHost: Boolean(sessionRef.current?.isHost),
    // A peer in its disconnect grace window is still part of the room, so it
    // keeps the session "connected" instead of flashing the waiting banner for
    // a brief blip. Peers that are still connecting (no stream, not yet
    // disconnected) continue not to count, as before. Capture readiness stays
    // strict in App (it needs every participant's live stream).
    connected: participants.some(
      (participant) =>
        !participant.local && (participant.stream || participant.connected === false),
    ),
    broadcastPhoto: (photo) => sessionRef.current?.broadcastPhoto(photo),
    broadcastCountdown: (value, meta) =>
      sessionRef.current?.broadcastCountdown(value, meta),
    createRoom,
    joinRoom,
    leaveRoom,
  };
}
